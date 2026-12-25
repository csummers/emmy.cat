// The opening: the real Emmy, in an actual photograph, who then turns into the other one.
// Matching points (eyes, ear tips, nose, paws...) are marked on the photo and on the 3D kitten, and the picture is bent from one to the other.
import { T } from './gfx.js';
import { clamp, lerp } from './sim.js';
const PW = 776, PH = 1174, NX = 44, NY = 66, ease = t => t * t * (3 - 2 * t), span = (t, a, b) => ease(clamp((t - a) / (b - a), 0, 1));
// name: where it is on the photo, in pixels. emmy.marks() returns the same names on the model
export const POINTS = { earTipL: [140, 88], earTipR: [588, 42], earInL: [284, 198], earInR: [440, 188], earOutL: [170, 300], earOutR: [592, 268], eyeL: [276, 340], eyeR: [459, 326], lidL: [276, 304], lidR: [459, 290], lowL: [276, 376], lowR: [459, 362], sideL: [238, 342], sideR: [499, 322], tearL: [314, 344], tearR: [420, 334], brow: [359, 214], nose: [366, 424], chin: [371, 541], cheekL: [212, 440], cheekR: [560, 420], neckL: [240, 596], neckR: [572, 586], chestL: [246, 740], chestR: [554, 740], thighL: [268, 900], thighR: [498, 900], pawL: [350, 1072], pawR: [470, 1046] };
const KEYS = Object.keys(POINTS), HEAD = 21; // the first 21 are on her head

// thin plate spline: how much each marked point pulls on each corner of the mesh. Worked out once, then it is only adding up
function pulls(verts) {
  const S = 1 / 1000, c = KEYS.map(k => POINTS[k].map(v => v * S)), n = c.length, m = n + 3, U = (a, b, x, y) => { const r = (a - x) ** 2 + (b - y) ** 2; return r < 1e-12 ? 0 : r * Math.log(r); };
  const A = Array.from({ length: m }, (_, i) => { const r = new Float64Array(m * 2); if (i < n) { for (let j = 0; j < n; j++) r[j] = U(...c[i], ...c[j]) + (i === j ? 1e-5 : 0); r[n] = 1; r[n + 1] = c[i][0]; r[n + 2] = c[i][1]; } else for (let j = 0; j < n; j++) r[j] = i === n ? 1 : c[j][i - n - 1]; r[m + i] = 1; return r; });
  for (let i = 0; i < m; i++) { let p = i; for (let k = i + 1; k < m; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k; [A[i], A[p]] = [A[p], A[i]]; const d = A[i][i]; for (let j = i; j < m * 2; j++) A[i][j] /= d; for (let k = 0; k < m; k++) if (k !== i) { const f = A[k][i]; if (f) for (let j = i; j < m * 2; j++) A[k][j] -= f * A[i][j]; } }
  const W = new Float32Array(verts.length * n); verts.forEach(([x, y], v) => { const f = new Float64Array(m); for (let j = 0; j < n; j++) f[j] = U(x * S, y * S, ...c[j]); f[n] = 1; f[n + 1] = x * S; f[n + 2] = y * S; for (let j = 0; j < n; j++) { let q = 0; for (let i = 0; i < m; i++) q += f[i] * A[i][m + j]; W[v * n + j] = q; } }); return W;
}

export async function makePhoto() {
  const load = u => new T.TextureLoader().loadAsync(u), [pic, cut, blur] = await Promise.all(['img/emmy.jpg', 'img/emmy-mask.jpg', 'img/emmy-blur.jpg'].map(load)); pic.anisotropy = 4; pic.minFilter = blur.minFilter = T.LinearFilter; pic.generateMipmaps = false;
  const scene = new T.Scene(), cam = new T.OrthographicCamera(0, 1, 0, 1, -1, 1), n = KEYS.length;
  const back = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, depthTest: false, depthWrite: false, uniforms: { t: { value: blur }, a: { value: 1 }, r: { value: new T.Vector4(0, 0, 1, 1) } }, vertexShader: 'varying vec2 v; uniform vec4 r; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); v = (p.xy - r.xy) / r.zw; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: 'varying vec2 v; uniform sampler2D t; uniform float a; void main(){ vec2 q = abs(mod(v + 1.0, 2.0) - 1.0); gl_FragColor = vec4(texture2D(t, vec2(q.x, 1.0 - q.y)).rgb * 0.62, a); }' })); // the carpet carries on past the edge of the picture
  const verts = [], uv = [], ix = []; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { verts.push([i / NX * PW, j / NY * PH]); uv.push(i / NX, 1 - j / NY); if (i < NX && j < NY) { const a = j * (NX + 1) + i, b = a + NX + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } }
  const W = pulls(verts), pos = new Float32Array(verts.length * 3), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const U = { t: { value: pic }, m: { value: cut }, bg: { value: 1 }, wipe: { value: 0 }, toon: { value: 0 }, side: { value: 1 } };
  const mesh = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, uniforms: U, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 v; uniform sampler2D t, m; uniform float bg, wipe, toon, side;
      float h(vec2 p){ return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ vec3 c = texture2D(t, v).rgb; float k = texture2D(m, v).r;
        vec2 px = vec2(1.0 / ${PW}.0, 1.0 / ${PH}.0) * 5.0; vec3 s = (texture2D(t, v + px).rgb + texture2D(t, v - px).rgb + texture2D(t, v + vec2(px.x, -px.y)).rgb + texture2D(t, v - vec2(px.x, -px.y)).rgb) * 0.25; vec3 q = floor(s * 6.0 + 0.5) / 6.0; c = mix(c, mix(s, q, 0.45), toon); // fur loses its hairs and becomes paint
        float e = smoothstep(0.0, 0.34 * side + 0.001, v.x) * smoothstep(1.0, 1.0 - 0.3 * side - 0.001, v.x) * smoothstep(0.0, 0.22, v.y); float a = mix(k, max(k, e), bg); if (bg < 0.999) a = max(k, e * bg);
        float w = (1.0 - v.y) * 0.8 + h(v * vec2(150.0, 227.0)) * 0.2, y = wipe * 1.3; a *= smoothstep(y - 0.22, y, w); c += vec3(1.0, 0.82, 0.4) * smoothstep(0.16, 0.0, abs(w - y + 0.06)) * step(0.001, wipe) * 0.75;
        gl_FragColor = vec4(c, a); }` })); mesh.frustumCulled = back.frustumCulled = false; scene.add(back, mesh); mesh.renderOrder = 1;
  const to = new Float32Array(n * 2), P = new T.Vector3(), R = { x: 0, y: 0, k: 1 };
  return {
    scene, cam, t: -1, len: 2.7, // t < 0: sitting for the photo
    get gone() { return this.t >= this.len; }, get wiping() { return this.t > 1.45; },
    // marks: name -> point in the world. Drawn over the 3D picture, in screen pixels
    draw(renderer, w, h, portrait, camera, marks, now, tilt) {
      const t = this.t; cam.left = 0; cam.right = w; cam.top = 0; cam.bottom = h; cam.updateProjectionMatrix(); back.position.set(w / 2, h / 2, 0); back.scale.set(w, h, 1);
      const zoom = 1 + Math.sin(now * 0.35) * 0.012, tall = portrait ? w * 1.18 * PH / PW : h * 1.2; R.k = tall / PH * zoom; R.x = (portrait ? w * 0.5 : w * (w / h > 1.9 ? 0.69 : 0.7)) - 372 * R.k + tilt * 6; R.y = portrait ? -h * 0.014 : -h * 0.012; back.material.uniforms.r.value.set(R.x, R.y, PW * R.k, PH * R.k);
      const u = Math.max(0, t), bend = span(u, 0.55, 1.9), shout = Math.sin(clamp(u / 0.42, 0, 1) * Math.PI) + 0.8 * Math.sin(clamp((u - 0.36) / 0.36, 0, 1) * Math.PI);
      U.bg.value = back.material.uniforms.a.value = 1 - span(u, 0.35, 1.0); U.toon.value = span(u, 0.9, 1.6); U.wipe.value = clamp((u - 1.5) / 0.95, 0, 1); U.side.value = portrait ? 0.02 : 1; mesh.visible = U.wipe.value < 1; back.visible = U.bg.value > 0;
      KEYS.forEach((k, i) => { let [x, y] = POINTS[k]; if (i < HEAD) y -= shout * 11; if (k === 'chin') y += shout * 30; x = R.x + x * R.k; y = R.y + y * R.k; if (bend > 0) { P.copy(marks[k]).project(camera); x = lerp(x, (P.x * 0.5 + 0.5) * w, bend); y = lerp(y, (0.5 - P.y * 0.5) * h, bend) - Math.sin(bend * Math.PI) * h * 0.03; } to[i * 2] = x; to[i * 2 + 1] = y; });
      for (let v = 0, q = 0; v < verts.length; v++) { let x = 0, y = 0; for (let j = 0; j < n; j++, q++) { x += W[q] * to[j * 2]; y += W[q] * to[j * 2 + 1]; } pos[v * 3] = x; pos[v * 3 + 1] = y; } g.attributes.position.needsUpdate = true;
      renderer.autoClear = false; renderer.render(scene, cam); renderer.autoClear = true;
    },
    dispose() { for (const m of [back, mesh]) { m.geometry.dispose(); m.material.dispose(); } for (const x of [pic, cut, blur]) x.dispose(); },
  };
}
