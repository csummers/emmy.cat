// Glitter, feathers, snow. One buffer each, no allocations while playing.
import { T, rgb, clock, px } from './gfx.js';
const N = 420;
export function makeFx(group) {
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), sz = new Float32Array(N * 2), vel = new Float32Array(N * 3), life = new Float32Array(N), max = new Float32Array(N), grav = new Float32Array(N); let head = 0, live = 0;
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('sz', new T.BufferAttribute(sz, 2));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uP: px }, vertexShader: 'attribute vec3 color; attribute vec2 sz; varying vec3 vC; varying float vA; varying float vK; uniform float uP; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.0); vC = color; vA = sz.y; vK = fract(position.x * 7.3 + position.y * 3.1); gl_PointSize = min(sz.x * uP / -m.z, uP * 0.055); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec3 vC; varying float vA; varying float vK; void main(){ vec2 p = gl_PointCoord - 0.5; float d = abs(p.x) + abs(p.y) * (0.7 + vK * 0.8); if (d > 0.5) discard; gl_FragColor = vec4(vC * (0.85 + 0.6 * step(d, 0.2)), vA); \n#include <colorspace_fragment>\n }' });
  const o = new T.Points(g, m); o.frustumCulled = false; group.add(o);
  return {
    object: o,
    // n bits at (x,y,z); s: spread speed, up: lift, size, life, gravity, cols
    burst(x, y, z, n, { s = 4, up = 3, size = 0.22, t = 0.9, g: gr = 14, cols = ['#ffffff'], flat = 1 } = {}) { for (let i = 0; i < n; i++) { const k = head = (head + 1) % N, a = Math.random() * 6.283, v = s * (0.3 + Math.random() * 0.7), c = rgb(cols[Math.floor(Math.random() * cols.length)]); pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; vel[k * 3] = Math.sin(a) * v; vel[k * 3 + 1] = (Math.random() - 0.35) * v * flat + up * Math.random(); vel[k * 3 + 2] = Math.cos(a) * v; col.set(c, k * 3); sz[k * 2] = size * (0.6 + Math.random() * 0.8); life[k] = max[k] = t * (0.6 + Math.random() * 0.7); grav[k] = gr; } live = 1; },
    update(dt) { if (!live) return; live = 0; for (let k = 0; k < N; k++) { if (life[k] <= 0) { sz[k * 2 + 1] = 0; continue; } live = 1; life[k] -= dt; vel[k * 3 + 1] -= grav[k] * dt; for (let q = 0; q < 3; q++) pos[k * 3 + q] += vel[k * 3 + q] * dt; if (pos[k * 3 + 1] < 0.06) { pos[k * 3 + 1] = 0.06; vel[k * 3 + 1] *= -0.35; vel[k * 3] *= 0.6; vel[k * 3 + 2] *= 0.6; } sz[k * 2 + 1] = Math.min(1, life[k] / max[k] * 2); } g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.sz.needsUpdate = true; },
  };
}
export function makeSnow(n) { // falls in a box that follows the camera; all the work is in the vertex shader
  const p = new Float32Array(n * 3), r = new Float32Array(n * 2); for (let i = 0; i < n; i++) { p[i * 3] = Math.random(); p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = Math.random(); r[i * 2] = 0.6 + Math.random(); r[i * 2 + 1] = Math.random() * 6.3; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('r', new T.BufferAttribute(r, 2));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: clock, uP: px, uC: { value: new T.Vector3() }, uW: { value: 0 }, uX: { value: new T.Vector2(1, 0) } }, vertexShader: 'attribute vec2 r; uniform float uT, uP, uW; uniform vec3 uC; uniform vec2 uX; varying float vA; void main(){ vec3 B = vec3(46.0, 32.0, 46.0); vec3 q = position * B; q.y -= uT * (1.6 + r.x * 1.5); q.x += sin(uT * 0.7 + r.y) * 1.2 + uW * uX.x; q.z += cos(uT * 0.6 + r.y * 1.7) * 1.2 + uW * uX.y; q = mod(q - uC, B) - B * 0.5 + uC; vec4 m = viewMatrix * vec4(q, 1.0); vA = smoothstep(1.5, 5.0, -m.z) * smoothstep(27.0, 14.0, -m.z); gl_PointSize = min(0.13 * r.x * uP / max(0.5, -m.z), 14.0); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; gl_FragColor = vec4(1.0, 1.0, 1.0, vA * (1.0 - d * d) * 0.85); }' });
  const o = new T.Points(g, m); o.frustumCulled = false; return o;
}
