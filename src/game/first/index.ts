/**
 * The same evening, from inside the house.
 *
 * The rules do not know this file exists. It reads the game, like the view from above does, and draws it with WebGL:
 * once upside down for the shiny floors, once back to front for the bathroom mirror, and once for you.
 */

import { bossPhase, lure , daylight, nightfall, skyTime, type Game } from "../engine";
import { calm, once, type Art, type View } from "../render/art";
import type { HeroId } from "../content";
import { DESK, SOUTH, UP, W as DOWN_W, spotOf, upstairs } from "../world";
import { Batch, WHITE, camera, fineTexture, liveTexture, program, smooth, target, texture, type Camera, type Eye, type GL, type Target } from "./gl";
import { MIRROR, SWAPS, blocked, buildHouse } from "./house";
import { materialSheet } from "./kit";
import { lampMap, lightMap } from "./light";
import { gather, makeCrowd, seesMirror, type Actor, type Looker, type Thing } from "./people";
import { SKIN, loadModel, type Model } from "./model";
import { body } from "./puff";
import { tallGrass } from "./grass";
import { buildHats } from "./hats";
import { buildStreet } from "./street";
import { BELOW, LOFT_SWAPS, buildUpstairs } from "./upstairs";
import { CUT, TILE, finishOf, loadTiles, tileTextures, type Mason } from "./tiles";
import { BLUR, FINISH, GLASS, NOOKS, PANE, SKY, SOFT, SOLID } from "./shaders";

export type ViewKind = "top" | "behind" | "eyes";
/** Where the player looks. The mouse, a finger, a stick or the arrow keys turn it. */
export type Look = { yaw: number; pitch: number; heading: number; kind: ViewKind; plan?: { x: number; y: number; high: number; fov: number }; /** A camera on a crane, for films about the game. */ shot?: Eye | null };
export const newLook = (kind: ViewKind): Look => ({ yaw: -Math.PI / 2, pitch: -0.04, heading: -Math.PI / 2, kind });

export type DeepArt = { tiles: Awaited<ReturnType<typeof loadTiles>>; sky: HTMLImageElement; hands: HTMLImageElement };
export async function loadDeepArt(hero: HeroId): Promise<DeepArt> {
  const [tiles, sky, hands] = await Promise.all([loadTiles(), once("/art/3d/sky.webp"), once(`/art/3d/hands-${hero}.webp`)]);
  return { tiles, sky, hands };
}

const EYE = 104;
/** The evening opens on the desk, unless you are faster than that. */
export const inOpening = (g: Game) => g.phase === "play" && g.elapsed < 2.1 && !g.duel && !upstairs(g.player);
/** The sun stands in the south-west when you come home and sets behind the garden. The moon rises over the garage. */
function heaven(time: number) {
  const k = Math.min(1.25, time / 235), l = Math.max(0, (time - 225) / 320), unit = (v: number[]) => v.map((x) => x / Math.hypot(...v)) as [number, number, number];
  return { sun: unit([-0.5 - 0.5 * k, 0.72 - 0.5 * k, 0.8 - 0.82 * k]), moon: unit([0.95 - 0.7 * l, 0.62, -0.06 + 0.62 * l]) };
}
const turn = (from: number, to: number, k: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
const FOG: [number, number, number] = [0.012, 0.017, 0.034];
const NOON: [number, number, number] = [0.38, 0.52, 0.64];
const DAWN: [number, number, number] = [0.3, 0.13, 0.08];

export type Inside = { draw(g: Game, look: Look, view: View, dt: number): Camera; free(): void };

export function openHouse(canvas: HTMLCanvasElement, art: Art, deep: DeepArt, hero: HeroId): Inside | null {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" }) as GL | null;
  if (!gl) return null;
  const solid = program(gl, SOLID.vertex, SOLID.fragment), windowPane = program(gl, PANE.vertex, PANE.fragment), nooks = program(gl, NOOKS.vertex, NOOKS.fragment), soft = program(gl, SOFT.vertex, SOFT.fragment), glass = program(gl, GLASS.vertex, GLASS.fragment);
  const skin = program(gl, SKIN.vertex, SKIN.fragment), models = new Map<string, Model>();
  // The sculptures arrive one by one. Until then the drawn characters stand in for them.
  const asked = new Set<string>(), queue: string[] = [];
  let busy = 0;
  const next = () => {
    while (busy < 5 && queue.length) {
      const name = queue.shift()!;
      busy++;
      void loadModel(gl, name).then((m) => models.set(name, m)).catch(() => undefined).finally(() => {
        busy--;
        next();
      });
    }
  };
  const want = (...names: string[]) => {
    for (const n of names) if (!asked.has(n)) {
      asked.add(n);
      queue.push(n);
    }
    next();
  };
  want("car-red", `hero-${hero}`, "boss-smug", "house-1", "house-2", "house-3", "street-tree", "ping0", "ping1", "boss-worry", "desk", "sofa", "bookcase", "boss-angry", "boss-laugh", "boss-cry");
  const sky = program(gl, SKY.vertex, SKY.fragment), blur = program(gl, BLUR.vertex, BLUR.fragment), finish = program(gl, FINISH.vertex, FINISH.fragment);
  const white = document.createElement("canvas");
  white.width = white.height = 4;
  const wc = white.getContext("2d")!;
  wc.fillStyle = "#fff";
  wc.fillRect(0, 0, 4, 4);
  const tex = {
    map: smooth(gl, art.map), atlas: texture(gl, art.atlas), walk: texture(gl, art.hero), act: texture(gl, art.act), fx: smooth(gl, art.fx),
    sky: texture(gl, deep.sky, true), kit: smooth(gl, materialSheet()), white: texture(gl, white), tiles: tileTextures(gl, deep.tiles),
  };
  const house = buildHouse(gl), loft = buildUpstairs(gl), street = buildStreet(gl), hats = buildHats(gl), crowd = makeCrowd(gl), light = lightMap(), lit = liveTexture(gl), lamps = lampMap(), lampTex = fineTexture(gl, lamps.w, lamps.h), empty = gl.createVertexArray();
  const pane = new Batch(gl, true);
  pane.quad([[MIRROR.x1, MIRROR.y, MIRROR.z2], [MIRROR.x2, MIRROR.y, MIRROR.z2], [MIRROR.x2, MIRROR.y, MIRROR.z1], [MIRROR.x1, MIRROR.y, MIRROR.z1]], [0, 0, 1, 0, 1, 1, 0, 1], WHITE, [1465, 380]);
  const coarse = matchMedia("(pointer: coarse)").matches, back = target(gl, true, true), mirror = target(gl, true, true), scene = target(gl, true, true, coarse ? 0 : 4), dark = target(gl, false), glowA = target(gl, false, true), glowB = target(gl, false, true), hazeA = target(gl, false, true), hazeB = target(gl, false, true);
  want(...house.decor.map((d) => d.model), ...loft.decor.map((d) => d.model), "dog", "cat", "ping0", "ping1", "ping2", "ping3", "car-taxi", "car-pickup", "car-ice", "car-truck");
  const eye: Eye = { x: DESK.x, y: 700, z: EYE, yaw: -Math.PI / 2, pitch: 0, roll: 0, fov: 1.15 };
  const hover = { x: 0, y: 0, far: 0 };
  let floorNow = false, quality = 1, slow = 1 / 60, bob = 0, ready = false, hurt = 0, wild = 0, kick = 0, lastHp = 0, distance = 175, lean = 0;

  const TILT = 1.15;
  /** Like looking into a doll's house: from high up, a little from the front. */
  function above(g: Game, look: Look, dt: number) {
    const p = g.player, b = g.boss, high = upstairs(p), opening = inOpening(g), room = high ? UP : { x: 0, y: 0, w: DOWN_W, h: SOUTH };
    if (look.plan) {
      Object.assign(eye, { x: look.plan.x, y: look.plan.y + 1, z: look.plan.high, yaw: -Math.PI / 2, pitch: -1.5697, roll: 0, fov: look.plan.fov });
      return;
    }
    if (floorNow !== high) [floorNow, ready] = [high, false];
    const tx = opening ? b.x : g.duel ? (p.x + b.x) / 2 : p.x, ty = opening ? b.y : g.duel ? (p.y + b.y) / 2 : p.y;
    const far = g.phase === "drive" ? 1250 : opening ? 760 : g.duel ? 640 : g.trance ? 600 : g.phase === "send" ? 520 : g.grab ? 800 : bossPhase(g) === 3 ? 1060 : 960, k = ready ? 1 - Math.exp(-dt * 5) : 1;
    hover.x += (Math.max(room.x + 260, Math.min(room.x + room.w - 260, tx)) - hover.x) * k;
    hover.y += (Math.max(room.y + 150, Math.min(room.y + room.h - 110, ty)) - hover.y) * k;
    hover.far += (far - hover.far) * (ready ? 1 - Math.exp(-dt * 3.5) : 1);
    ready = true;
    hurt = Math.max(0, hurt - dt * 1.6);
    if (p.stun > 0.4) hurt = 1;
    wild += ((g.trance ? 1 : 0) - wild) * Math.min(1, dt * 5);
    const shake = calm() ? 0 : g.shake * 9, j = () => (Math.random() - 0.5) * shake;
    Object.assign(eye, { x: hover.x + j(), y: hover.y + Math.cos(TILT) * hover.far + j(), z: 40 + Math.sin(TILT) * hover.far, yaw: -Math.PI / 2, pitch: -TILT, roll: 0, fov: 0.66 });
  }

  /** Decides where the camera is. In your own eyes most of the time, but it helps when it matters. */
  function aim(g: Game, look: Look, dt: number) {
    if (look.shot) {
      Object.assign(eye, look.shot);
      ready = false;
      return;
    }
    if (look.kind === "top") return above(g, look, dt);
    if (floorNow !== upstairs(g.player)) [floorNow, ready] = [upstairs(g.player), false];
    const p = g.player, b = g.boss, behind = look.kind !== "eyes", opening = inOpening(g);
    if (g.phase === "drive") {
      // Behind your own car, a little higher than the roof.
      const c = g.car, first = !ready, k = first ? 1 : 1 - Math.exp(-dt * 3.2), l = 330 - c.v * 0.12;
      look.yaw = first ? c.a : turn(look.yaw, c.a, k);
      look.heading = c.a;
      Object.assign(eye, { x: c.x - Math.cos(look.yaw) * l, y: c.y - Math.sin(look.yaw) * l, z: 178, yaw: look.yaw, pitch: -0.2, roll: 0, fov: 1.12 + Math.abs(c.v) * 0.0004 });
      eye.z += calm() ? 0 : (Math.random() - 0.5) * g.shake * 9;
      ready = true;
      return;
    }
    const face = Math.atan2(b.y - 40 - p.y, b.x - p.x);
    let yaw = look.yaw, pitch = look.pitch, speed = 40, fov = 1.2, roll = 0;
    if (g.duel) [yaw, pitch, speed, fov] = [face, behind ? -0.1 : 0.12, 7, 1.02];
    else if (g.knock || (p.stun > 0 && g.blocked > 14)) [yaw, pitch, speed, fov] = [face, behind ? 0 : 0.12, 12, 1.4];
    else if (g.trance) {
      const at = lure(g.trance.id);
      [yaw, pitch, speed, fov] = [Math.atan2(at.by - p.y - 1, at.bx - p.x) + Math.sin(g.elapsed * 2.2) * 0.22, Math.sin(g.elapsed * 3.1) * 0.08, 6, 1.28 + Math.sin(g.elapsed * 4) * 0.08];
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
    if (opening) {
      // The first seconds belong to him: he lands on your desk.
      const s = spotOf(g.plan.task), [ox, oy] = s.open;
      Object.assign(eye, { x: ox + g.elapsed * 6, y: oy, z: 116, yaw: Math.atan2(s.y - 10 - oy, s.x - ox), pitch: g.elapsed < 1.2 ? 0.5 - g.elapsed * 0.4 : -0.02, roll: 0, fov: 1.12 });
      look.yaw = look.heading = Math.PI;
      eye.z += jolt();
      return;
    }
    const from = look.yaw;
    eye.yaw = from;
    eye.pitch = look.pitch + Math.sin(bob * 0.5) * 0.004 * step - kick * 0.02;
    eye.roll += (roll + Math.sin(bob * 0.5) * 0.006 * step - eye.roll) * Math.min(1, dt * 8);
    eye.fov += (fov - eye.fov) * Math.min(1, dt * 5);
    if (behind && g.duel) {
      // A fight is filmed from the hallway, with both of you in the picture.
      const [x, y] = spotOf(g.plan.task).film, tx = p.x * 0.42 + b.x * 0.58, ty = p.y * 0.42 + b.y * 0.58, k = Math.min(1, dt * 6), d = Math.hypot(tx - x, ty - y);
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
      const want = g.duel ? 215 : 205, cx = Math.cos(from), sy = Math.sin(from), room = blocked(p.x, p.y, p.x - cx * want, p.y - sy * want);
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
  const put = (q: { x: number; y: number; z: number; h: number; turn: number; spin: number; sx: number; sy: number; deep?: number }) => {
    const cs = Math.cos(q.spin), sn = Math.sin(q.spin), rx = Math.sin(q.turn), ry = -Math.cos(q.turn), a = q.h * q.sx, u = q.h * q.sy;
    const X = [a * cs * rx, a * cs * ry, a * sn], Z = [-u * sn * rx, -u * sn * ry, u * cs], Y = [q.h * (q.deep ?? 1) * Math.cos(q.turn), q.h * (q.deep ?? 1) * Math.sin(q.turn), 0];
    place.set([...X, 0, ...Y, 0, ...Z, 0, q.x - Z[0] / 2, q.y - Z[1] / 2, q.z + u / 2 - Z[2] / 2, 1]);
  };
  function drawActor(q: Actor) {
    const m = models.get(q.model);
    if (!m) return;
    put(q);
    skin.f("uAt", q.wide ? 0 : q.x, q.y);
    skin.f("uTone", q.tone, q.tone, q.tone);
    skin.f("uGloss", q.gloss ?? 0.22);
    skin.f("uGlow", q.glow ?? 0);
    const hue = q.hue ?? NONE;
    skin.f("uHue", hue[0], hue[1], hue[2]);
    m.draw(skin, place, { frame: q.walking ? q.walk : m.still, pose: q.pose, jelly: q.jelly });
  }
  const NONE = [0, 0, 0] as const;
  const STILL = { spin: 0, sx: 1, sy: 1, walk: 0, walking: false, pose: {}, jelly: [0, 0, 0, 0] as [number, number, number, number], tone: 1, mine: false, gloss: 0.3, wide: true };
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

  const grass = tallGrass(gl);
  /** Set while we look from above. */
  let bird: Look | null = null;
  const flips = { none: [0, 0], floor: [1, 0], mirror: [0, MIRROR.y] } as const;
  function world(cam: Camera, flip: keyof typeof flips, g: Game, you: { atlas: number; flat: number } | null, soften: boolean, fog: readonly number[]) {
    const [fx, fy] = flips[flip], late = nightfall(skyTime(g)), day = daylight(skyTime(g)), { sun, moon } = heaven(skyTime(g)), e = cam.eye, high = bird?.plan ? bird.plan.y > UP.y : upstairs(g.player), cutAt = bird ? CUT : 0;
    // From above there is no storey underneath to look down at.
    STREET[14] = bird ? -6 : BELOW[2];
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
    sky.f("uDay", day);
    sky.f("uSun", ...sun);
    sky.f("uMoon", ...moon);
    sky.f("uFlip", fx, fy);
    sky.f("uTime", g.elapsed);
    gl!.bindVertexArray(empty);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    gl!.enable(gl!.DEPTH_TEST);
    gl!.depthMask(true);
    const eyeAt = [fy ? e.x : e.x, fy ? 2 * MIRROR.y - e.y : e.y, fx ? -e.z : e.z] as const, air = [0.05 - 0.036 * late + 0.05 * day, 0.04 - 0.022 * late + 0.06 * day, 0.046 - 0.018 * late + 0.06 * day] as const, low = Math.max(0, Math.min(1, sun[2] * 3.2)), shines = high ? 0 : Math.max(0, Math.min(1, (sun[2] + 0.02) * 9)), beam = [1.5 * shines, (0.62 + 0.76 * low) * shines, (0.24 + 0.86 * low) * shines] as const, [sw, sh] = scene.size();
    solid.use();
    solid.m("uCam", cam.m);
    solid.m("uModel", SAME);
    solid.f("uSpot", 0, 0, 0);
    solid.f("uTone", 1, 1, 1);
    solid.f("uFlip", fx, fy);
    solid.f("uEye", ...eyeAt);
    solid.f("uAir", ...air);
    solid.f("uSun", ...sun);
    solid.f("uBeam", ...beam);
    solid.f("uFog", fog[0], fog[1], fog[2]);
    solid.f("uTime", g.elapsed);
    solid.f("uSize", sw, sh);
    solid.t("uLight", 1, lit.tex);
    solid.t("uLamps", 4, lampTex.tex);
    solid.t("uBack", 3, flip === "none" ? back.tex : tex.white);
    solid.f("uCut", 0.1);
    solid.f("uClear", bird ? 1 : 0);
    solid.f("uTop", 0);
    const lay = (m: Mason, floors: boolean) => {
      for (const t of TILE) {
        if (!m.batches[t].n) continue;
        const { gloss, mirror: wet, bump } = finishOf(t), shiny = /asphalt|paving|concrete/.test(t) ? wet * (1 - day * 0.85) : wet;
        solid.t("uTex", 0, tex.tiles[t]);
        solid.f("uGloss", gloss);
        solid.f("uMirror", flip === "none" && floors && !bird ? shiny : 0);
        solid.f("uBump", flip === "none" ? bump : 0.02);
        m.batches[t].draw();
      }
    };
    if (high) {
      solid.f("uTop", cutAt);
      lay(loft.shell, true);
      solid.f("uTop", 0);
      if (!bird) lay(loft.roof, false);
      // Far below the balcony: the front yard and the street.
      solid.m("uModel", STREET);
      lay(house.ground, false);
      solid.m("uModel", SAME);
    } else {
      if (flip !== "floor") lay(house.ground, true);
      solid.f("uTop", cutAt);
      lay(house.shell, false);
      solid.f("uTop", 0);
      if (!bird) lay(house.roof, false);
    }
    solid.f("uGloss", 0.3);
    solid.f("uMirror", 0);
    solid.f("uBump", 0);
    // Asleep they are furniture. Awake they are somebody.
    const swap = (id: string) => !g.lures.some((l) => l.id === id && l.awake > 0.35), set = high ? loft : house;
    solid.f("uTop", cutAt);
    solid.t("uTex", 0, tex.kit);
    set.hung.draw();
    solid.t("uTex", 0, tex.map);
    set.map.draw();
    solid.f("uTop", 0);
    const layers: (readonly [WebGLTexture, Batch, number | undefined])[] = [[tex.kit, set.built, undefined], [tex.kit, bird ? set.cap : set.lid, undefined]];
    if (!high) layers.push([tex.kit, grass(g), undefined], [tex.kit, street.hedges, undefined]);
    if (!high) for (const d of street.decor) if (!models.has(d.model)) layers.push([tex.kit, d.spare, undefined]);
    const hidden = (id: string) => (id === "mow" && (g.task?.id === "mow" || g.choresDone.includes("mow"))) || (id === "vacuum" && g.task?.id === "vacuum");
    for (const id of high ? LOFT_SWAPS : SWAPS) if (swap(id) && !hidden(id)) layers.push([tex.kit, (set.swaps as Record<string, Batch>)[id], undefined]);
    for (const d of set.decor) if (!models.has(d.model)) layers.push([tex.kit, d.spare, undefined]);
    layers.push([tex.white, crowd.flat, you?.flat], [tex.atlas, crowd.atlas, you?.atlas]);
    for (const [t, b, n] of layers) {
      solid.t("uTex", 0, t);
      solid.f("uCut", b === crowd.atlas ? 0.5 : 0.1);
      b.draw(n);
    }
    windowPane.use();
    windowPane.m("uCam", cam.m);
    windowPane.m("uModel", SAME);
    windowPane.f("uFlip", fx, fy);
    windowPane.f("uEye", ...eyeAt);
    windowPane.f("uLate", late);
    windowPane.f("uDay", day);
    windowPane.f("uTop", cutAt);
    windowPane.t("uTex", 0, tex.sky);
    set.panes.draw();
    solid.use();
    if (crowd.hat && hats[g.plan.task]) {
      const q = crowd.hat;
      put(q);
      solid.t("uTex", 0, tex.kit);
      solid.m("uModel", place);
      solid.f("uSpot", q.x, q.y, 1);
      hats[g.plan.task].draw();
    }
    solid.f("uGloss", 0.12);
    solid.f("uCut", 0.4);
    for (const q of crowd.things) if (!(you && q.mine)) drawThing(q);
    if (models.size) {
      skin.use();
      skin.m("uCam", cam.m);
      skin.f("uFlip", fx, fy);
      skin.f("uEye", ...eyeAt);
      skin.f("uAir", ...air);
      skin.f("uSun", ...sun);
      skin.f("uBeam", ...beam);
      skin.f("uClear", bird ? 1 : 0);
      skin.f("uFog", fog[0], fog[1], fog[2]);
      skin.t("uLight", 1, lit.tex);
      skin.t("uLamps", 4, lampTex.tex);
      for (const d of set.decor) if (bird || Math.hypot(d.x - e.x, d.y - e.y) < 2400) drawActor({ ...STILL, ...d });
      if (!high && flip === "none") for (const d of street.decor) if (bird ? Math.hypot(d.x - e.x, d.y - e.y) < 1900 : (d.x - e.x) * cam.f[0] + (d.y - e.y) * cam.f[1] > -400) drawActor({ ...STILL, ...d });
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
      bird = look.kind === "top" ? look : null;
      aim(g, look, dt);
      want(...g.lures.map((l) => l.id));
      const cam = camera(eye, W / H), late = nightfall(skyTime(g)), day = daylight(skyTime(g)), fog = FOG.map((v, i) => (DAWN[i] + (v - DAWN[i]) * late) * (1 - day) + NOON[i] * day), eyes = look.kind === "eyes" && !inOpening(g) && g.phase !== "send";
      const who: Looker = { right: cam.r0, x: eye.x, y: eye.y, z: eye.z, pitch: eye.pitch, top: !!bird, yaw: eye.yaw, heading: eyes ? eye.yaw : look.heading };
      const near = !eyes && !bird && Math.hypot(eye.x - g.player.x, eye.y - g.player.y) < 62, you = gather(crowd, g, who, { w: art.hero.width, h: art.hero.height }, view.touch, eyes, (n) => models.has(n));
      light.paint(g, eye.yaw);
      if (lamps.mix(g)) lampTex.send(lamps.all);
      lit.paint(light.canvas);
      const k = view.touch ? 0.4 : 0.75;
      gl.enable(gl.DEPTH_TEST);
      if (!bird) {
        back.begin(W * k, H * k);
        world(cam, "floor", g, eyes || near ? you : null, true, fog);
      }
      const vain = !bird && seesMirror(eye.x, eye.y, eye.yaw);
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
      scene.end();
      gl.disable(gl.DEPTH_TEST);
      if (!view.touch && scene.zed) {
        dark.begin(W / 2, H / 2);
        nooks.use();
        nooks.t("uZ", 0, scene.zed);
        nooks.f("uLens", cam.sx, cam.sy);
        nooks.f("uSize", W, H);
        full();
      }
      // Bright things spill over their edges: a small halo and a wide haze.
      blur.use();
      const smear = (a: Target, b: Target, from: WebGLTexture, size: number, cut: number) => {
        const w = W / size, h = H / size;
        a.begin(w, h);
        blur.t("uTex", 0, from);
        blur.f("uCut", cut);
        blur.f("uStep", 1.5 / w, 0);
        full();
        b.begin(w, h);
        blur.t("uTex", 0, a.tex);
        blur.f("uCut", 0);
        blur.f("uStep", 0, 1.5 / h);
        full();
      };
      smear(glowA, glowB, scene.tex, 4, 1.05);
      smear(hazeA, hazeB, glowB.tex, 14, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      finish.use();
      finish.t("uTex", 0, scene.tex);
      finish.t("uGlow", 1, glowB.tex);
      finish.t("uHaze", 3, hazeB.tex);
      finish.t("uNooks", 2, view.touch ? tex.white : dark.tex);
      finish.f("uDark", view.touch ? 0 : 0.9);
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
