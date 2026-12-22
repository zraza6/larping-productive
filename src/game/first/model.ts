/** Sculpted characters: reads the files made by tools/pack-model.mjs, bends their bones, and puts them on the screen. */

import { smooth, type GL, type Program } from "./gl";
import { LIT } from "./shaders";

type Bone = { name: string; parent: number; t: number[]; r: number[]; s: number[]; inverse: number[] };
type Head = { vertices: number; indices: number; min: number[]; tallness: number; span: number; bones: Bone[] | null; root?: { t: number[]; r: number[]; s: number[] }; frames: number; fps: number };
type Mat = Float32Array;

const LIMIT = 24;
export const SKIN = {
  vertex: `
layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUv; layout(location=2) in vec3 aNormal; layout(location=3) in vec4 aJoint; layout(location=4) in vec4 aWeight;
uniform mat4 uCam; uniform mat4 uModel; uniform mat4 uBones[${LIMIT}]; uniform vec2 uFlip; uniform vec3 uMin; uniform vec2 uSpan; uniform float uSkinned; uniform vec4 uJelly;
out vec2 vUv; out vec3 vWorld; out vec3 vNormal;
void main() {
  vec4 p = vec4(aPos * uSpan.x + uMin, 1.0); vec3 n = aNormal;
  if (uSkinned > 0.5) {
    mat4 b = uBones[int(aJoint.x)] * aWeight.x + uBones[int(aJoint.y)] * aWeight.y + uBones[int(aJoint.z)] * aWeight.z + uBones[int(aJoint.w)] * aWeight.w;
    p = b * p; n = mat3(b) * n;
  }
  // To one unit tall with the feet on the ground, then from "y is up" to "z is up".
  vec3 q = vec3(p.x, p.z, p.y - uMin.y * (1.0 - uSkinned)) / uSpan.y; n = normalize(vec3(n.x, n.z, n.y));
  // Dough: it wobbles sideways, more at the top, and its sides breathe.
  float h = clamp(q.z, 0.0, 1.2);
  q.x += sin(uJelly.x + h * 3.0) * uJelly.y * h * h; q.y += cos(uJelly.x * 0.8 + h * 2.2) * uJelly.y * 0.7 * h * h;
  q.xy *= 1.0 + sin(uJelly.x * 1.3 + h * 5.0) * uJelly.z; q.xy += n.xy * sin(uJelly.x * 2.0 + q.x * 9.0 + h * 8.0) * uJelly.w;
  vec3 w = (uModel * vec4(q, 1.0)).xyz; vec3 m = normalize(mat3(uModel) * n);
  vNormal = m; vUv = aUv; vWorld = w;
  if (uFlip.x > 0.5) w.z = -w.z;
  if (uFlip.y > 0.5) w.y = 2.0 * uFlip.y - w.y;
  gl_Position = uCam * vec4(w, 1.0);
}`,
  fragment: `
uniform sampler2D uTex; uniform vec2 uFlip; uniform vec2 uAt; uniform vec3 uTone; uniform float uGloss; uniform float uGlow; uniform vec3 uHue;
in vec2 vUv; in vec3 vWorld; in vec3 vNormal; out vec4 o; ${LIT}
void main() {
  if (uFlip.y > 0.5 && vWorld.y < uFlip.y + 2.0) discard;
  vec3 c = pow(texture(uTex, vUv).rgb, vec3(2.2)) * uTone, n = normalize(vNormal), v = normalize(uEye - vWorld);
  // The red clay can be any clay. Eyes, papers and cables keep their colour.
  if (uHue.x > 0.0) c = mix(c, uHue * dot(c, vec3(0.5, 0.3, 0.2)), smoothstep(0.015, 0.07, c.r - max(c.g, c.b) * 1.25));
  // Big things use the light where each part of them is, small ones the light where they stand.
  vec2 at = uAt.x > 0.0 ? uAt : vWorld.xy + n.xy * 26.0;
  vec3 col = shine(c, n, vWorld, at, uGloss);
  // A thin edge of light lifts them off the background.
  col += raw(at) * raw(at) * pow(1.0 - max(dot(n, v), 0.0), 3.0) * 0.55 * (0.4 + 0.6 * max(n.z, 0.0));
  col += c * uGlow;
  o = vec4(fog(col, distance(uEye, vWorld)), 1.0);
}` };

const compose = (t: number[], r: ArrayLike<number>, s: number[], m: Mat) => {
  const [x, y, z, w] = [r[0], r[1], r[2], r[3]], x2 = x + x, y2 = y + y, z2 = z + z;
  m[0] = (1 - (y * y2 + z * z2)) * s[0]; m[1] = (x * y2 + w * z2) * s[0]; m[2] = (x * z2 - w * y2) * s[0]; m[3] = 0;
  m[4] = (x * y2 - w * z2) * s[1]; m[5] = (1 - (x * x2 + z * z2)) * s[1]; m[6] = (y * z2 + w * x2) * s[1]; m[7] = 0;
  m[8] = (x * z2 + w * y2) * s[2]; m[9] = (y * z2 - w * x2) * s[2]; m[10] = (1 - (x * x2 + y * y2)) * s[2]; m[11] = 0;
  m[12] = t[0]; m[13] = t[1]; m[14] = t[2]; m[15] = 1;
  return m;
};
const times = (a: Mat, b: ArrayLike<number>, m: Mat) => {
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) m[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return m;
};

/** Extra turns on top of the walk, in degrees, in the character's own space: x lifts forward, z tips sideways, y twists. */
export type Pose = Partial<Record<string, [x: number, y: number, z: number]>>;
export type Model = { draw(shader: Program, place: Float32Array, o: { frame: number; pose?: Pose; jelly?: [number, number, number, number] }): void; frames: number; fps: number; still: number };

export type Mood = "smug" | "worry" | "angry" | "laugh" | "cry";
/** Which sculpture fits what he is doing. */
export function moodOf(name: string, angry: boolean): Mood {
  if (/run|caught|cry/.test(name)) return "cry";
  if (/laugh|eat/.test(name)) return "laugh";
  if (/worry|hurt/.test(name)) return "worry";
  return angry || /jump|aim|throw|angry/.test(name) ? "angry" : "smug";
}

/** What the body does on top of walking. */
export function gesture(pose: string, t: number, beat: number, pushing: boolean, chasing: boolean): Pose {
  const s = Math.sin, k = s(t * 22);
  if (pose === "type0" || pose === "type1") {
    const a = pose === "type0" ? 14 : -14;
    return { LeftArm: [58 + a, 0, -10], RightArm: [58 - a, 0, 10], LeftForeArm: [42, 0, -14], RightForeArm: [42, 0, 14], Head: [14, 0, 0], Spine01: [8, 0, 0] };
  }
  if (pose === "aim") return { RightArm: [-150, 0, -24], RightForeArm: [-30, 0, 0], LeftArm: [40, 0, -12], Spine01: [-14, -24, 0] };
  if (pose === "throw") return { RightArm: [104, 0, 8], RightForeArm: [6, 0, 0], LeftArm: [-30, 0, 0], Spine01: [18, 22, 0], Head: [-8, 0, 0] };
  if (pose.startsWith("cheer")) return { LeftArm: [158, 0, -26 + k * 12], RightArm: [158, 0, 26 + k * 12], Head: [-14, 0, k * 6], Spine01: [-6, 0, k * 4] };
  if (pose.startsWith("pull")) return { LeftArm: [86 + k * 16, 0, -24], RightArm: [86 - k * 16, 0, 24], LeftForeArm: [-18, 0, 0], RightForeArm: [-18, 0, 0], Spine: [-20, 0, k * 7], Head: [-16, k * 14, 0] };
  if (pose === "trance") return { LeftArm: [30 + s(t * 11) * 40, 0, -50], RightArm: [30 - s(t * 11) * 40, 0, 50], Spine: [0, s(t * 5.5) * 20, s(t * 11) * 12], Head: [0, 0, s(t * 11 + 1) * 20] };
  if (pose === "sleep") return { Head: [38, 0, s(t * 1.4) * 8], Spine01: [16, 0, 0], LeftArm: [4, 0, 0], RightArm: [4, 0, 0] };
  if (pushing) return { LeftArm: [62, 0, -4], RightArm: [62, 0, 4], LeftForeArm: [14, 0, 0], RightForeArm: [14, 0, 0], Spine01: [10, 0, 0] };
  if (chasing && beat) return { Spine: [16, 0, 0], LeftForeArm: [56, 0, 0], RightForeArm: [56, 0, 0], Head: [-10, 0, 0] };
  return beat ? {} : { Spine01: [s(t * 1.8) * 1.4, 0, 0], Head: [s(t * 0.9) * 2, s(t * 0.5) * 7, 0] };
}

export async function loadModel(gl: GL, name: string): Promise<Model> {
  const picture = new Image();
  picture.src = `/models/${name}.webp`;
  const [data] = await Promise.all([fetch(`/models/${name}.bin`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(name)))), picture.decode()]);
  const size = new DataView(data).getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 8, size))) as Head, n = head.vertices, tex = smooth(gl, picture);
  let at = 8 + size;
  const next = <T>(bytes: number, make: (buffer: ArrayBuffer, offset: number) => T) => {
    const v = make(data, at);
    at += bytes + ((4 - (bytes % 4)) % 4);
    return v;
  };
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);
  const attribute = (slot: number, width: number, type: number, normal: boolean, view: ArrayBufferView) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, view, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, width, type, normal, 0, 0);
  };
  attribute(0, 3, gl.UNSIGNED_SHORT, true, next(n * 6, (b, o) => new Uint16Array(b, o, n * 3)));
  attribute(1, 2, gl.UNSIGNED_SHORT, true, next(n * 4, (b, o) => new Uint16Array(b, o, n * 2)));
  attribute(2, 4, gl.BYTE, true, next(n * 4, (b, o) => new Int8Array(b, o, n * 4)));
  const bones = head.bones, B = bones?.length ?? 0;
  let turns: Int16Array | null = null, hips: Float32Array | null = null;
  if (bones) {
    attribute(3, 4, gl.UNSIGNED_BYTE, false, next(n * 4, (b, o) => new Uint8Array(b, o, n * 4)));
    attribute(4, 4, gl.UNSIGNED_BYTE, true, next(n * 4, (b, o) => new Uint8Array(b, o, n * 4)));
    if (head.frames) {
      turns = next(head.frames * B * 8, (b, o) => new Int16Array(b, o, head.frames * B * 4));
      hips = next(head.frames * 12, (b, o) => new Float32Array(b, o, head.frames * 3));
    }
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, next(head.indices * 2, (b, o) => new Uint16Array(b, o, head.indices)), gl.STATIC_DRAW);
  gl.bindVertexArray(null);

  const world = Array.from({ length: B }, () => new Float32Array(16)), local = new Float32Array(16), skin = new Float32Array(LIMIT * 16), root = head.root ? compose(head.root.t, head.root.r, head.root.s, new Float32Array(16)) : new Float32Array(16), q = [0, 0, 0, 1];
  const move = (frame: number, pose: Pose) => {
    if (!bones) return;
    const f = head.frames ? ((frame % head.frames) + head.frames) % head.frames : 0, a = Math.floor(f), b = (a + 1) % Math.max(1, head.frames), k = f - a;
    bones.forEach((bone, i) => {
      let r: ArrayLike<number> = bone.r, t = bone.t;
      if (turns) {
        let dot = 0;
        for (let c = 0; c < 4; c++) dot += turns[(a * B + i) * 4 + c] * turns[(b * B + i) * 4 + c];
        let len = 0;
        for (let c = 0; c < 4; c++) {
          q[c] = turns[(a * B + i) * 4 + c] * (1 - k) + turns[(b * B + i) * 4 + c] * k * (dot < 0 ? -1 : 1);
          len += q[c] * q[c];
        }
        len = Math.sqrt(len) || 1;
        for (let c = 0; c < 4; c++) q[c] /= len;
        r = q;
        // Walk on the spot: the game decides where the body goes.
        if (i === 0 && hips) t = [bone.t[0], hips[a * 3 + 1] * (1 - k) + hips[b * 3 + 1] * k, bone.t[2]];
      }
      times(bone.parent < 0 ? root : world[bone.parent], compose(t, r, bone.s, local), world[i]);
      const extra = pose[bone.name];
      if (!extra) return;
      const [ax, ay, az] = [-extra[0], extra[1], extra[2]].map((v) => (v * Math.PI) / 180), cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az), m = world[i];
      for (let c = 0; c < 3; c++) {
        let [x, y, z] = [m[c * 4], m[c * 4 + 1], m[c * 4 + 2]];
        [y, z] = [y * cx - z * sx, y * sx + z * cx];
        [x, y] = [x * cz - y * sz, x * sz + y * cz];
        [x, z] = [x * cy + z * sy, z * cy - x * sy];
        m[c * 4] = x;
        m[c * 4 + 1] = y;
        m[c * 4 + 2] = z;
      }
    });
    bones.forEach((bone, i) => times(world[i], bone.inverse, skin.subarray(i * 16, i * 16 + 16)));
  };
  // The moment of the walk when the feet are closest together is how they stand.
  let still = 0;
  if (bones && head.frames) {
    const L = bones.findIndex((b) => b.name === "LeftFoot"), R = bones.findIndex((b) => b.name === "RightFoot");
    let best = 1e9;
    for (let f = 0; f < head.frames; f++) {
      move(f, {});
      const d = Math.abs(world[L][14] - world[R][14]) + Math.abs(world[L][13] - world[R][13]);
      if (d < best) [best, still] = [d, f];
    }
  }
  return {
    frames: head.frames, fps: head.fps, still,
    draw(shader, place, o) {
      move(o.frame, o.pose ?? {});
      shader.t("uTex", 0, tex);
      shader.m("uModel", place);
      shader.f("uMin", head.min[0], head.min[1], head.min[2]);
      shader.f("uSpan", head.span, head.tallness);
      shader.f("uSkinned", bones ? 1 : 0);
      const j = o.jelly ?? [0, 0, 0, 0];
      shader.f("uJelly", j[0], j[1], j[2], j[3]);
      if (bones) shader.bones(skin);
      gl.bindVertexArray(vao);
      gl.drawElements(gl.TRIANGLES, head.indices, gl.UNSIGNED_SHORT, 0);
      gl.bindVertexArray(null);
    },
  };
}
