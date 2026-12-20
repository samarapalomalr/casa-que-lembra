// Renderizador WebGL2: um único shader com lanterna, luzes pontuais, névoa, granulado e vinheta.
import { paintAll } from "./textures.js";

const VS = `#version 300 es
in vec3 aPos; in vec3 aNor; in vec2 aUv; in float aLayer;
uniform mat4 uProj, uView, uModel;
out vec3 vPos; out vec3 vNor; out vec2 vUv; flat out float vLayer;
void main() {
  vec4 w = uModel * vec4(aPos, 1.0);
  vPos = w.xyz; vNor = mat3(uModel) * aNor; vUv = aUv; vLayer = aLayer;
  gl_Position = uProj * uView * w;
}`;

const FS = `#version 300 es
precision highp float; precision highp sampler2DArray;
uniform sampler2DArray uTex;
uniform vec3 uCam, uFlashPos, uFlashDir, uAmbient, uFogColor;
uniform float uFlash, uFog, uAge, uTime, uAlpha, uGlow, uWarm;
uniform vec2 uRes;
uniform int uNL;
uniform vec4 uLPos[12];
uniform vec3 uLCol[12];
in vec3 vPos; in vec3 vNor; in vec2 vUv; flat in float vLayer;
out vec4 o;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec4 t = texture(uTex, vec3(vUv, vLayer));
  if (t.a < 0.04) discard;
  vec3 n = normalize(vNor);
  vec3 L = uAmbient;
  // lanterna: cone principal + halo mais fraco, com leve irregularidade no facho
  vec3 d = vPos - uFlashPos; float dist = length(d); vec3 dn = d / max(dist, 1e-3);
  float c = dot(dn, uFlashDir);
  float spot = smoothstep(0.87, 0.975, c) + smoothstep(0.62, 0.9, c) * 0.22;
  spot *= 0.96 + 0.04 * sin(c * 60.0);
  float att = 1.0 / (1.0 + 0.11 * dist * dist);
  float lam = abs(dot(n, -dn)) * 0.8 + 0.2;
  L += vec3(1.0, 0.92, 0.8) * uFlash * spot * att * lam * 2.6;
  for (int i = 0; i < 12; i++) {
    if (i >= uNL) break;
    vec3 lv = uLPos[i].xyz - vPos; float ld = length(lv);
    float a = clamp(1.0 - ld / uLPos[i].w, 0.0, 1.0); a *= a;
    L += uLCol[i] * a * (max(dot(n, lv / max(ld, 1e-3)), 0.0) * 0.7 + 0.3);
  }
  vec3 col = t.rgb * L + t.rgb * uGlow;
  col = col * 1.25 / (1.0 + col * 0.9); // compressão suave para o facho não estourar
  // passado (1996) mais quente; presente (2026) desbotado
  float g = dot(col, vec3(0.3, 0.59, 0.11));
  col = mix(col, vec3(g) * vec3(1.0, 0.98, 0.93), uAge * 0.55);
  col *= mix(vec3(1.0), vec3(1.12, 1.0, 0.82), uWarm);
  float camDist = length(vPos - uCam);
  col = mix(uFogColor, col, exp(-uFog * camDist));
  vec2 uv = gl_FragCoord.xy / uRes;
  col *= mix(0.45, 1.0, smoothstep(0.85, 0.3, length(uv - 0.5)));
  col += (hash(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) * 0.04;
  o = vec4(col, t.a * uAlpha);
}`;

// ------------------------------------------------------------ matrizes
export const mat4 = {
  perspective(fov, aspect, near, far) {
    const f = 1 / Math.tan(fov / 2), nf = 1 / (near - far);
    return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
  },
  /** Câmera em primeira pessoa a partir de posição, guinada e arfagem. */
  fps(x, y, z, yaw, pitch) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const xa = [cy, 0, -sy], ya = [sy * sp, cp, cy * sp], za = [sy * cp, -sp, cp * cy];
    return new Float32Array([
      xa[0], ya[0], za[0], 0, xa[1], ya[1], za[1], 0, xa[2], ya[2], za[2], 0,
      -(xa[0] * x + xa[1] * y + xa[2] * z), -(ya[0] * x + ya[1] * y + ya[2] * z), -(za[0] * x + za[1] * y + za[2] * z), 1
    ]);
  },
  /** Translação + rotação em y + escala uniforme. */
  trs(x, y, z, ry = 0, s = 1) {
    const c = Math.cos(ry) * s, n = Math.sin(ry) * s;
    return new Float32Array([c, 0, -n, 0, 0, s, 0, 0, n, 0, c, 0, x, y, z, 1]);
  },
  identity() { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }
};

/** Direção para onde a câmera olha. */
export function forward(yaw, pitch) {
  return [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
}

// ------------------------------------------------------------ renderizador
export function createRenderer(canvas) {
  const gl = canvas.getContext("webgl2", { antialias: true, preserveDrawingBuffer: true });
  if (!gl) throw new Error("WebGL2 indisponível");
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const U = {};
  for (const n of ["uProj", "uView", "uModel", "uTex", "uCam", "uFlashPos", "uFlashDir", "uAmbient", "uFogColor", "uFlash", "uFog", "uAge", "uTime", "uAlpha", "uGlow", "uWarm", "uRes", "uNL", "uLPos", "uLCol"]) U[n] = gl.getUniformLocation(prog, n);
  const A = { pos: gl.getAttribLocation(prog, "aPos"), nor: gl.getAttribLocation(prog, "aNor"), uv: gl.getAttribLocation(prog, "aUv"), layer: gl.getAttribLocation(prog, "aLayer") };

  // texturas pintadas em canvas, num array 2D com mipmaps
  const layers = paintAll();
  const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
  gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, 256, 256, layers.length, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  layers.forEach((c, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 256, 256, 1, gl.RGBA, gl.UNSIGNED_BYTE, c));
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT);
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  if (aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  gl.uniform1i(U.uTex, 0);

  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  gl.clearColor(0, 0, 0, 1);

  function upload(meshData) {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, meshData.array(), gl.STATIC_DRAW);
    const st = 36;
    gl.enableVertexAttribArray(A.pos); gl.vertexAttribPointer(A.pos, 3, gl.FLOAT, false, st, 0);
    gl.enableVertexAttribArray(A.nor); gl.vertexAttribPointer(A.nor, 3, gl.FLOAT, false, st, 12);
    gl.enableVertexAttribArray(A.uv); gl.vertexAttribPointer(A.uv, 2, gl.FLOAT, false, st, 24);
    gl.enableVertexAttribArray(A.layer); gl.vertexAttribPointer(A.layer, 1, gl.FLOAT, false, st, 32);
    gl.bindVertexArray(null);
    return { vao, buf, count: meshData.count };
  }
  function free(mesh) { if (!mesh) return; gl.deleteBuffer(mesh.buf); gl.deleteVertexArray(mesh.vao); }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(U.uRes, w, h);
    return w / h;
  }

  /** Começa um quadro: câmera, lanterna, ambiente e luzes. */
  function begin(cam, env, lights, time) {
    const aspect = resize();
    gl.clearColor(env.fogColor[0], env.fogColor[1], env.fogColor[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(U.uProj, false, mat4.perspective(cam.fov || 1.2, aspect, 0.05, 80));
    gl.uniformMatrix4fv(U.uView, false, mat4.fps(cam.x, cam.y, cam.z, cam.yaw, cam.pitch));
    gl.uniform3f(U.uCam, cam.x, cam.y, cam.z);
    const f = forward(cam.yaw, cam.pitch);
    // a lanterna fica um pouco à direita e abaixo dos olhos, como se estivesse na mão
    const rx = Math.cos(cam.yaw) * 0.18, rz = -Math.sin(cam.yaw) * 0.18;
    gl.uniform3f(U.uFlashPos, cam.x + rx, cam.y - 0.25, cam.z + rz);
    gl.uniform3f(U.uFlashDir, f[0], f[1], f[2]);
    gl.uniform1f(U.uFlash, env.flash);
    gl.uniform3fv(U.uAmbient, env.ambient);
    gl.uniform3fv(U.uFogColor, env.fogColor);
    gl.uniform1f(U.uFog, env.fog);
    gl.uniform1f(U.uAge, env.age);
    gl.uniform1f(U.uWarm, env.warm || 0);
    gl.uniform1f(U.uTime, time);
    const n = Math.min(12, lights.length);
    gl.uniform1i(U.uNL, n);
    if (n) {
      const pos = new Float32Array(48), col = new Float32Array(36);
      lights.slice(0, n).forEach((l, i) => { pos.set([l.x, l.y, l.z, l.r], i * 4); col.set(l.color, i * 3); });
      gl.uniform4fv(U.uLPos, pos); gl.uniform3fv(U.uLCol, col);
    }
  }

  function draw(mesh, model = mat4.identity(), { alpha = 1, glow = 0 } = {}) {
    if (!mesh || !mesh.count) return;
    gl.uniformMatrix4fv(U.uModel, false, model);
    gl.uniform1f(U.uAlpha, alpha);
    gl.uniform1f(U.uGlow, glow);
    gl.bindVertexArray(mesh.vao);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  }

  function blend(on) {
    if (on) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); }
    else { gl.disable(gl.BLEND); gl.depthMask(true); }
  }

  return { gl, upload, free, begin, draw, blend };
}
