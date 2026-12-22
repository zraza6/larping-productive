/**
 * Turns a big .glb into the small format the game reads: node tools/pack-model.mjs in.glb out-without-extension [texture size]
 *
 * One JSON line, then the numbers: positions, texture places, normals, bones, weights and triangles, each in the smallest type that is
 * good enough. A walking animation keeps fifteen poses a second. A character shrinks from three megabytes to about two hundred kilobytes.
 */
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const [file, out, size = "512"] = process.argv.slice(2);
const raw = readFileSync(file), jsonLength = raw.readUInt32LE(12), gltf = JSON.parse(raw.subarray(20, 20 + jsonLength).toString()), bin = raw.subarray(20 + jsonLength + 8);
const KINDS = { 5121: [Uint8Array, 1], 5123: [Uint16Array, 2], 5125: [Uint32Array, 4], 5126: [Float32Array, 4] }, WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
/** Reads an accessor as plain rows of numbers. */
function read(index) {
  const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView], [Type, bytes] = KINDS[a.componentType], n = WIDTH[a.type], stride = v.byteStride ?? bytes * n, start = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), rows = [];
  for (let i = 0; i < a.count; i++) {
    const at = start + i * stride;
    rows.push([...new Type(bin.buffer.slice(bin.byteOffset + at, bin.byteOffset + at + bytes * n))]);
  }
  return rows;
}
const part = gltf.meshes[0].primitives[0], pos = read(part.attributes.POSITION), uv = read(part.attributes.TEXCOORD_0), nor = read(part.attributes.NORMAL), idx = read(part.indices).flat();
const min = [0, 1, 2].map((k) => Math.min(...pos.map((p) => p[k]))), max = [0, 1, 2].map((k) => Math.max(...pos.map((p) => p[k])));
// Everybody ends up one unit tall, with their feet on zero.
const tall = max[1] - min[1], head = { vertices: pos.length, indices: idx.length, tall: 1, min, tallness: tall, bones: null, frames: 0, fps: 15 }, parts = [];
const push = (typed) => {
  const b = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength), pad = (4 - (b.length % 4)) % 4;
  parts.push(b, Buffer.alloc(pad));
};
const span = Math.max(max[0] - min[0], tall, max[2] - min[2]);
head.span = span;
push(Uint16Array.from(pos.flatMap((p) => p.map((v, k) => Math.round(((v - min[k]) / span) * 65535)))));
push(Uint16Array.from(uv.flatMap((p) => p.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 65535)))));
push(Int8Array.from(nor.flatMap((n) => [...n.map((v) => Math.round(v * 127)), 0])));
if (gltf.skins) {
  const skin = gltf.skins[0], joints = read(part.attributes.JOINTS_0), weights = read(part.attributes.WEIGHTS_0), inverse = read(skin.inverseBindMatrices), parent = new Map();
  gltf.nodes.forEach((n, i) => n.children?.forEach((c) => parent.set(c, i)));
  // Parents first, so one pass is enough to pose the whole body.
  const depth = (n) => (parent.has(n) ? 1 + depth(parent.get(n)) : 0), order = [...skin.joints.keys()].sort((a, b) => depth(skin.joints[a]) - depth(skin.joints[b])), place = new Map(order.map((j, i) => [j, i]));
  head.bones = order.map((j) => {
    const n = gltf.nodes[skin.joints[j]], up = skin.joints.indexOf(parent.get(skin.joints[j]));
    return { name: n.name, parent: up < 0 ? -1 : place.get(up), t: n.translation ?? [0, 0, 0], r: n.rotation ?? [0, 0, 0, 1], s: n.scale ?? [1, 1, 1], inverse: inverse[j].map((v) => +v.toFixed(6)) };
  });
  // The armature above the first bone may be scaled or turned.
  const top = gltf.nodes[parent.get(skin.joints[order[0]])];
  head.root = { t: top?.translation ?? [0, 0, 0], r: top?.rotation ?? [0, 0, 0, 1], s: top?.scale ?? [1, 1, 1] };
  push(Uint8Array.from(joints.flatMap((j) => j.map((v) => place.get(v) ?? 0))));
  push(Uint8Array.from(weights.flatMap((w) => {
    const sum = w.reduce((a, b) => a + b, 0) || 1;
    return w.map((v) => Math.round((v / sum) * 255));
  })));
  if (gltf.animations) {
    const clip = gltf.animations[0], end = Math.max(...clip.samplers.map((s) => gltf.accessors[s.input].max[0])), frames = Math.floor(end * head.fps);
    head.frames = frames;
    const turns = new Int16Array(frames * order.length * 4), hips = new Float32Array(frames * 3), at = (times, t) => {
      let i = 0;
      while (i + 1 < times.length - 1 && times[i + 1] <= t) i++;
      return [i, Math.min(i + 1, times.length - 1), times.length > 1 ? Math.max(0, Math.min(1, (t - times[i]) / (times[i + 1] - times[i] || 1))) : 0];
    };
    for (let f = 0; f < frames; f++) order.forEach((j, i) => turns.set((head.bones[i].r).map((v) => Math.round(v * 32767)), (f * order.length + i) * 4));
    for (const ch of clip.channels) {
      const bone = place.get(skin.joints.indexOf(ch.target.node));
      if (bone === undefined) continue;
      const s = clip.samplers[ch.sampler], times = read(s.input).flat(), values = read(s.output);
      for (let f = 0; f < frames; f++) {
        const [a, b, k] = at(times, f / head.fps);
        if (ch.target.path === "rotation") {
          const p = values[a], q = values[b], sign = p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3] < 0 ? -1 : 1, m = p.map((v, i) => v + (q[i] * sign - v) * k), len = Math.hypot(...m) || 1;
          turns.set(m.map((v) => Math.round((v / len) * 32767)), (f * order.length + bone) * 4);
        } else if (ch.target.path === "translation" && bone === 0) hips.set(values[a].map((v, i) => v + (values[b][i] - v) * k), f * 3);
      }
    }
    push(turns);
    push(hips);
  }
}
push(Uint16Array.from(idx));
const text = Buffer.from(JSON.stringify(head)), title = Buffer.alloc(8);
title.writeUInt32LE(0x4c415250, 0);
title.writeUInt32LE(text.length + ((4 - (text.length % 4)) % 4), 4);
writeFileSync(`${out}.bin`, Buffer.concat([title, text, Buffer.alloc((4 - (text.length % 4)) % 4, 32), ...parts]));
const image = gltf.images[gltf.textures[gltf.materials[part.material ?? 0].pbrMetallicRoughness.baseColorTexture.index].source], view = gltf.bufferViews[image.bufferView];
await sharp(bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength)).resize(+size, +size).webp({ quality: 82 }).toFile(`${out}.webp`);
console.log(out.split(/[\\/]/).pop(), head.vertices, "points", idx.length / 3, "triangles", head.frames, "frames");
