/** Everything the graphics card has to know. */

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

const LIGHT = `
uniform sampler2D uLight; uniform vec3 uFog; uniform vec3 uEye;
vec3 lightAt(vec2 xy) { vec3 l = texture(uLight, xy / vec2(2720.0, 2900.0)).rgb; return l * (0.8 + 0.42 * l); }
vec3 fog(vec3 c, float d) { return mix(c, uFog, clamp((d - 500.0) / 2600.0, 0.0, 0.82)); }`;

export const SOLID = {
  vertex: PLACE,
  fragment: `
uniform sampler2D uTex; uniform vec2 uFlip; uniform float uCut; uniform vec3 uTone;
in vec2 vUv; in vec4 vTint; in vec2 vLit; in vec3 vWorld; out vec4 o; ${LIGHT}
void main() {
  if ((uFlip.y > 0.5 && vWorld.y < uFlip.y + 2.0) || (uFlip.x > 0.5 && vWorld.z < -0.5)) discard;
  vec4 t = texture(uTex, vUv);
  if (t.a < uCut) discard;
  vec3 c = (t.rgb / max(t.a, 0.01)) * vTint.rgb * uTone * lightAt(vLit);
  // Corners near the floor are a little darker, which is what makes a room feel like a room.
  c *= 0.72 + 0.28 * smoothstep(0.0, 34.0, abs(vWorld.z));
  o = vec4(fog(c, distance(uEye, vWorld)), 1.0);
}` };

export const FLOOR = {
  vertex: PLACE,
  fragment: `
uniform sampler2D uTex; uniform sampler2D uShine; uniform sampler2D uBack; uniform vec2 uSize; uniform float uTime; uniform vec4 uRect;
in vec2 vUv; in vec4 vTint; in vec2 vLit; in vec3 vWorld; out vec4 o; ${LIGHT}
void main() {
  vec2 w = vWorld.xy - uRect.xy, at = w / uRect.zw;
  // Outside the picture the street goes on, there is another sidewalk across it, and then lawns.
  if (uRect.w > 1400.0) {
    float y = w.y > 1530.0 ? 3060.0 - w.y : w.y;
    bool lawn = w.y < 0.0 || (y < 1345.0 && (w.y > 1530.0 || w.x < 0.0 || w.x > 2720.0));
    at = lawn ? (vec2(110.0, 600.0) + abs(fract(w / 1130.0) * 2.0 - 1.0) * vec2(560.0, 400.0)) / vec2(2720.0, 1530.0) : vec2(clamp(w.x, 4.0, 2716.0), y) / vec2(2720.0, 1530.0);
  }
  vec3 t = texture(uTex, at).rgb;
  float d = distance(uEye, vWorld), shine = texture(uShine, at).r;
  vec3 c = t * lightAt(vWorld.xy);
  if (shine > 0.02 && w.x > 0.0 && w.x < uRect.z && w.y > 0.0 && w.y < uRect.w) {
    vec3 look = normalize(vWorld - uEye);
    float graze = pow(1.0 - abs(look.z), 2.2);
    vec2 s = gl_FragCoord.xy / uSize;
    // The grain of the wood and the ripple of a puddle bend the picture.
    float grain = dot(t, vec3(0.33)) - 0.45, wet = smoothstep(0.7, 0.9, shine);
    s += vec2(sin(vWorld.x * 0.11 + uTime * 1.7) * 0.0016, sin(vWorld.y * 0.17 + uTime * 2.1) * 0.0024) * wet + vec2(grain * 0.006, grain * 0.012) * (1.0 - wet);
    float blur = (1.0 - shine) * 0.011;
    vec3 r = texture(uBack, s).rgb * 0.36 + texture(uBack, s + vec2(0.0, blur)).rgb * 0.22 + texture(uBack, s - vec2(0.0, blur)).rgb * 0.22
      + texture(uBack, s + vec2(blur * 0.7, 0.0)).rgb * 0.1 + texture(uBack, s - vec2(blur * 0.7, 0.0)).rgb * 0.1;
    c = mix(c, r * mix(vec3(1.0), t * 1.7, 0.45 * (1.0 - wet)), clamp(shine * (0.24 + 0.95 * graze), 0.0, 0.86));
  }
  o = vec4(fog(c, d), 1.0);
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
  o = vec4(t.rgb * vTint.rgb * vTint.a, a * (1.0 - uAdd));
}` };

export const GLASS = {
  vertex: PLACE,
  fragment: `
uniform sampler2D uBack; uniform vec2 uSize; uniform float uTime;
in vec2 vUv; in vec4 vTint; in vec2 vLit; in vec3 vWorld; out vec4 o;
void main() {
  vec2 s = gl_FragCoord.xy / uSize;
  vec3 c = texture(uBack, s).rgb * vec3(0.94, 0.97, 0.92) + 0.035;
  float streak = smoothstep(0.08, 0.0, abs(fract(vUv.x * 0.9 + vUv.y * 0.55 + uTime * 0.02) - 0.5)) * 0.1;
  float edge = smoothstep(0.0, 0.05, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)));
  o = vec4((c + streak) * (0.6 + 0.4 * edge), 1.0);
}` };

const FULL = `out vec2 vUv; void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, uDepth, 1.0); }`;

export const SKY = {
  vertex: `const float uDepth = 0.9999; ${FULL}`,
  fragment: `
uniform sampler2D uTex; uniform vec3 uF; uniform vec3 uR; uniform vec3 uU; uniform vec2 uLens; uniform float uLate; uniform vec2 uFlip; uniform float uTime;
in vec2 vUv; out vec4 o;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  vec3 d = normalize(uF + uR * p.x / uLens.x + uU * p.y / uLens.y);
  if (uFlip.x > 0.5) d.z = -d.z;
  if (uFlip.y > 0.5) d.y = -d.y;
  float up = asin(clamp(d.z, -1.0, 1.0));
  vec2 at = vec2(atan(d.y, d.x) / 3.14159265, clamp(0.87 - up / 1.42, 0.02, 0.985));
  vec3 c = texture(uTex, at).rgb;
  // Stars breathe a little.
  c += c * step(0.55, dot(c, vec3(0.333))) * sin(uTime * 3.0 + at.x * 400.0) * 0.12;
  vec3 dusk = mix(vec3(1.0, 0.8, 0.58), vec3(0.66, 0.46, 0.5), smoothstep(0.0, 0.9, up));
  o = vec4(mix(dusk * (0.42 + c * 0.9), c, smoothstep(0.05, 0.7, uLate)), 1.0);
}` };

/** Keeps only what is bright, or smears it. */
export const BLUR = {
  vertex: `const float uDepth = 0.0; ${FULL}`,
  fragment: `
uniform sampler2D uTex; uniform vec2 uStep; uniform float uCut; in vec2 vUv; out vec4 o;
void main() {
  vec3 c = vec3(0.0);
  float w[5] = float[5](0.227, 0.194, 0.121, 0.054, 0.016);
  for (int i = -4; i <= 4; i++) c += max(texture(uTex, vUv + uStep * float(i)).rgb - uCut, 0.0) * w[abs(i)];
  o = vec4(c / max(1.0 - uCut, 0.2), 1.0);
}` };

export const FINISH = {
  vertex: `const float uDepth = 0.0; ${FULL}`,
  fragment: `
uniform sampler2D uTex; uniform sampler2D uGlow; uniform float uTime; uniform float uWild; uniform float uHurt; uniform vec2 uSize; in vec2 vUv; out vec4 o;
void main() {
  vec2 p = vUv - 0.5, s = vUv;
  float r = length(p);
  // Fake happiness bends the world.
  float a = sin(r * 14.0 - uTime * 6.0) * 0.05 * uWild;
  s = 0.5 + mat2(cos(a), -sin(a), sin(a), cos(a)) * p * (1.0 + sin(uTime * 4.0) * 0.03 * uWild);
  vec2 split = p * (0.004 * uWild + 0.012 * uHurt);
  vec3 c = vec3(texture(uTex, s + split).r, texture(uTex, s).g, texture(uTex, s - split).b);
  c += texture(uGlow, s).rgb * 0.6;
  c = mix(c, c * vec3(1.25, 0.95, 0.75) + vec3(0.08, 0.02, 0.0), uWild * 0.6);
  c *= 1.0 - smoothstep(0.42, 0.86, r) * 0.6;
  c = pow(c, vec3(0.94));
  float grain = fract(sin(dot(vUv * uSize + uTime, vec2(12.9898, 78.233))) * 43758.5453);
  o = vec4(c + (grain - 0.5) * 0.018, 1.0);
}` };
