/** Everything the graphics card has to know. Colours are added up as real light and only become a picture at the very end. */

/** `uFlip` mirrors the world: z for the floor, y for the bathroom mirror. */
const PLACE = `
layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUv; layout(location=2) in vec4 aTint; layout(location=3) in vec2 aLit;
uniform mat4 uCam; uniform mat4 uModel; uniform vec2 uFlip; uniform vec3 uSpot;
out vec2 vUv; out vec4 vTint; out vec2 vLit; out vec3 vWorld;
void main() {
  vec3 p = (uModel * vec4(aPos, 1.0)).xyz;
  vWorld = p;
  if (uFlip.x > 0.5) p.z = -p.z;
  if (uFlip.y > 0.5) p.y = 2.0 * uFlip.y - p.y;
  vUv = aUv; vTint = aTint; vLit = uSpot.z > 0.5 ? uSpot.xy : aLit;
  gl_Position = uCam * vec4(p, 1.0);
}`;

/**
 * One small picture of the property holds all the light. How it changes from one step to the next tells where the light comes from,
 * so every surface can turn towards it, shine, and have a dark side.
 */
export const LIT = `
uniform sampler2D uLight; uniform sampler2D uLamps; uniform vec3 uFog; uniform vec3 uEye; uniform vec3 uAir; uniform float uClear; uniform vec3 uSun; uniform vec3 uBeam;
/** Does the way to the sun lead through this box? */
bool hit(vec3 p, vec3 a, vec3 b) { vec3 i = 1.0 / uSun, s = (a - p) * i, e = (b - p) * i, lo = min(s, e), hi = max(s, e); return min(min(hi.x, hi.y), hi.z) > max(max(max(lo.x, lo.y), lo.z), 0.0); }
float ball(vec3 p, vec3 c, float r) { vec3 m = c - p; float along = dot(m, uSun); return along < 0.0 ? 1.0 : smoothstep(r * 0.72, r * 1.08, length(m - uSun * along)); }
/** Sunlight, with the shadows of the house, the garage, the fence of the porch and the oak. Nothing of it indoors. */
float sunny(vec3 w, vec3 n) {
  float d = dot(n, uSun);
  if (uBeam.r < 0.01 || d <= 0.0) return 0.0;
  vec3 p = w + n * 3.0;
  if (hit(p, vec3(856.0, 300.0, -5.0), vec3(2062.0, 1085.0, 424.0)) || hit(p, vec3(900.0, 560.0, 420.0), vec3(2020.0, 830.0, 590.0)) || hit(p, vec3(2061.0, 370.0, -5.0), vec3(2632.0, 1042.0, 190.0)) || hit(p, vec3(1282.0, 1062.0, 172.0), vec3(1650.0, 1208.0, 190.0))) return 0.0;
  return d * ball(p, vec3(246.0, 480.0, 240.0), 150.0);
}
/** Four soft looks instead of one, so the steps of the little picture do not show. */
vec3 raw(vec2 xy) {
  vec2 size = vec2(340.0, 433.0), p = xy / 8.0 - 0.5, i = floor(p), f = p - i, w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = 2.0 / 3.0 - 0.5 * f * f * (2.0 - f), w2 = 2.0 / 3.0 - 0.5 * (1.0 - f) * (1.0 - f) * (1.0 + f), w3 = f * f * f / 6.0;
  vec2 g0 = w0 + w1, g1 = w2 + w3, h0 = (i - 0.5 + w1 / g0) / size, h1 = (i + 1.5 + w3 / g1) / size;
  return (texture(uLamps, vec2(h0.x, h0.y)).rgb * g0.x + texture(uLamps, vec2(h1.x, h0.y)).rgb * g1.x) * g0.y + (texture(uLamps, vec2(h0.x, h1.y)).rgb * g0.x + texture(uLamps, vec2(h1.x, h1.y)).rgb * g1.x) * g1.y + texture(uLight, xy / 8.0 / size).rgb;
}
float lum(vec2 xy) { return dot(raw(xy), vec3(0.36, 0.44, 0.2)); }
vec3 shine(vec3 c, vec3 n, vec3 w, vec2 at, float gloss) {
  vec3 l = raw(at);
  vec3 light = l * l * 2.35;
  vec2 g = vec2(lum(at + vec2(62.0, 0.0)) - lum(at - vec2(62.0, 0.0)), lum(at + vec2(0.0, 62.0)) - lum(at - vec2(0.0, 62.0)));
  vec3 to = normalize(vec3(g * 3.8, 0.8)), v = normalize(uEye - w);
  float d = max(dot(n, to), 0.0);
  vec3 col = c * (light * (0.26 + 0.98 * d) + uAir * (0.55 + 0.45 * n.z));
  float s = pow(max(dot(n, normalize(to + v)), 0.0), mix(10.0, 46.0, gloss)) * (uClear > 0.5 ? 0.12 : 0.5), f = pow(1.0 - max(dot(n, v), 0.0), 4.0);
  col += c * uBeam * sunny(w, n);
  return col + min(light, 1.4) * (s * gloss * 0.6 + f * gloss * 0.16);
}
vec3 fog(vec3 c, float d) { return uClear > 0.5 ? c : mix(c, uFog, clamp((d - 620.0) / 3400.0, 0.0, 0.86) * (uBeam.r > 0.01 ? 0.72 : 1.0)); }`;

export const SOLID = {
  vertex: PLACE,
  fragment: `
uniform sampler2D uTex; uniform sampler2D uBack; uniform vec2 uFlip; uniform vec2 uSize; uniform float uCut; uniform vec3 uTone; uniform float uGloss; uniform float uMirror; uniform float uBump; uniform float uTime; uniform float uTop;
in vec2 vUv; in vec4 vTint; in vec2 vLit; in vec3 vWorld; out vec4 o; uniform vec3 uSpot; ${LIT}
void main() {
  if ((uFlip.y > 0.5 && vWorld.y < uFlip.y + 2.0) || (uFlip.x > 0.5 && vWorld.z < -0.5)) discard;
  if (uTop > 0.0 && vWorld.z > uTop) discard;
  vec4 t = texture(uTex, vUv);
  if (t.a < uCut) discard;
  vec3 c = pow(t.rgb / max(t.a, 0.01), vec3(2.2)), px = dFdx(vWorld), py = dFdy(vWorld), n = normalize(cross(px, py)), v = uEye - vWorld;
  if (dot(n, v) < 0.0) n = -n;
  vec3 flat_ = n;
  // Joints and grain catch the light.
  float h = dot(texture(uTex, vUv, 1.6).rgb, vec3(0.333)), far = length(v);
  if (uBump > 0.0 && far < 900.0) {
    vec3 r1 = cross(py, n), r2 = cross(n, px); float det = dot(px, r1);
    vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
    n = normalize(mix(flat_, normalize(abs(det) * n - uBump * (1.0 - far / 900.0) * grad), 0.62));
  }
  vec3 tint = vTint.rgb; float glow = max(max(tint.r, tint.g) - 1.28, 0.0) * step(uMirror, 0.0) * step(uBump, 0.01);
  tint = mix(vec3(1.0), tint, uBump > 0.0 ? 1.0 : 0.72);
  c *= max(tint, 0.0) * uTone;
  vec2 at = uSpot.z > 0.5 ? uSpot.xy : vWorld.xy + flat_.xy * 24.0;
  vec3 col = shine(c, n, vWorld, at, uGloss);
  // Corners near the floor are darker, which is what makes a room feel like a room.
  col *= mix(1.0, 0.62 + 0.38 * smoothstep(0.0, 40.0, abs(vWorld.z)), 1.0 - flat_.z);
  if (uMirror > 0.0 && flat_.z > 0.9) {
    float nv = max(dot(n, normalize(v)), 0.0), fres = 0.05 + 0.95 * pow(1.0 - max(dot(flat_, normalize(v)), 0.0), 3.4);
    vec2 s = gl_FragCoord.xy / uSize + n.xy * vec2(0.02, 0.03) + vec2(sin(vWorld.x * 0.05 + uTime) * 0.0006, 0.0);
    float b = 0.0016 + (1.0 - uGloss) * 0.006;
    vec3 r = texture(uBack, s).rgb * 0.34 + texture(uBack, s + vec2(0.0, b)).rgb * 0.2 + texture(uBack, s - vec2(0.0, b)).rgb * 0.2 + texture(uBack, s + vec2(b * 0.6, b * 2.4)).rgb * 0.13 + texture(uBack, s - vec2(b * 0.6, -b * 2.4)).rgb * 0.13;
    col = mix(col, r, clamp(fres * uMirror, 0.0, 0.88) * (0.7 + 0.3 * nv));
  }
  col += c * glow * 3.2;
  o = vec4(fog(col, far), 1.0);
}` };

/** A window: whatever the sky does out there. */
export const PANE = {
  vertex: PLACE,
  fragment: `
uniform sampler2D uTex; uniform float uLate; uniform float uDay; uniform vec2 uFlip; uniform vec3 uEye; uniform float uTop;
in vec2 vUv; in vec4 vTint; in vec2 vLit; in vec3 vWorld; out vec4 o;
void main() {
  if (uTop > 0.0 && vWorld.z > uTop) discard;
  if (uFlip.y > 0.5 && vWorld.y < uFlip.y + 2.0) discard;
  vec3 d = normalize(vWorld - uEye);
  float up = asin(clamp(d.z, -1.0, 1.0));
  vec3 c = pow(texture(uTex, vec2(atan(d.y, d.x) / 3.14159265, clamp(0.8 - up / 1.42, 0.02, 0.985))).rgb, vec3(2.0));
  vec3 dusk = mix(vec3(1.0, 0.52, 0.26), vec3(0.5, 0.3, 0.42), smoothstep(-0.1, 0.7, up));
  c = mix(dusk * (0.5 + c * 1.6), c * vec3(0.8, 0.95, 1.35) + vec3(0.01, 0.016, 0.034), smoothstep(0.05, 0.75, uLate));
  c = mix(c, mix(vec3(0.7, 0.84, 0.95), vec3(0.3, 0.52, 0.85), smoothstep(-0.1, 0.6, up)), uDay * 0.92);
  float streak = smoothstep(0.12, 0.0, abs(fract(vUv.x * 0.7 + vUv.y * 0.6) - 0.5)) * 0.05;
  o = vec4(c * 1.3 + streak, 1.0);
}` };

/** Glows, shadows, rings and smoke. Not lit: they are the light. */
export const SOFT = {
  vertex: PLACE,
  fragment: `
uniform sampler2D uTex; uniform vec2 uFlip; uniform float uAdd;
in vec2 vUv; in vec4 vTint; in vec2 vLit; in vec3 vWorld; out vec4 o;
void main() {
  if (uFlip.y > 0.5 && vWorld.y < uFlip.y + 2.0) discard;
  vec4 t = texture(uTex, vUv);
  float a = t.a * vTint.a;
  vec3 tint = uAdd > 0.5 ? vTint.rgb * vTint.rgb * 0.9 : vTint.rgb * vTint.rgb;
  o = vec4(t.rgb * tint * vTint.a, a * (1.0 - uAdd));
}` };

export const GLASS = {
  vertex: PLACE,
  fragment: `
uniform sampler2D uBack; uniform vec2 uSize; uniform float uTime;
in vec2 vUv; in vec4 vTint; in vec2 vLit; in vec3 vWorld; out vec4 o;
void main() {
  vec2 s = gl_FragCoord.xy / uSize;
  vec3 c = texture(uBack, s).rgb * vec3(0.9, 0.97, 0.95) + 0.008;
  float streak = smoothstep(0.08, 0.0, abs(fract(vUv.x * 0.9 + vUv.y * 0.55 + uTime * 0.02) - 0.5)) * 0.05;
  float edge = smoothstep(0.0, 0.05, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)));
  o = vec4((c + streak) * (0.5 + 0.5 * edge), 1.0);
}` };

const FULL = `out vec2 vUv; void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, uDepth, 1.0); }`;

export const SKY = {
  vertex: `const float uDepth = 0.9999; ${FULL}`,
  fragment: `
uniform sampler2D uTex; uniform vec3 uF; uniform vec3 uR; uniform vec3 uU; uniform vec2 uLens; uniform float uLate; uniform float uDay; uniform vec3 uSun; uniform vec3 uMoon; uniform vec2 uFlip; uniform float uTime;
in vec2 vUv; out vec4 o;
float rnd(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float soft(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(rnd(i), rnd(i + vec2(1, 0)), f.x), mix(rnd(i + vec2(0, 1)), rnd(i + vec2(1, 1)), f.x), f.y); }
float cloud(vec2 p) { return soft(p) * 0.5 + soft(p * 2.1 + 7.0) * 0.27 + soft(p * 4.3 + 3.0) * 0.15 + soft(p * 8.7) * 0.08; }
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  vec3 d = normalize(uF + uR * p.x / uLens.x + uU * p.y / uLens.y);
  if (uFlip.x > 0.5) d.z = -d.z;
  if (uFlip.y > 0.5) d.y = -d.y;
  float up = asin(clamp(d.z, -1.0, 1.0));
  // Stars, each with its own patience.
  vec3 q = d * 130.0, id = floor(q); float luck = fract(sin(dot(id, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  vec3 c = vec3(0.8, 0.88, 1.0) * smoothstep(0.42, 0.0, length(fract(q) - 0.5)) * smoothstep(0.992, 1.0, luck) * (0.75 + 0.25 * sin(uTime * 2.0 + luck * 9000.0)) * 2.4;
  vec3 dusk = mix(vec3(1.0, 0.46, 0.2), vec3(0.26, 0.16, 0.3), smoothstep(0.0, 0.8, up));
  vec3 night = c + mix(vec3(0.034, 0.046, 0.09), vec3(0.006, 0.011, 0.034), smoothstep(0.0, 0.7, up));
  vec3 col = mix(dusk * (0.55 + c * 0.6), night, smoothstep(0.05, 0.75, uLate));
  // Day: blue, with clouds that drift.
  float puff = d.z > 0.0 ? smoothstep(0.5, 0.74, cloud(d.xy / (d.z + 0.16) * 1.3 + uTime * 0.006)) * smoothstep(0.0, 0.16, d.z) : 0.0;
  vec3 blue = mix(vec3(0.62, 0.78, 0.92), vec3(0.1, 0.3, 0.72), smoothstep(0.0, 0.75, up));
  blue = mix(blue, vec3(1.05, 1.02, 0.98), puff * 0.85);
  col = mix(col, blue, uDay) + mix(vec3(0.5, 0.16, 0.05), vec3(0.0), uDay) * puff * (1.0 - uLate) * 0.5;
  // Far away woods and hills, so the world does not end behind the last house.
  float a = atan(d.y, d.x), wood = 0.035 + 0.02 * soft(vec2(a * 9.0, 1.0)) + 0.014 * soft(vec2(a * 60.0, 4.0)), hill = 0.07 + 0.05 * soft(vec2(a * 3.0, 9.0));
  vec3 far = mix(mix(vec3(0.16, 0.08, 0.09), vec3(0.012, 0.018, 0.034), uLate), vec3(0.3, 0.45, 0.5), uDay), near = mix(mix(vec3(0.07, 0.04, 0.04), vec3(0.006, 0.011, 0.02), uLate), vec3(0.09, 0.19, 0.1), uDay);
  col = mix(col, far, smoothstep(0.004, -0.004, up - hill));
  col = mix(col, near, smoothstep(0.003, -0.003, up - wood));
  // The sun goes down, the moon comes up.
  float clear = step(max(hill, wood), up), s = max(dot(d, uSun), 0.0), m = max(dot(d, uMoon), 0.0);
  vec3 warm = mix(vec3(1.0, 0.42, 0.14), vec3(1.0, 0.94, 0.8), smoothstep(0.02, 0.4, uSun.z));
  col += warm * (smoothstep(0.99925, 0.9995, s) * 9.0 * clear + pow(s, 300.0) * 0.8 + pow(s, 12.0) * 0.22) * smoothstep(-0.12, 0.02, uSun.z);
  float crater = 0.72 + 0.28 * soft(d.xz * 95.0);
  col += (vec3(0.95, 0.96, 1.0) * smoothstep(0.99935, 0.99955, m) * crater * 2.6 * clear + vec3(0.35, 0.45, 0.7) * (pow(m, 500.0) * 0.5 + pow(m, 30.0) * 0.07)) * smoothstep(0.1, 0.5, uLate);
  o = vec4(col, 1.0);
}` };

/** Corners, gaps and the space under a sofa are darker. Reads only how far away everything is. */
export const NOOKS = {
  vertex: `const float uDepth = 0.0; ${FULL}`,
  fragment: `
uniform sampler2D uZ; uniform vec2 uLens; uniform vec2 uSize; in vec2 vUv; out vec4 o;
float far(vec2 s) { float z = texture(uZ, s).r * 2.0 - 1.0; return 62400.0 / (5206.0 - z * 5194.0); }
vec3 at(vec2 s) { float z = far(s); return vec3((s * 2.0 - 1.0) / uLens * z, z); }
void main() {
  vec3 p = at(vUv);
  if (p.z > 2600.0) { o = vec4(1.0); return; }
  vec3 dx = dFdx(p), dy = dFdy(p), n = normalize(cross(dx, dy));
  if (n.z > 0.0) n = -n;
  float R = 44.0, turn = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831, dark = 0.0;
  for (int i = 0; i < 14; i++) {
    float k = (float(i) + 0.5) / 14.0, a = turn + float(i) * 2.399;
    vec2 s = vUv + vec2(cos(a), sin(a)) * k * R / p.z * uLens * 0.5;
    vec3 q = at(s) - p; float d = length(q) + 0.01;
    // A flat wall seen from the side must not shade itself.
    dark += max((dot(n, q) - 1.2 - p.z * 0.006) / d - 0.16, 0.0) * (1.0 - smoothstep(R * 0.7, R * 1.7, d));
  }
  o = vec4(vec3(clamp(1.0 - dark / 14.0 * 3.1, 0.0, 1.0)), 1.0);
}` };

/** Keeps only what is bright, or smears it. */
export const BLUR = {
  vertex: `const float uDepth = 0.0; ${FULL}`,
  fragment: `
uniform sampler2D uTex; uniform vec2 uStep; uniform float uCut; in vec2 vUv; out vec4 o;
void main() {
  vec3 c = vec3(0.0);
  float w[5] = float[5](0.227, 0.194, 0.121, 0.054, 0.016);
  for (int i = -4; i <= 4; i++) { vec3 s = min(texture(uTex, vUv + uStep * float(i)).rgb, vec3(9.0)); c += (uCut > 0.0 ? s * smoothstep(uCut, uCut * 2.0, max(s.r, max(s.g, s.b))) : s) * w[abs(i)]; }
  o = vec4(c, 1.0);
}` };

/** From light to picture: exposure, film colours, dark corners, grain. */
export const FINISH = {
  vertex: `const float uDepth = 0.0; ${FULL}`,
  fragment: `
uniform sampler2D uTex; uniform sampler2D uGlow; uniform sampler2D uHaze; uniform sampler2D uNooks; uniform float uDark; uniform float uTime; uniform float uWild; uniform float uHurt; uniform vec2 uSize; in vec2 vUv; out vec4 o;
vec3 film(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main() {
  vec2 p = vUv - 0.5, s = vUv;
  float r = length(p);
  // Fake happiness bends the world.
  float a = sin(r * 14.0 - uTime * 6.0) * 0.05 * uWild;
  s = 0.5 + mat2(cos(a), -sin(a), sin(a), cos(a)) * p * (1.0 + sin(uTime * 4.0) * 0.03 * uWild);
  vec2 split = p * (0.0012 * smoothstep(0.25, 0.7, r) + 0.004 * uWild + 0.012 * uHurt);
  vec3 c = vec3(texture(uTex, s + split).r, texture(uTex, s).g, texture(uTex, s - split).b);
  if (uDark > 0.0) {
    vec2 q = 1.6 / uSize; float n = 0.0;
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) n += texture(uNooks, s + vec2(float(i), float(j)) * q * 1.3).r;
    c *= mix(1.0, n / 9.0, uDark);
  }
  c += texture(uGlow, s).rgb * 0.2 + texture(uHaze, s).rgb * 0.2;
  c = film(c * 1.12);
  // Cool shadows, warm lights.
  float l = dot(c, vec3(0.3, 0.55, 0.15));
  c = mix(c, c * vec3(0.84, 1.02, 1.12) + vec3(0.0, 0.006, 0.012), (1.0 - smoothstep(0.0, 0.4, l)) * 0.7);
  c = mix(vec3(l), c, 1.05);
  c = mix(c, c * vec3(1.25, 0.9, 0.7) + vec3(0.06, 0.01, 0.0), uWild * 0.6);
  c *= 1.0 - smoothstep(0.36, 0.86, r) * 0.62;
  c = pow(max(c, 0.0), vec3(1.0 / 2.2));
  float grain = fract(sin(dot(vUv * uSize + fract(uTime) * 91.0, vec2(12.9898, 78.233))) * 43758.5453);
  o = vec4(c + (grain - 0.5) * 0.02, 1.0);
}` };
