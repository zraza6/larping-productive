/**
 * The same evening, from inside the house.
 *
 * The rules do not know this file exists. It reads the game, like the view from above does, and draws it with WebGL:
 * once upside down for the shiny floors, once back to front for the bathroom mirror, and once for you.
 */

import { bossPhase, lure, type Game } from "../engine";
import { calm, once, type Art, type View } from "../render/art";
import type { HeroId } from "../content";
import { DESK, H as DOWN_H, W as DOWN_W, upstairs } from "../world";
import { Batch, WHITE, camera, liveTexture, program, target, texture, type Camera, type Eye, type GL } from "./gl";
import { MIRROR, SWAPS, blocked, buildHouse } from "./house";
import { materialSheet } from "./kit";
import { lightMap, shineMap, shineUpstairs } from "./light";
import { gather, makeCrowd, seesMirror, type Actor, type Looker, type Thing } from "./people";
import { SKIN, loadModel, type Model } from "./model";
import { body } from "./puff";
import { BELOW, LOFT_RECT, LOFT_SWAPS, buildUpstairs } from "./upstairs";
import { BLUR, FINISH, FLOOR, GLASS, SKY, SOFT, SOLID } from "./shaders";

export type ViewKind = "top" | "behind" | "front" | "eyes";
/** Where the player looks. The mouse, a finger, a stick or the arrow keys turn it. */
export type Look = { yaw: number; pitch: number; heading: number; kind: ViewKind };
export const newLook = (kind: ViewKind): Look => ({ yaw: kind === "front" ? Math.PI / 2 : -Math.PI / 2, pitch: -0.04, heading: -Math.PI / 2, kind });
/** Changes the view. From the front, the camera walks backwards ahead of you. */
export function setView(look: Look, kind: ViewKind) {
  if ((look.kind === "front") !== (kind === "front")) look.yaw = kind === "front" ? look.heading + Math.PI : look.heading;
  look.kind = kind;
}

export type DeepArt = { floor: HTMLImageElement; loft: HTMLImageElement; sky: HTMLImageElement; facade: HTMLImageElement; hands: HTMLImageElement };
export async function loadDeepArt(hero: HeroId): Promise<DeepArt> {
  const small = matchMedia("(pointer: coarse)").matches;
  const [floor, loft, sky, facade, hands] = await Promise.all([
    once(small ? "/art/3d/floor-small.webp" : "/art/3d/floor.webp"), once("/art/3d/floor-up.webp"), once("/art/3d/sky.webp"), once("/art/3d/facade.webp"), once(`/art/3d/hands-${hero}.webp`),
  ]);
  return { floor, loft, sky, facade, hands };
}

const EYE = 104;
/** The evening opens on the desk, unless you are faster than that. */
export const inOpening = (g: Game) => g.elapsed < 1.9 && !g.duel && !upstairs(g.player);
const turn = (from: number, to: number, k: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
const FOG: [number, number, number] = [0.17, 0.1, 0.12];
const DAWN: [number, number, number] = [0.62, 0.4, 0.27];

export type Inside = { draw(g: Game, look: Look, view: View, dt: number): Camera; free(): void };

export function openHouse(canvas: HTMLCanvasElement, art: Art, deep: DeepArt, hero: HeroId): Inside | null {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" }) as GL | null;
  if (!gl) return null;
  const solid = program(gl, SOLID.vertex, SOLID.fragment), floor = program(gl, FLOOR.vertex, FLOOR.fragment), soft = program(gl, SOFT.vertex, SOFT.fragment), glass = program(gl, GLASS.vertex, GLASS.fragment);
  const skin = program(gl, SKIN.vertex, SKIN.fragment), models = new Map<string, Model>();
  // The sculptures arrive one by one. Until then the drawn characters stand in for them.
  for (const name of [`hero-${hero}`, "boss-smug", "boss-worry", "boss-angry", "boss-laugh", "boss-cry"]) void loadModel(gl, name).then((m) => models.set(name, m)).catch(() => undefined);
  const sky = program(gl, SKY.vertex, SKY.fragment), blur = program(gl, BLUR.vertex, BLUR.fragment), finish = program(gl, FINISH.vertex, FINISH.fragment);
  const white = document.createElement("canvas");
  white.width = white.height = 4;
  const wc = white.getContext("2d")!;
  wc.fillStyle = "#fff";
  wc.fillRect(0, 0, 4, 4);
  const black = document.createElement("canvas");
  black.width = black.height = 4;
  black.getContext("2d")!.fillRect(0, 0, 4, 4);
  const tex = {
    map: texture(gl, art.map), atlas: texture(gl, art.atlas), walk: texture(gl, art.hero), act: texture(gl, art.act), fx: texture(gl, art.fx), floor: texture(gl, deep.floor), loft: texture(gl, deep.loft),
    sky: texture(gl, deep.sky, true), facade: texture(gl, deep.facade), kit: texture(gl, materialSheet()), white: texture(gl, white), shine: texture(gl, shineMap()), shineUp: texture(gl, shineUpstairs()), black: texture(gl, black),
  };
  const house = buildHouse(gl), loft = buildUpstairs(gl), crowd = makeCrowd(gl), light = lightMap(), lit = liveTexture(gl), empty = gl.createVertexArray();
  const ground = new Batch(gl, true), pane = new Batch(gl, true);
  ground.quad([[-3000, -2600, 0], [5700, -2600, 0], [5700, 4200, 0], [-3000, 4200, 0]], [0, 0, 1, 0, 1, 1, 0, 1], WHITE, [0, 0]);
  pane.quad([[MIRROR.x1, MIRROR.y, MIRROR.z2], [MIRROR.x2, MIRROR.y, MIRROR.z2], [MIRROR.x2, MIRROR.y, MIRROR.z1], [MIRROR.x1, MIRROR.y, MIRROR.z1]], [0, 0, 1, 0, 1, 1, 0, 1], WHITE, [1465, 380]);
  const back = target(gl, true), mirror = target(gl, true), scene = target(gl, true), glowA = target(gl, false), glowB = target(gl, false);
  const eye: Eye = { x: DESK.x, y: 700, z: EYE, yaw: -Math.PI / 2, pitch: 0, roll: 0, fov: 1.15 };
  let floorNow = false, quality = 1, slow = 1 / 60, bob = 0, ready = false, hurt = 0, wild = 0, kick = 0, lastHp = 0, distance = 175, lean = 0, round = 0;

  /** Decides where the camera is. In your own eyes most of the time, but it helps when it matters. */
  function aim(g: Game, look: Look, dt: number) {
    if (floorNow !== upstairs(g.player)) [floorNow, ready] = [upstairs(g.player), false];
    const p = g.player, b = g.boss, behind = look.kind !== "eyes", flip = look.kind === "front" ? Math.PI : 0, opening = inOpening(g);
    const face = Math.atan2(b.y - 40 - p.y, b.x - p.x);
    let yaw = look.yaw, pitch = look.pitch, speed = 40, fov = 1.15, roll = 0;
    if (g.duel) [yaw, pitch, speed, fov] = [face + flip, behind ? -0.1 : 0.12, 7, 1.02];
    else if (g.knock || (p.stun > 0 && g.blocked > 14)) [yaw, pitch, speed, fov] = [face + flip, behind ? 0 : 0.12, 12, 1.4];
    else if (g.trance) {
      const at = lure(g.trance.id);
      [yaw, pitch, speed, fov] = [Math.atan2(at.by - p.y - 1, at.bx - p.x) + flip + Math.sin(g.elapsed * 2.2) * 0.22, Math.sin(g.elapsed * 3.1) * 0.08, 6, 1.28 + Math.sin(g.elapsed * 4) * 0.08];
      roll = Math.sin(g.elapsed * 2.6) * 0.09;
    } else if (g.phase === "send") [yaw, pitch, speed] = [look.yaw + dt * 0.6, behind ? -0.12 : 0.06, 40];
    if (speed < 40 || g.phase === "send") {
      look.yaw = turn(look.yaw, yaw, Math.min(1, speed * dt));
      look.pitch += (pitch - look.pitch) * Math.min(1, speed * dt);
    }
    if (bossPhase(g) === 3 && p.walking) fov = 1.28;
    if (p.boost > 0) fov += 0.06;
    bob += dt * (p.walking ? 11 : 1.6);
    hurt = Math.max(0, hurt - dt * 1.6);
    if (p.stun > 0.6) hurt = 1;
    wild += ((g.trance ? 1 : 0) - wild) * Math.min(1, dt * 5);
    if (b.hp < lastHp) kick = 1;
    lastHp = b.hp;
    kick = Math.max(0, kick - dt * 5);
    const shake = calm() ? 0 : g.shake * (behind ? 10 : 14), jolt = () => (Math.random() - 0.5) * shake, pull = g.lures.find((l) => l.pulling);
    if (pull && !g.trance) {
      const at = lure(pull.id);
      roll += Math.sin(Math.atan2(at.by - p.y, at.bx - p.x) - look.yaw) * 0.07 * pull.awake;
    }
    const step = p.walking ? 1 : 0.25;
    // From the front you would miss what caught you, so the camera walks around.
    round += ((flip && g.trance ? Math.PI : 0) - round) * Math.min(1, dt * 5);
    if (opening) {
      // The first seconds belong to him: he lands on your desk.
      Object.assign(eye, { x: 1765 + Math.sin(g.elapsed * 0.5) * 26, y: 742 - g.elapsed * 14, z: 150, yaw: -Math.PI / 2, pitch: g.elapsed < 1.2 ? 0.34 - g.elapsed * 0.2 : -0.03, roll: 0, fov: 1.2 });
      eye.y = Math.min(eye.y, 612);
      eye.z += jolt();
      return;
    }
    const from = look.yaw + round;
    eye.yaw = from;
    eye.pitch = look.pitch + Math.sin(bob * 0.5) * 0.004 * step - kick * 0.02;
    eye.roll += (roll + Math.sin(bob * 0.5) * 0.006 * step - eye.roll) * Math.min(1, dt * 8);
    eye.fov += (fov - eye.fov) * Math.min(1, dt * 5);
    if (behind && g.duel) {
      // A fight is filmed from the hallway, with both of you in the picture.
      const x = 1966, y = 608, tx = p.x * 0.42 + b.x * 0.58, ty = p.y * 0.42 + b.y * 0.58, k = Math.min(1, dt * 6), d = Math.hypot(tx - x, ty - y);
      eye.x += (x - eye.x) * k;
      eye.y += (y - eye.y) * k;
      eye.z += (118 - eye.z) * k;
      eye.fov += (1.02 - eye.fov) * k;
      eye.roll = 0;
      eye.yaw = turn(eye.yaw, Math.atan2(ty - y, tx - x), 1);
      eye.pitch = Math.atan2(82 - eye.z, d) + jolt() * 0.001;
      eye.x += jolt() * 0.5;
      eye.z += jolt() * 0.5;
      return;
    }
    if (behind || g.phase === "send") {
      const want = g.duel ? 215 : 180, cx = Math.cos(from), sy = Math.sin(from), room = blocked(p.x, p.y, p.x - cx * want, p.y - sy * want);
      distance += (Math.max(24, want * Math.min(1, room) - 14) - distance) * Math.min(1, dt * 9);
      // Over the shoulder in the open, straight behind the head in a corner.
      const side = 30 * Math.min(1, distance / 180), ex = p.x - cx * distance - sy * side, ey = p.y - sy * distance + cx * side, free = Math.min(1, blocked(p.x, p.y, ex, ey) * 0.94);
      Object.assign(eye, { x: p.x + (ex - p.x) * free, y: p.y + (ey - p.y) * free, z: 150 + (180 - distance) * 0.2 + Math.sin(bob) * step, pitch: eye.pitch - 0.13 });
      if (!ready) distance = want;
      // Nobody wants to look through the back of his head.
      const bx = b.x - p.x, by = b.y - p.y, along = -(bx * cx + by * sy), off = Math.abs(bx * sy - by * cx), big = b.hp > 0 && !upstairs(p) ? 74 : 0;
      if (along > 20 && along < distance + big && off < big) distance = Math.max(30, along - big);
      lean = 0;
    } else {
      // At the desk you lean back, or all you would see is his belly.
      lean += ((g.duel ? 118 : 0) - lean) * Math.min(1, dt * 7);
      const room = Math.min(1, blocked(p.x, p.y, p.x - Math.cos(look.yaw) * 130, p.y - Math.sin(look.yaw) * 130)) * 130 - 10;
      const l = Math.max(0, Math.min(lean, room));
      Object.assign(eye, { x: p.x - Math.cos(look.yaw) * l, y: p.y - Math.sin(look.yaw) * l, z: EYE + Math.sin(bob) * 2.6 * step - (g.grab ? 6 : 0) });
    }
    ready = true;
    eye.x += jolt() * 0.5;
    eye.y += jolt() * 0.5;
    eye.z += jolt() * 0.7;
  }

  const SAME = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), STREET = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...BELOW, 1]), place = new Float32Array(16), bodies = new Map<string, Batch>();
  const sheets = { atlas: art.atlas, walk: art.hero, act: art.act };
  const put = (q: { x: number; y: number; z: number; h: number; turn: number; spin: number; sx: number; sy: number }) => {
    const cs = Math.cos(q.spin), sn = Math.sin(q.spin), rx = Math.sin(q.turn), ry = -Math.cos(q.turn), a = q.h * q.sx, u = q.h * q.sy;
    const X = [a * cs * rx, a * cs * ry, a * sn], Z = [-u * sn * rx, -u * sn * ry, u * cs], Y = [q.h * Math.cos(q.turn), q.h * Math.sin(q.turn), 0];
    place.set([...X, 0, ...Y, 0, ...Z, 0, q.x - Z[0] / 2, q.y - Z[1] / 2, q.z + u / 2 - Z[2] / 2, 1]);
  };
  function drawActor(q: Actor) {
    const m = models.get(q.model);
    if (!m) return;
    put(q);
    skin.f("uAt", q.x, q.y);
    skin.f("uTone", q.tone, q.tone, q.tone);
    m.draw(skin, place, { frame: q.walking ? q.walk : m.still, pose: q.pose, jelly: q.jelly });
  }
  /** Every pose gets its body the first time it is needed. */
  function drawThing(q: Thing) {
    const key = `${q.from}:${q.name}:${q.shape}:${q.thick}`;
    let b = bodies.get(key);
    if (!b) bodies.set(key, (b = body(gl!, sheets[q.from], q.rect, q.shape, q.thick)));
    put(q);
    solid.t("uTex", 0, tex[q.from]);
    solid.m("uModel", place);
    solid.f("uSpot", q.x, q.y, 1);
    solid.f("uTone", q.tone, q.tone, q.tone);
    b.draw();
  }

  const flips = { none: [0, 0], floor: [1, 0], mirror: [0, MIRROR.y] } as const;
  function world(cam: Camera, flip: keyof typeof flips, g: Game, you: { atlas: number; flat: number } | null, soften: boolean, fog: readonly number[]) {
    const [fx, fy] = flips[flip], late = Math.max(0, Math.min(1, (g.time - 12) / 170)), e = cam.eye, high = upstairs(g.player);
    gl!.clear(gl!.DEPTH_BUFFER_BIT);
    gl!.disable(gl!.BLEND);
    gl!.depthMask(false);
    gl!.disable(gl!.DEPTH_TEST);
    sky.use();
    sky.t("uTex", 0, tex.sky);
    sky.f("uF", ...cam.f);
    sky.f("uR", ...cam.r);
    sky.f("uU", ...cam.u);
    sky.f("uLens", cam.sx, cam.sy);
    sky.f("uLate", late);
    sky.f("uFlip", fx, fy);
    sky.f("uTime", g.elapsed);
    gl!.bindVertexArray(empty);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    gl!.enable(gl!.DEPTH_TEST);
    gl!.depthMask(true);
    if (flip !== "floor") {
      floor.use();
      floor.m("uCam", cam.m);
      floor.m("uModel", SAME);
      floor.f("uFlip", fx, fy);
      floor.f("uEye", e.x, flip === "mirror" ? 2 * MIRROR.y - e.y : e.y, e.z);
      floor.f("uFog", fog[0], fog[1], fog[2]);
      floor.f("uTime", g.elapsed);
      const [w, h] = scene.size();
      floor.f("uSize", w, h);
      floor.t("uTex", 0, high ? tex.loft : tex.floor);
      floor.t("uLight", 1, lit.tex);
      floor.t("uShine", 2, flip !== "none" ? tex.black : high ? tex.shineUp : tex.shine);
      floor.t("uBack", 3, flip === "none" ? back.tex : tex.white);
      floor.f("uRect", ...(high ? LOFT_RECT : ([0, 0, DOWN_W, DOWN_H] as const)));
      (high ? loft.floor : ground).draw();
      if (high) {
        // Far below the balcony: the front yard and the street.
        floor.t("uTex", 0, tex.floor);
        floor.t("uShine", 2, tex.black);
        floor.m("uModel", STREET);
        floor.f("uRect", BELOW[0], BELOW[1], DOWN_W, DOWN_H);
        ground.draw();
      }
    }
    solid.use();
    solid.m("uCam", cam.m);
    solid.m("uModel", SAME);
    solid.f("uSpot", 0, 0, 0);
    solid.f("uTone", 1, 1, 1);
    solid.f("uFlip", fx, fy);
    solid.f("uEye", e.x, e.y, e.z);
    solid.f("uFog", fog[0], fog[1], fog[2]);
    solid.t("uLight", 1, lit.tex);
    solid.f("uCut", 0.1);
    // Asleep they are furniture. Awake they are somebody.
    const swap = (id: string) => !g.lures.some((l) => l.id === id && l.awake > 0.35);
    for (const [t, b, n] of [
      ...(high ? [[tex.loft, loft.clean, undefined], [tex.map, loft.map, undefined], [tex.facade, loft.facade, undefined], [tex.kit, loft.built, undefined], ...LOFT_SWAPS.filter(swap).map((id) => [tex.kit, loft.swaps[id], undefined] as const)] as const : [
      [tex.floor, house.clean, undefined], [tex.map, house.map, undefined], [tex.facade, house.facade, undefined], [tex.kit, house.built, undefined],
      ...SWAPS.filter((id) => swap(id) && !(id === "mow" && (g.task?.id === "mow" || g.choresDone.includes("mow"))) && !(id === "vacuum" && g.task?.id === "vacuum")).map((id) => [tex.kit, house.swaps[id], undefined] as const),
      ] as const),
      [tex.white, crowd.flat, you?.flat], [tex.atlas, crowd.atlas, you?.atlas],
    ] as const) {
      solid.t("uTex", 0, t);
      solid.f("uCut", b === crowd.atlas ? 0.5 : 0.1);
      b.draw(n);
    }
    solid.f("uCut", 0.4);
    for (const q of crowd.things) if (!(you && q.mine)) drawThing(q);
    if (models.size) {
      skin.use();
      skin.m("uCam", cam.m);
      skin.f("uFlip", fx, fy);
      skin.f("uEye", e.x, e.y, e.z);
      skin.f("uFog", fog[0], fog[1], fog[2]);
      skin.t("uLight", 1, lit.tex);
      for (const q of crowd.actors) if (!(you && q.mine)) drawActor(q);
    }
    if (!soften) return;
    gl!.enable(gl!.BLEND);
    gl!.depthMask(false);
    soft.use();
    soft.m("uCam", cam.m);
    soft.m("uModel", SAME);
    soft.f("uFlip", fx, fy);
    soft.t("uTex", 0, tex.fx);
    gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);
    soft.f("uAdd", 0);
    if (flip !== "floor") crowd.shade.draw();
    gl!.blendFunc(gl!.ONE, gl!.ONE);
    soft.f("uAdd", 1);
    crowd.glow.draw();
    gl!.depthMask(true);
    gl!.disable(gl!.BLEND);
  }

  const full = () => {
    gl.bindVertexArray(empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  return {
    draw(g, look, view, dt) {
      // A slow graphics chip gets fewer pixels, not fewer frames.
      if (dt > 0) slow += (dt - slow) * 0.04;
      if (slow > 1 / 38 && quality > 0.5) [quality, slow] = [quality - 0.12, 1 / 60];
      const scale = quality * (view.touch ? Math.min(1.25, view.dpr) : Math.min(1.5, view.dpr)), W = Math.round(view.width * scale), H = Math.round(view.height * scale);
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }
      aim(g, look, dt);
      const cam = camera(eye, W / H), late = Math.max(0, Math.min(1, (g.time - 12) / 170)), fog = FOG.map((v, i) => DAWN[i] + (v - DAWN[i]) * late), eyes = look.kind === "eyes" && !inOpening(g) && g.phase !== "send";
      const who: Looker = { right: cam.r0, x: eye.x, y: eye.y, yaw: eye.yaw, heading: eyes ? eye.yaw : look.heading };
      const near = !eyes && Math.hypot(eye.x - g.player.x, eye.y - g.player.y) < 62, you = gather(crowd, g, who, { w: art.hero.width, h: art.hero.height }, view.touch, eyes, (n) => models.has(n));
      light.paint(g, eye.yaw);
      lit.paint(light.canvas);
      const k = view.touch ? 0.4 : 0.6;
      gl.enable(gl.DEPTH_TEST);
      back.begin(W * k, H * k);
      world(cam, "floor", g, eyes || near ? you : null, true, fog);
      const vain = seesMirror(eye.x, eye.y, eye.yaw);
      if (vain) {
        mirror.begin(W * 0.75, H * 0.75);
        world(cam, "mirror", g, null, true, fog);
      }
      scene.begin(W, H);
      world(cam, "none", g, eyes || near ? you : null, true, fog);
      if (vain) {
        glass.use();
        glass.m("uCam", cam.m);
        glass.m("uModel", SAME);
        glass.f("uFlip", 0, 0);
        glass.f("uSize", W, H);
        glass.f("uTime", g.elapsed);
        glass.t("uBack", 0, mirror.tex);
        pane.draw();
      }
      // Bright things spill over their edges.
      gl.disable(gl.DEPTH_TEST);
      blur.use();
      glowA.begin(W / 4, H / 4);
      blur.t("uTex", 0, scene.tex);
      blur.f("uCut", 0.62);
      blur.f("uStep", 1.4 / (W / 4), 0);
      full();
      glowB.begin(W / 4, H / 4);
      blur.t("uTex", 0, glowA.tex);
      blur.f("uCut", 0);
      blur.f("uStep", 0, 1.4 / (H / 4));
      full();
      glowA.begin(W / 4, H / 4);
      blur.t("uTex", 0, glowB.tex);
      blur.f("uStep", 3.2 / (W / 4), 0);
      full();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      finish.use();
      finish.t("uTex", 0, scene.tex);
      finish.t("uGlow", 1, glowA.tex);
      finish.f("uTime", g.elapsed);
      finish.f("uWild", wild);
      finish.f("uHurt", hurt);
      finish.f("uSize", W, H);
      full();
      return cam;
    },
    free() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
