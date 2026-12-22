/** The smallest WebGL 2 toolbox that can draw a house: textures, batches of quads, a camera and off-screen pictures. */

export type GL = WebGL2RenderingContext;
export type V3 = [number, number, number];
export type RGBA = readonly [number, number, number, number];

export function program(gl: GL, vertex: string, fragment: string) {
  const make = (type: number, text: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, `#version 300 es\nprecision highp float;\n${text}`);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    return s;
  };
  const p = gl.createProgram()!;
  gl.attachShader(p, make(gl.VERTEX_SHADER, vertex));
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, fragment));
  ["aPos", "aUv", "aTint", "aLit"].forEach((name, i) => gl.bindAttribLocation(p, i, name));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link");
  const at = new Map<string, WebGLUniformLocation | null>();
  const loc = (n: string) => {
    if (!at.has(n)) at.set(n, gl.getUniformLocation(p, n));
    return at.get(n)!;
  };
  return {
    use: () => gl.useProgram(p),
    f: (n: string, ...v: number[]) => {
      if (v.length === 1) gl.uniform1f(loc(n), v[0]);
      else if (v.length === 2) gl.uniform2f(loc(n), v[0], v[1]);
      else if (v.length === 3) gl.uniform3f(loc(n), v[0], v[1], v[2]);
      else gl.uniform4f(loc(n), v[0], v[1], v[2], v[3]);
    },
    m: (n: string, m: Float32Array) => gl.uniformMatrix4fv(loc(n), false, m),
    bones: (m: Float32Array) => gl.uniformMatrix4fv(loc("uBones[0]"), false, m),
    t: (n: string, unit: number, tex: WebGLTexture) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(loc(n), unit);
    },
  };
}
export type Program = ReturnType<typeof program>;

/** Crisp pixels up close, smooth ones far away. */
export function texture(gl: GL, src: TexImageSource, repeat = false): WebGLTexture {
  const t = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
  if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  return t;
}

/** A pattern that goes on forever, smooth from near and far. */
export function tiled(gl: GL, src: TexImageSource): WebGLTexture {
  const t = texture(gl, src);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  return t;
}
export function smooth(gl: GL, src: TexImageSource): WebGLTexture {
  const t = texture(gl, src);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return t;
}

/** A small picture that is painted again every frame, such as the map of light. */
export function liveTexture(gl: GL) {
  const t = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, t);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return {
    tex: t,
    paint: (src: TexImageSource) => {
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    },
  };
}

/** Numbers instead of a picture, for light that must not show its steps. */
export function fineTexture(gl: GL, w: number, h: number) {
  const t = liveTexture(gl).tex;
  return {
    tex: t,
    send: (data: Float32Array) => {
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, data);
    },
  };
}

/**
 * A picture we draw into: the reflection in the floor, the mirror, the scene before it glows.
 * "deep" keeps brightness far above white, `samples` smooths the edges, and the distance of everything can be read afterwards.
 */
export function target(gl: GL, depth: boolean, deep = false, samples = 0) {
  const float = deep && !!gl.getExtension("EXT_color_buffer_float"), kind = float ? gl.RGBA16F : gl.RGBA8, tex = gl.createTexture()!, zed = depth ? gl.createTexture()! : null, frame = gl.createFramebuffer()!;
  if (float) gl.getExtension("OES_texture_float_linear");
  const many = Math.min(samples, float ? gl.getParameter(gl.MAX_SAMPLES) : samples), rough = many ? { frame: gl.createFramebuffer()!, color: gl.createRenderbuffer()!, z: gl.createRenderbuffer()! } : null;
  let w = 0, h = 0;
  const calm = (filter: number) => {
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  };
  return {
    tex, zed,
    size: () => [w, h] as const,
    begin(nw: number, nh: number) {
      nw = Math.max(2, Math.round(nw));
      nh = Math.max(2, Math.round(nh));
      if (nw !== w || nh !== h) {
        [w, h] = [nw, nh];
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, kind, w, h, 0, gl.RGBA, float ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
        calm(gl.LINEAR);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        if (zed) {
          gl.bindTexture(gl.TEXTURE_2D, zed);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
          calm(gl.NEAREST);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, zed, 0);
        }
        if (rough) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, rough.frame);
          for (const [buffer, format, slot] of [[rough.color, kind, gl.COLOR_ATTACHMENT0], [rough.z, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]] as const) {
            gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
            gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, format, w, h);
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER, slot, gl.RENDERBUFFER, buffer);
          }
        }
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, rough ? rough.frame : frame);
      gl.viewport(0, 0, w, h);
    },
    /** Edges smoothed, ready to be read. */
    end() {
      if (!rough) return;
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, rough.frame);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, frame);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    },
  };
}
export type Target = ReturnType<typeof target>;

const FLOATS = 11;
export const WHITE: RGBA = [1, 1, 1, 1];

/** Lots of quads with the same picture. Position, place in the picture, colour, and the spots on the floor whose light they use. */
export class Batch {
  private data = new Float32Array(FLOATS * 4 * 64);
  private vao: WebGLVertexArrayObject;
  private buffer: WebGLBuffer;
  private index: WebGLBuffer;
  private room = 0;
  private sent = false;
  n = 0;
  constructor(private gl: GL, private fixed = false) {
    this.vao = gl.createVertexArray()!;
    this.buffer = gl.createBuffer()!;
    this.index = gl.createBuffer()!;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    [[0, 3, 0], [1, 2, 12], [2, 4, 20], [3, 2, 36]].forEach(([at, size, offset]) => {
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, FLOATS * 4, offset);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.index);
    gl.bindVertexArray(null);
  }
  clear() {
    this.n = 0;
    this.sent = false;
  }
  /** Corners go round: top left, top right, bottom right, bottom left. */
  quad(p: readonly [V3, V3, V3, V3], uv: readonly [number, number, number, number, number, number, number, number], tint: RGBA, lit: readonly number[]) {
    const need = (this.n + 1) * 4 * FLOATS;
    if (need > this.data.length) {
      const more = new Float32Array(this.data.length * 2);
      more.set(this.data);
      this.data = more;
    }
    let k = this.n * 4 * FLOATS;
    for (let i = 0; i < 4; i++) {
      const q = p[i];
      this.data[k++] = q[0];
      this.data[k++] = q[1];
      this.data[k++] = q[2];
      this.data[k++] = uv[i * 2];
      this.data[k++] = uv[i * 2 + 1];
      this.data[k++] = tint[0];
      this.data[k++] = tint[1];
      this.data[k++] = tint[2];
      this.data[k++] = tint[3];
      // Four numbers: the light at the left end and at the right end.
      const end = lit.length > 2 && (i === 1 || i === 2) ? 2 : 0;
      this.data[k++] = lit[end];
      this.data[k++] = lit[end + 1];
    }
    this.n++;
  }
  draw(count = this.n) {
    const { gl } = this;
    if (!this.n || !count) return;
    gl.bindVertexArray(this.vao);
    if (!this.fixed || !this.sent) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, this.data.subarray(0, this.n * 4 * FLOATS), this.fixed ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW);
      if (this.room < this.n) {
        this.room = Math.max(64, this.n * 2);
        const idx = new Uint32Array(this.room * 6);
        for (let i = 0; i < this.room; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      }
      this.sent = true;
    }
    gl.drawElements(gl.TRIANGLES, count * 6, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(null);
  }
}

export type Eye = { x: number; y: number; z: number; yaw: number; pitch: number; roll: number; fov: number };

/** World is x to the east, y to the south (like the map) and z up. */
export function camera(e: Eye, aspect: number) {
  const cy = Math.cos(e.yaw), sy = Math.sin(e.yaw), cp = Math.cos(e.pitch), sp = Math.sin(e.pitch), cr = Math.cos(e.roll), sr = Math.sin(e.roll);
  const f: V3 = [cy * cp, sy * cp, sp], r0: V3 = [-sy, cy, 0], u0: V3 = [-cy * sp, -sy * sp, cp];
  const r = r0.map((v, i) => v * cr + u0[i] * sr) as V3, u = u0.map((v, i) => v * cr - r0[i] * sr) as V3;
  // On a tall phone the height gives way, so you still see what is next to you.
  const half = Math.tan(e.fov / 2), sx = aspect >= 1 ? 1 / (half * aspect) : 1 / (half * Math.max(aspect, 0.72)), s2 = aspect >= 1 ? 1 / half : (sx * aspect);
  const near = 6, far = 5200, a = (far + near) / (far - near), b = (-2 * far * near) / (far - near);
  const dot = (v: V3) => v[0] * e.x + v[1] * e.y + v[2] * e.z;
  const m = new Float32Array(16), rows = [[...r.map((v) => v * sx), -dot(r) * sx], [...u.map((v) => v * s2), -dot(u) * s2], [...f.map((v) => v * a), -dot(f) * a + b], [...f, -dot(f)]];
  rows.forEach((row, i) => row.forEach((v, j) => (m[j * 4 + i] = v)));
  /** Where a point lands, in -1..1, and how far away it is. Negative distance is behind you. */
  const project = (x: number, y: number, z: number) => {
    const d = [x - e.x, y - e.y, z - e.z], w = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
    return { x: ((d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) * sx) / w, y: ((d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) * s2) / w, w };
  };
  return { m, f, r, r0, u, sx, sy: s2, project, eye: e };
}
export type Camera = ReturnType<typeof camera>;
