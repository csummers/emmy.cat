// Emmy: six months old, grey-brown tabby, an M on her forehead, ears from a much larger cat.
import { T, Geo, M, rgb, mix, canvasTex, lit, lit2, mesh, shiny } from './gfx.js';
import { clamp, lerp, wrap } from './sim.js';
const FUR = '#8f8474', DARK = '#29231f', PALE = '#d9cdb9', TAWNY = '#a98563', INK = '#15100d';
const fur = rgb(FUR), dark = rgb(DARK), pale = rgb(PALE), tawny = rgb(TAWNY), white = rgb('#f7f1e8');

function ticking(g, W, H, n) { // agouti fleck: thousands of tiny light and dark hairs
  for (let i = 0; i < n; i++) { const x = Math.random() * W, y = Math.random() * H; g.strokeStyle = Math.random() < 0.5 ? 'rgba(40,32,26,.20)' : 'rgba(236,222,198,.20)'; g.lineWidth = 1 + Math.random(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3 + Math.random() * 5, y + (Math.random() - 0.5) * 4); g.stroke(); }
}
function stroke(g, pts, w0, w1, col = DARK) { // tapered brush stroke through points
  g.fillStyle = col; const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], 0))); for (let i = 0; i <= 40; i++) { const p = c.getPoint(i / 40); g.beginPath(); g.arc(p.x, p.y, lerp(w0, w1, i / 40) / 2, 0, 7); g.fill(); }
}
const headTex = () => canvasTex(1024, 512, (g, W, H) => {
  g.fillStyle = FUR; g.fillRect(0, 0, W, H);
  const cx = 256, soft = (x, y, rx, ry, col, a = 1) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, col); q.addColorStop(0.55, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
  soft(cx, 345, 110, 80, '#f3ebdd'); soft(cx, 440, 300, 70, '#cfc2ac', 0.8);
  for (const s of [-1, 1]) { soft(cx + s * 66, 232, 74, 58, '#cdbfa6', 0.95); soft(cx + s * 26, 214, 18, 46, '#dfd2bb', 0.9); }
  soft(cx, 268, 30, 60, TAWNY); soft(cx, 128, 128, 84, '#e2d6c0'); // a pale page to write the M on
  ticking(g, W, H, 3800);
  for (const s of [-1, 1]) { const X = v => cx + s * v;
    stroke(g, [[X(88), 182], [X(86), 150], [X(82), 116], [X(77), 82]], 25, 24, INK);        // outer leg of the M, tall and bold
    stroke(g, [[X(77), 82], [X(52), 108], [X(26), 138], [X(0), 164]], 23, 25, INK);         // and the diagonal: this is a letter, not a suggestion
    stroke(g, [[X(62), 46], [X(54), 26], [X(50), 2]], 9, 16);                               // stripes over the crown, kept well clear of it
    stroke(g, [[X(18), 60], [X(18), 40], [X(20), 14]], 6, 12);
    stroke(g, [[X(104), 236], [X(150), 238], [X(200), 262], [X(240), 300]], 11, 8);        // eyeliner that means business
    stroke(g, [[X(96), 300], [X(140), 306], [X(186), 336]], 7, 9);
    stroke(g, [[X(190), 180], [X(230), 200], [X(262), 240]], 8, 12);
    stroke(g, [[X(280), 120], [X(330), 190], [X(350), 280], [X(330), 360]], 14, 14); stroke(g, [[X(400), 90], [X(430), 190], [X(440), 300]], 15, 15);
    for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) { g.fillStyle = DARK; g.beginPath(); g.arc(X(34 + j * 11), 318 + k * 11 + j * 2, 2.2, 0, 7); g.fill(); }
  }
});
const bodyTex = () => canvasTex(1024, 512, (g, W, H) => { // x: around (top at 1/4, belly at 3/4), y: neck (0) to rump (H)
  g.fillStyle = FUR; g.fillRect(0, 0, W, H);
  const q = g.createLinearGradient(0, 0, W, 0); q.addColorStop(0.5, 'rgba(222,208,184,0)'); q.addColorStop(0.62, 'rgba(222,208,184,.9)'); q.addColorStop(0.88, 'rgba(222,208,184,.9)'); q.addColorStop(1, 'rgba(222,208,184,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(70,58,48,.35)'; g.fillRect(150, 0, 212, H); ticking(g, W, H, 6500);
  for (const o of [-W, 0, W]) for (const s of [-1, 1]) for (let i = 0; i < 17; i++) {
    const y = 14 + i * 30, X = v => o + 256 + s * v, j = () => (Math.random() - 0.5) * 11;
    const cut = 70 + Math.random() * 60; stroke(g, [[X(16), y + j()], [X(cut * 0.6), y + 8 + j()], [X(cut), y + 6 + j()]], 13, 8); stroke(g, [[X(cut + 16), y + 8 + j()], [X(165), y + 8 + j()], [X(205 + Math.random() * 30), y + 16 + j()]], 12, 5); if (i % 2 === 0) stroke(g, [[X(228), y + 20], [X(255), y + 22 + j()], [X(286), y + 20]], 9, 4);
  }
  stroke(g, [[256, 0], [252, H / 2], [256, H]], 26, 30); 
});

function loft(rows, seg) { // rows: [z, y, rx, ry]
  const p = [], uv = [], ix = [];
  rows.forEach((r, k) => { for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; p.push(Math.cos(a) * r[2], r[1] + Math.sin(a) * r[3], r[0]); uv.push(i / seg, k / (rows.length - 1)); } });
  for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < seg; i++) { const a = k * (seg + 1) + i, b = a + seg + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// ---------- the spine. Cats have about fifty-three vertebrae and no respect for any of them.
// It is a curve (sideways X, up-and-down Y, stretch, twist); the skin follows it on the graphics card, the legs and head follow it here.
const BEND = `uniform vec4 uX; uniform vec4 uY; varying float vB; vec3 bC, bR, bU, bT;
void bendAt(float z) { float st = uY.y; bC = vec3(uX.x + z * (uX.y + z * (uX.z + z * uX.w)), uY.x * (0.09 - z * z), z * st);
  bT = normalize(vec3(uX.y + z * (2.0 * uX.z + 3.0 * z * uX.w), -2.0 * uY.x * z, st)); vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), bT)), u = cross(bT, r); float a = uY.z * z, c = cos(a), s = sin(a); bR = r * c + u * s; bU = u * c - r * s; }
`;
const STN = [-0.46, -0.08, 0.27, 0.58]; // where along her we ask "is there a branch here?"
const VINV = (() => { // turns four sideways offsets into one smooth curve
  const m = new T.Matrix4(), r = STN.flatMap(z => [1, z, z * z, z * z * z]); m.set(...r); return m.invert(); })();
const dense = (rows, k) => { const o = [], n = rows.length, at = i => rows[clamp(i, 0, n - 1)]; for (let i = 0; i < n - 1; i++) for (let j = 0; j < k; j++) { const t = j / k; o.push(rows[i].map((_, c) => { const a = at(i - 1)[c], b = at(i)[c], d = at(i + 1)[c], e = at(i + 2)[c]; const v = 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t); return c > 1 ? Math.max(0.008, v) : v; })); } o.push(rows[n - 1]); return o; };

export const FURS = { fur, dark, pale };
export function ear(s) {
  const g = new Geo(), n = 9, m = 10, H = 0.43, W = 0.158;
  const shell = (k, inner) => { const at = (i, j) => { const t = i / n, a = lerp(-2.0, 2.0, j / m), w = W * k * Math.pow(1 - Math.pow(t, 1.9), 0.72) + 0.004; return [Math.sin(a) * w, t * H * (inner ? 0.95 : 1), -Math.cos(a) * w * 0.55 + (inner ? 0.012 : 0) - t * 0.03]; };
    const col = (i, j) => { const t = i / n, e = Math.abs(j / m - 0.5) * 2; if (inner) return mix(mix(rgb('#c98f86'), rgb('#e9bdb2'), t), white, clamp(e * 1.5 - 0.75, 0, 0.8) * (1 - t * 0.6)); return e > 0.9 || t > 0.93 ? mix(fur, dark, 0.75) : mix(fur, dark, 0.15 + 0.3 * t); };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { g.tri(at(i, j), at(i, j + 1), at(i + 1, j), [col(i, j), col(i, j + 1), col(i + 1, j)]); g.tri(at(i + 1, j), at(i, j + 1), at(i + 1, j + 1), [col(i + 1, j), col(i, j + 1), col(i + 1, j + 1)]); } };
  shell(1, false); shell(0.86, true);
  for (let i = 0; i < 7; i++) g.cone((i - 3) * 0.028 - s * 0.02, 0.02, 0.0, 0.011, 0.17 - Math.abs(i - 3) * 0.02, '#fbf4ea', 4, 0.12, 0, (i - 3) * -0.12); // the fluff
  return mesh(g, lit2);
}
const cap = (R, a, col) => { const g = new T.SphereGeometry(R, 18, 5, 0, Math.PI * 2, 0, a); g.rotateX(Math.PI / 2); return [g, col]; };

export function makeEmmy(gear) {
  const root = new T.Group(), flip = new T.Group(), body = new T.Group(), head = new T.Group(); root.add(flip); flip.add(body); root.scale.setScalar(1.3);
  const uX = { value: new T.Vector4() }, uY = { value: new T.Vector4(0, 1, 0, 0) };
  const bm = new T.MeshLambertMaterial({ map: bodyTex() }); bm.onBeforeCompile = s => { s.uniforms.uX = uX; s.uniforms.uY = uY; s.vertexShader = BEND.replace(' varying float vB;', '') + s.vertexShader.replace('#include <beginnormal_vertex>', 'bendAt(position.z); vec3 objectNormal = bR * normal.x + bU * normal.y + bT * normal.z;').replace('#include <begin_vertex>', 'float bq = inversesqrt(uY.y); vec3 transformed = bC + (bR * position.x + bU * position.y) * bq;'); }; bm.customProgramCacheKey = () => 'spine';
  const hm = new T.MeshLambertMaterial({ map: headTex() });
  const torso = new T.Mesh(loft(dense([[-0.5, 0.02, 0.01, 0.01], [-0.48, 0.02, 0.085, 0.095], [-0.42, 0.01, 0.14, 0.155], [-0.32, 0, 0.17, 0.19], [-0.2, 0, 0.17, 0.19], [-0.06, 0, 0.158, 0.175], [0.08, -0.01, 0.158, 0.178], [0.22, -0.01, 0.168, 0.192], [0.33, 0.02, 0.152, 0.175], [0.42, 0.07, 0.122, 0.14], [0.5, 0.13, 0.09, 0.1], [0.54, 0.16, 0.01, 0.01]], 3), 20), bm); torso.frustumCulled = false; body.add(torso);
  // head
  head.position.set(0, 0.2, 0.5); body.add(head);
  const skull = new T.Mesh(new T.SphereGeometry(0.27, 32, 22), hm); skull.scale.set(1.04, 0.94, 0.98); head.add(skull);
  const f = new Geo();
  f.ball(0.052, -0.098, 0.222, 0.082, '#fbf6ee', 12, 1, 0.82, 0.9).ball(-0.052, -0.098, 0.222, 0.082, '#fbf6ee', 12, 1, 0.82, 0.9).ball(0, -0.158, 0.195, 0.066, '#fffaf2', 10, 1.1, 0.7, 0.9);
  f.ball(0, -0.012, 0.226, 0.06, TAWNY, 10, 0.85, 1.35, 0.95).ball(0, -0.052, 0.292, 0.036, '#3a2620', 8, 1.15, 0.8, 0.7).ball(0, -0.05, 0.302, 0.029, '#b06c5c', 8, 1.15, 0.8, 0.7).box(0, -0.108, 0.297, 0.009, 0.045, 0.012, '#3a2620');
  for (const s of [-1, 1]) f.ball(s * 0.022, -0.112, 0.298, 0.02, '#3a2620', 6, 1.3, 0.28, 0.5, 0, 0, s * 0.35);
  head.add(mesh(f));
  const eyes = [], pupils = [], basic = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const s of [-1, 1]) {
    const e = new T.Group(); e.rotation.set(-0.05, s * 0.44, s * -0.1); skull.add(e);
    const g = new Geo(), [a] = cap(0.2745, 0.325), [b] = cap(0.2775, 0.275), I = new T.Matrix4();
    g.add(a, I, '#1d1613'); g.add(b, I, (x, y) => { const r = Math.hypot(x, y) / 0.082; return mix(rgb('#b9b04c'), rgb('#c98a1e'), clamp(r * 1.25 - 0.2, 0, 1)); }); e.add(mesh(g, basic));
    const pg = new Geo(); pg.add(cap(0.2805, 0.19)[0], I, '#0b0a0c'); const p = mesh(pg, basic); e.add(p);
    const hl = new Geo(); hl.add(cap(0.283, 0.062)[0], M(0, 0, 0, -0.1, 0.09, 0), '#ffffff'); hl.add(cap(0.283, 0.03)[0], M(0, 0, 0, 0.1, -0.1, 0), '#e8f0ff'); e.add(mesh(hl, basic)); eyes.push(e); pupils.push(p);
  }
  const ears = [-1, 1].map(s => { const e = new T.Group(), k = ear(s); e.add(k); e.position.set(s * 0.158, 0.145, -0.02); head.add(e); return e; });
  const wp = []; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { wp.push(s * 0.075, -0.085 - i * 0.012, 0.27, s * (0.4 + i * 0.012), -0.02 - i * 0.055, 0.2); } for (const s of [-1, 1]) for (let i = 0; i < 2; i++) wp.push(s * 0.2, 0.13, 0.15, s * (0.25 + i * 0.05), 0.33, 0.2);
  const maw = mesh(new Geo().ball(0, 0, 0, 0.055, '#4a1420', 10, 1, 1, 0.6).ball(0, -0.022, 0.012, 0.036, '#e0687c', 8, 1, 0.5, 0.8)), tongue = mesh(new Geo().ball(0, 0, 0, 0.034, '#f08a9a', 10, 0.85, 0.35, 1.7)); maw.position.set(0, -0.15, 0.262); maw.visible = tongue.visible = false; head.add(maw, tongue);
  const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wp, 3)); head.add(new T.LineSegments(wg, new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75 })));
  // legs: 0,1 front (left,right) 2,3 back
  const band = (y0, n) => (x, y, z) => { const t = (y + 0.5) * n + y0, k = Math.sin(t * Math.PI * 2) * 0.5 + 0.5; return mix(mix(fur, pale, 0.35), dark, k > 0.62 ? 0.85 : 0); };
  const legs = [0, 1, 2, 3].map(i => {
    const front = i < 2, s = i % 2 ? 1 : -1, hip = new T.Group(), knee = new T.Group(), up = new Geo(), lo = new Geo(), cy = prim8();
    if (!front) up.ball(0, -0.05, 0, 0.1, (x, y, z) => mix(fur, dark, Math.sin(y * 9 + z * 3) > 0.45 ? 0.75 : 0), 14, 0.72, 1.35, 1.15);
    up.add(cy, M(0, -0.11, 0, 0, 0, 0, front ? 0.06 : 0.055, 0.24, front ? 0.066 : 0.06), band(0.2, 2.2));
    lo.add(cy, M(0, -0.1, 0, 0, 0, 0, 0.047, 0.22, 0.05), band(0.1, 2.4)).ball(0, -0.205, 0.028, 0.056, (x, y, z) => (y < -0.35 ? rgb('#1b1716') : mix(fur, pale, 0.5)), 10, 1, 0.78, 1.45);
    for (const t of [-1, 0, 1]) lo.ball(t * 0.028, -0.212, 0.09, 0.021, '#c9bda8', 6, 1, 0.9, 1.1);
    hip.add(mesh(up)); knee.position.y = -0.215; knee.add(mesh(lo)); hip.add(knee); const j = new T.Group(); j.add(hip); body.add(j); return { j, hip, knee, x: s * 0.1, y: front ? -0.07 : -0.03, z: front ? 0.27 : -0.33 };
  });
  // tail: a ringed ribbon of attitude, rebuilt every frame
  const TN = 15, TS = 7, tp = new Float32Array(TN * (TS + 1) * 3), tn = new Float32Array(tp.length), tc = [], ti = [];
  for (let k = 0; k < TN; k++) for (let i = 0; i <= TS; i++) { const c = k > TN - 4 ? rgb('#191513') : k % 2 ? mix(fur, dark, 0.82) : mix(fur, pale, 0.2); tc.push(...c); if (k < TN - 1 && i < TS) { const a = k * (TS + 1) + i, b = a + TS + 1; ti.push(a, b, a + 1, b, b + 1, a + 1); } }
  const tg = new T.BufferGeometry(); tg.setAttribute('position', new T.BufferAttribute(tp, 3)); tg.setAttribute('normal', new T.BufferAttribute(tn, 3)); tg.setAttribute('color', new T.Float32BufferAttribute(tc, 3)); tg.setIndex(ti); const tail = new T.Mesh(tg, lit2); tail.frustumCulled = false; body.add(tail);
  // collar and seasonal wardrobe
  const cg = new Geo(); cg.ring(0, 0.075, 0.42, 0.148, 0.021, '#c4142b', Math.PI / 2 - 0.95, 0, 0, 20); cg.ball(0, -0.085, 0.475, 0.036, '#f2c14e', 10); const collar = mesh(cg, shiny('gloss')); body.add(collar);
  const wear = new T.Group(); head.add(wear); const scarf = new T.Group(); body.add(scarf); if (gear) dress(gear, wear, scarf);

  const P = { pitch: 0, roll: 0, y: 0, sq: 1, hy: 0, hp: 0, hr: 0, ear: 0, lift: 0.6, curl: 0.3, wag: 0.3, eye: 1, pup: 0.8, arch: 0, st: 1, tw: 0, air: 0, sw: 0, L: [[0, 0], [0, 0], [0, 0], [0, 0]], yaw: 0 };
  const V4 = new T.Vector4(), lanes = [0, 0, 0, 0], bC = new T.Vector3(), bR = new T.Vector3(), bU = new T.Vector3(), bT = new T.Vector3(), UP = new T.Vector3(0, 1, 0), bM = new T.Matrix4(), bQ = new T.Quaternion(), hQ = new T.Quaternion(), hE = new T.Euler();
  const spine = z => { const x = uX.value, y = uY.value, st = y.y; bC.set(x.x + z * (x.y + z * (x.z + z * x.w)), y.x * (0.09 - z * z), z * st); bT.set(x.y + z * (2 * x.z + 3 * z * x.w), -2 * y.x * z, st).normalize(); bR.crossVectors(UP, bT).normalize(); bU.crossVectors(bT, bR); const a = y.z * z, c = Math.cos(a), s = Math.sin(a), rx = bR.x, ry = bR.y, rz = bR.z; bR.multiplyScalar(c).addScaledVector(bU, s); bU.multiplyScalar(c); bU.x -= rx * s; bU.y -= ry * s; bU.z -= rz * s; bM.makeBasis(bR, bU, bT); bQ.setFromRotationMatrix(bM); };
  const hang = (o, z) => { spine(z); o.quaternion.copy(bQ); o.position.copy(bC).addScaledVector(bT, -z); };
  const MK = Object.fromEntries(['brow', 'nose', 'chin', ...['earTip', 'earIn', 'earOut', 'eye', 'lid', 'low', 'side', 'tear', 'cheek', 'neck', 'chest', 'thigh', 'paw'].flatMap(k => [k + 'L', k + 'R'])].map(k => [k, new T.Vector3()]));
  let mewT = 0, yaw = 0, phase = 0, idle = 0, blink = 2, land = 0, lk = 0, first = true, first2 = true, flick = 0;
  const api = {
    root, head, body, yawOff: 0,
    wear(g) { wear.clear(); scarf.clear(); if (g) dress(g, wear, scarf); },
    meow(n = 1) { mewT = n * 0.36; },
    marks() { // the same spots that are marked on her photograph, in the world. She has to be sitting
      root.updateWorldMatrix(true, true); const put = (k, o, x, y, z) => o.localToWorld(MK[k].set(x, y, z)), rib = (k, z, x, y) => { spine(z); body.localToWorld(MK[k].copy(bC).addScaledVector(bR, x).addScaledVector(bU, y)); };
      for (const [i, S] of [[0, 'L'], [1, 'R']]) { const s = i ? 1 : -1, W2 = (k, x, y) => { const c = Math.cos(x) * Math.cos(y); return put(k, eyes[i], Math.sin(x) * 0.2745, Math.sin(y) * 0.2745, c * 0.2745); };
        put('earTip' + S, ears[i], 0, 0.43, -0.03); put('earIn' + S, ears[i], -s * 0.13, 0.04, 0.03); put('earOut' + S, ears[i], s * 0.15, 0.02, 0); W2('eye' + S, 0, 0); W2('lid' + S, 0, 0.3); W2('low' + S, 0, -0.3); W2('side' + S, s * 0.31, 0); W2('tear' + S, -s * 0.31, 0);
        put('cheek' + S, head, s * 0.25, -0.1, 0.06); rib('neck' + S, 0.36, s * 0.14, -0.02); rib('chest' + S, 0.16, s * 0.17, -0.06); rib('thigh' + S, -0.26, s * 0.2, -0.1); put('paw' + S, legs[i].knee, 0, -0.23, 0.08); }
      put('brow', head, 0, 0.185, 0.2); put('nose', head, 0, -0.05, 0.32); put('chin', head, 0, -0.205, 0.22); return MK;
    },
    mouth(out) { head.updateWorldMatrix(true, false); return head.localToWorld(out.set(0, -0.12, 0.34)); },
    land(v) { land = clamp(v / 18, 0.15, 0.5); }, blink() { blink = 0; },
    // s: { mode, vx, vy, face, on, glide, flip, swat, stun, zoom, th, look }
    update(dt, t, s) {
      const q = P.L, sp = Math.abs(s.vx || 0), run = clamp(sp / 7, 0, 1.3); let k = 12, e = 1, pup = s.zoom > 0 ? 1.4 : 1.02;
      idle = s.mode === 'play' && s.on && sp < 0.4 && !(s.swat > 0) && !s.busy ? idle + dt : 0; phase += dt * (5 + sp * 1.9);
      const set = (a, b, c, d, e2, f2, g2, h) => { q[0][0] = a; q[0][1] = b; q[1][0] = c; q[1][1] = d; q[2][0] = e2; q[2][1] = f2; q[3][0] = g2; q[3][1] = h; };
      let arch = 0.04, st = 1, tw = 0, pitch = 0, y = 0, hy = 0, hp = 0, hr = 0, er = 0, lift = 0.75, curl = 0.25, wag = 0.35, roll = 0, face3 = 0.5;
      const wash = s.lick && s.on && sp < 0.8 && s.mode === 'play', sit = s.mode === 'sit' || idle > 1.4 || wash; let lap = s.lick ? 1 : 0;
      if (s.mode === 'tumble') { const w = Math.sin(t * 26); set(-1.3 + w * 0.5, 0.2, -1.3 - w * 0.5, 0.2, 1.2 - w * 0.5, -0.2, 1.2 + w * 0.5, -0.2); er = 0.7; lift = 1.5; wag = 1.6; pup = 1.6; hp = -0.3; k = 20; arch = Math.sin(t * 13) * 0.9; tw = Math.sin(t * 17) * 1.4; }
      else if (s.hang >= 0) { // two paws on the bark, the rest of her is a scarf; then she curls up and over
        const e2 = s.hang, m = Math.sin(e2 * Math.PI), w = Math.sin(t * 22) * (1 - e2); pitch = lerp(-1.42, -0.05, e2); y = lerp(-0.4, 0, e2); st = lerp(1.32, 1.02, e2); arch = m * 1.5; set(lerp(-1.5, -0.1, e2), 0.15 - m * 1.3, lerp(-1.62, 0.1, e2), 0.15 - m * 1.3, lerp(0.35, -0.5, e2) + w * 0.6, 0.5 + m, lerp(0.35, -0.5, e2) - w * 0.6, 0.5 + m); er = 0.35; lift = 0.5; wag = 1; pup = 1.5; hp = lerp(0.5, 0, e2); k = 24; face3 = 0.75; }
      else if (s.ooze) { pitch = 1.15; st = 1.34; arch = 0.25; set(-1.45, 0.1, -1.25, 0.1, 1.35, 0.1, 1.15, 0.1); er = -0.4; lift = 0.15; curl = 0.02; hp = -0.5; k = 20; }
      else if (sit) {
        const gr = wash || (idle > 7 && Math.sin(t * 0.5) > 0); if (gr) lap = 1; pitch = -0.88; y = -0.165; arch = 0.16; set(0.84, 0.02, 0.84, 0.02, -1.5, 2.42, -1.5, 2.42); hp = 0.82; lift = 0.86; curl = 0.1; wag = 0.12; face3 = 1.15; const w = 1 - (s.calm || 0); hr = Math.sin(t * 0.7) * 0.16 * w; hy = Math.sin(t * 0.43) * 0.22 * w;
        if (gr && s.mode !== 'sit') { q[0][0] = -0.5; q[0][1] = -1.5; hp = 1.1 + Math.sin(t * 9) * 0.1; e = 0.25; hr = -0.2; }
        k = 7;
      } else if (!s.on) {
        const up = clamp((s.vy || 0) / 12, -1, 1);
        if (s.glide) { set(-1.15, 0.3, -1.15, 0.3, 1.0, -0.3, 1.0, -0.3); er = 1.15 + Math.sin(t * 24) * 0.25; pitch = 0.1; arch = -0.35; st = 1.1; lift = 1.2; wag = 0.9; pup = 1.5; hp = -0.15; }
        else if (up > 0) { pitch = -0.95 * up; st = 1 + 0.24 * up; arch = -0.28 * up; set(-1.5, 0.3, -1.25, 0.45, 1.05, -0.1, 1.25, -0.15); er = -0.45; lift = 0.2; curl = 0.05; hp = 0.15; }
        else { pitch = 0.42 * -up; arch = 0.5; st = 0.97; set(-0.75, 0.1, -0.55, 0.1, 0.5, 0.4, 0.7, 0.4); er = 0.2; lift = 1.35; curl = -0.1; wag = 0.6; hp = -0.1; }
        if (s.flip > 0) { arch = 1.5; st = 0.86; set(-0.9, -1.2, -0.9, -1.2, -0.7, 1.6, -0.7, 1.6); }
        k = 18;
      } else if (run > 0.06) {
        const a = phase * 1.25, A = 0.35 + 0.75 * run, S = Math.sin, g2 = run > 0.6 ? 0.55 : Math.PI; // gallop at speed, trot below it
        set(S(a) * A, Math.max(0, S(a + 1.4)) * -0.9 * A, S(a + g2) * A, Math.max(0, S(a + g2 + 1.4)) * -0.9 * A, S(a + 2.9) * A, 0.25 + Math.max(0, S(a + 4.0)) * 1.0 * A, S(a + 2.9 + g2) * A, 0.25 + Math.max(0, S(a + 4.0 + g2)) * 1.0 * A);
        arch = 0.12 + S(a + 1.0) * 0.72 * Math.min(1, run); st = 1.02 - S(a + 1.0) * 0.12 * Math.min(1, run); pitch = S(a + 0.6) * 0.14 * run; y = Math.abs(S(a * 0.5 + 0.4)) * 0.07 * run; er = -0.35 * run; lift = 0.55 + 0.25 * S(a * 0.5); hp = -pitch * 0.6; k = 26; face3 = 0.32;
      } else { set(0.04, 0, -0.04, 0, -0.1, 0.22, -0.02, 0.18); hr = Math.sin(t * 0.9) * 0.07; hy = 0.1; y = Math.sin(t * 2.2) * 0.006; }
      if (s.swat > 0) { const w = 1 - s.swat / 0.2; q[1][0] = -1.9 + w * 1.5; q[1][1] = -0.3; q[0][0] = 0.3; pitch -= 0.25; pup = 1.5; er = -0.3; k = 30; }
      if (s.stun > 0) { hr = Math.sin(t * 24) * 0.3; e = 0.4; er = 0.6; }
      const A = s.mode === 'play' ? s.aim : null, F = s.face || 1, off = A ? wrap(A.yaw - F * Math.PI / 2) : 0, co = s.cough || 0;
      if (A && !wash && s.hang < 0) { const rel = wrap((s.th || 0) + A.yaw - yaw), m = Math.abs(rel) < 2.3 || co > 0.1 ? 1 : 0; hy = hy * 0.3 + clamp(rel, -1.3, 1.3) * m; hp += clamp(-A.pitch, -0.8, 0.5) * (s.on ? 0.8 : 0.5) * m; }
      if (co > 0) { arch += co * 0.7; hp += (co - 0.45) * 0.9; e = co > 0.3 ? 0.08 : e; er = -0.5 * co; k = Math.max(k, 26); if (s.on) { pitch += co * 0.12; y -= co * 0.03; } } const mw = mewT > 0 ? Math.abs(Math.sin(mewT / 0.36 * Math.PI)) : 0; mewT -= dt; if (mw) { hp -= mw * 0.34; k = Math.max(k, 24); } maw.visible = co > 0.02 || mw > 0.05; maw.scale.setScalar(0.3 + Math.max(co, mw));
      tongue.visible = !!lap && s.mode !== 'tumble'; if (lap) { const j = Math.sin(t * 17); tongue.position.set(0, -0.158 - j * 0.012, 0.3 + j * 0.025); tongue.rotation.x = 0.5 + j * 0.5; if (!wash) hp += j * 0.06; }
      if (s.look) { hy += s.look; } if (s.wink) e = 0.1;
      arch += land * 1.3; land = Math.max(0, land - dt * 2.6); const sq = 1 - land * Math.cos((0.5 - land) * 6) * 0.55;
      const d = first ? 1 : 1 - Math.exp(-dt * k); first = false; const go = (n, v) => { P[n] = lerp(P[n], v, d); };
      go('pitch', pitch); go('y', y); go('hy', hy); go('hp', hp); go('hr', hr); go('ear', er); go('lift', lift); go('curl', curl); go('wag', wag); go('roll', roll); go('pup', pup); go('arch', arch); go('st', st); go('tw', tw); go('air', s.on ? 0 : 1); P.sq = sq;
      if ((blink -= dt) < 0) { if (blink < -0.13) blink = 1.6 + Math.random() * 3; e = 0.06; } P.eye = lerp(P.eye, e, 1 - Math.exp(-dt * 40));
      if (Math.random() < dt * 0.35) flick = 1; flick = Math.max(0, flick - dt * 5);
      body.position.y = 0.47 * sq + P.y; body.rotation.set(P.pitch, 0, P.roll); body.scale.set(1 + (1 - sq) * 0.4, sq, 1 + (1 - sq) * 0.4);
      if (sit) body.position.y = 0.47 + P.y;
      // weave: ask the tree how far each part of her must lean, then run one smooth curve through the answers
      const near = 1 - Math.exp(-dt * 24), out = Math.sin((s.th || 0) - yaw), along = Math.cos((s.th || 0) - yaw - Math.PI / 2) * -1; let mean = 0;
      for (let i = 0; i < 4; i++) { const z = STN[i] * 1.3 * P.st, v = s.hang >= 0 ? 0.4 * (1 - s.hang) : s.mode === 'play' && s.lane ? s.lane(along * z * Math.cos(P.pitch), 0.61 + P.y * 1.3 - z * Math.sin(P.pitch)) : 0; lanes[i] = lerp(lanes[i], v, first2 ? 1 : near); mean += lanes[i] / 4; } first2 = false;
      const shift = mean * P.air; V4.set(...lanes.map(v => (v - shift) * out / 1.3)).applyMatrix4(VINV); V4.z += P.sw; uX.value.copy(V4); uY.value.set(P.arch, P.st, P.tw + (lanes[3] - lanes[0]) * out * 1.1, 0);
      root.position.x += Math.sin(s.th || 0) * shift; root.position.z += Math.cos(s.th || 0) * shift;
      for (let i = 0; i < 4; i++) { const L = legs[i], o = i % 2 ? 1 : -1; spine(L.z); L.j.quaternion.copy(bQ); L.j.position.copy(bC).addScaledVector(bR, L.x).addScaledVector(bU, L.y);
        L.hip.rotation.x = lerp(L.hip.rotation.x, q[i][0], d); L.knee.rotation.x = lerp(L.knee.rotation.x, q[i][1], d);
        const foot = s.wood && !sit ? Math.asin(clamp((o * 0.045 - L.j.position.x) / 0.43, -0.9, 0.9)) : o * (s.mode === 'tumble' || s.glide ? 0.5 : 0.03); L.hip.rotation.z = lerp(L.hip.rotation.z, foot, d); }
      hang(collar, 0.42); hang(scarf, 0.42); spine(0.5); head.position.copy(bC).addScaledVector(bU, 0.2); hQ.identity().slerp(bQ, 0.5); head.quaternion.copy(hQ).multiply(bQ.setFromEuler(hE.set(P.hp, P.hy, P.hr)));
      ears.forEach((o, i) => { const z = i ? 1 : -1; o.rotation.set(-0.08 - Math.min(0, P.ear) * -0.9, z * 0.22, -z * (0.33 + Math.max(0, P.ear) * 0.75 + (i ? flick * 0.3 : 0))); });
      eyes.forEach(o => { o.scale.y = P.eye * 0.93; }); pupils.forEach(o => { o.scale.set(P.pup, P.pup, 1); });
      // which way she points: sideways, but always cheating a little towards the audience
      const goal = (s.th || 0) + (s.mode === 'sit' ? (s.turn ?? 0.35) : A && s.hang < 0 ? F * Math.PI / 2 + (Math.abs(off) < 2 ? clamp(off, -1, 1) * (run > 0.1 ? 0.15 : !s.on ? 0.4 : s.wood ? 0.5 : 1) : 0) : F * (Math.PI / 2 - face3)); let dy = goal - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yaw += dy * (1 - Math.exp(-dt * 12)); P.sw = lerp(P.sw, s.mode === 'play' ? clamp(dy, -1.6, 1.6) * 0.75 : 0, near); if (Math.abs(dy) > 3.2 || !isFinite(yaw)) yaw = goal; root.rotation.y = yaw + api.yawOff;
      if (s.mode === 'tumble') { flip.rotation.x += dt * 7; flip.rotation.z += dt * 3.1; } else { flip.rotation.z = 0; flip.rotation.x = s.flip > 0 ? -(1 - s.flip) * Math.PI * 2 : 0; }
      flip.position.y = s.mode === 'tumble' || s.flip > 0 ? 0.45 : 0; body.position.y -= flip.position.y;
      // tail
      spine(-0.46); let px = bC.x + bU.x * 0.06, py = bC.y + bU.y * 0.06, pz = bC.z + bU.z * 0.06, a = Math.PI - P.lift + Math.asin(clamp(bT.y, -1, 1)), b = 0; const L = 0.077, b0 = -Math.asin(clamp(bT.x, -1, 1));
      for (let n = 0; n < TN; n++) {
        const tt = n / (TN - 1); a -= P.curl * 0.3 * (n > 3 ? 1 : 0.3) * (sit ? 0.1 : 1); b = b0 * (1 - tt * 0.5) + Math.sin(t * (s.zoom > 0 ? 9 : 2.6) - n * 0.45) * P.wag * tt * (sit ? 0.5 : 1) + (sit ? tt * 1.5 : 0);
        const dx = Math.sin(b), dz = Math.cos(a) * Math.cos(b), dyy = Math.sin(a) * Math.cos(b); const r = 0.043 * (1 - tt * 0.22) * (n === TN - 1 ? 0.35 : 1) + 0.004;
        if (n) { px += dx * L; py += dyy * L; pz += dz * L; }
        const uy = -Math.cos(a), uz = Math.sin(a);
        for (let i = 0; i <= TS; i++) { const w = i / TS * Math.PI * 2, c = Math.cos(w), v = Math.sin(w), o = (n * (TS + 1) + i) * 3; tn[o] = c; tn[o + 1] = v * uy; tn[o + 2] = v * uz; tp[o] = px + c * r; tp[o + 1] = py + v * uy * r; tp[o + 2] = pz + v * uz * r; }
      }
      tg.attributes.position.needsUpdate = tg.attributes.normal.needsUpdate = true;
    },
    dispose() { root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); bm.map.dispose(); hm.map.dispose(); },
  };
  return api;
}
let _c8; const prim8 = () => _c8 || (_c8 = new T.CylinderGeometry(1, 0.86, 1, 10, 12));

// the wardrobe: one outfit per city. She hates all of them equally.
function dress(id, wear, scarf) {
  const g = new Geo(), s = new Geo(); let gm = lit2;
  const wrapScarf = (a, b) => { for (let i = 0; i < 14; i++) { const t = i / 14 * Math.PI * 2; s.ball(Math.sin(t) * 0.15, 0.05 + Math.cos(t) * 0.12, 0.42 + Math.cos(t) * 0.05, 0.055, i % 2 ? a : b, 7); } for (let i = 0; i < 4; i++) s.box(0.1, -0.12 - i * 0.055, 0.45, 0.07, 0.055, 0.03, i % 2 ? a : b, 0, 0, 0.1); };
  const shades = (c, l) => { for (const k of [-1, 1]) g.box(k * 0.118, 0.0, 0.262, 0.17, 0.115, 0.025, l, k * 0.42).box(k * 0.118, 0.112, 0.262, 0.185, 0.018, 0.03, c, k * 0.42).box(k * 0.235, 0.07, 0.1, 0.014, 0.022, 0.3, c, k * 0.12); g.box(0, 0.075, 0.295, 0.07, 0.02, 0.02, c); };
  const santa = (y = 0.235, k = 1) => { g.ring(0, y, 0.02, 0.105 * k, 0.034 * k, '#fffaf2', Math.PI / 2 - 0.1, 0, 0, 16); g.cone(0, y, 0.015, 0.112 * k, 0.2 * k, '#c4142b', 12, -0.15); g.cone(0.035, y + 0.13 * k, -0.02, 0.055 * k, 0.16 * k, '#a80f24', 10, 0, 0, -1.0); g.ball(0.125 * k, y + 0.225 * k, -0.02, 0.042 * k, '#fffaf2', 8); };
  if (id === 'bow') { for (const k of [-1, 1]) s.ball(k * 0.092, -0.075, 0.47, 0.07, '#d3182f', 10, 1.3, 0.62, 0.95, 0.5, k * 0.3, 0); s.ball(0, -0.09, 0.47, 0.036, '#f2364e', 8); }
  else if (id === 'muffs') { wrapScarf('#2f6fb3', '#fff6ea'); g.ring(0, 0.0, 0, 0.29, 0.016, '#d7dee6', 0, 0, 0, 24, Math.PI); for (const k of [-1, 1]) g.ball(k * 0.285, -0.01, 0, 0.085, '#ff8fb0', 10, 0.6, 1, 1); }
  else if (id === 'agent') { shades('#0c0d10', '#15181d'); for (let i = 0; i < 7; i++) g.ball(0.27 + Math.sin(i * 1.6) * 0.012, 0.02 - i * 0.035, 0.02, 0.012, '#e9e4d8', 5); s.box(0, -0.16, 0.5, 0.05, 0.17, 0.02, '#141821', 0, -0.35).box(0, 0.0, 0.53, 0.07, 0.05, 0.03, '#141821'); }
  else if (id === 'beanie') { g.ball(0, 0.2, -0.05, 0.155, '#1f7a4d', 14, 1, 0.85, 1).ring(0, 0.205, -0.045, 0.158, 0.032, '#fff6ea', Math.PI / 2 + 0.2, 0, 0, 20).ball(0, 0.35, -0.08, 0.055, '#fff6ea', 8); wrapScarf('#1f7a4d', '#e6c04a'); }
  else if (id === 'guard') { g.cyl(0, 0.2, 0, 0.13, 0.14, 0.2, '#15120f', 14).ball(0, 0.4, 0, 0.142, '#15120f', 12, 1, 0.75, 1).box(0, 0.21, 0.132, 0.15, 0.022, 0.012, '#d9a933'); s.ring(0, 0.1, 0.42, 0.14, 0.036, '#c4142b', Math.PI / 2 - 0.95, 0, 0, 16); for (let i = 0; i < 3; i++) s.ball(0, -0.03 - i * 0.06, 0.52 - i * 0.02, 0.02, '#f2c14e', 6); }
  else if (id === 'alpine') { g.cyl(0, 0.215, 0, 0.2, 0.19, 0.022, '#2c5a3c', 18).cyl(0, 0.23, 0, 0.13, 0.09, 0.14, '#356b48', 14).cyl(0, 0.235, 0, 0.133, 0.128, 0.03, '#c4142b', 14).cone(0.12, 0.25, -0.02, 0.02, 0.26, '#f4e7d0', 5, -0.2, 0, -0.35); wrapScarf('#c4142b', '#f4e7d0'); }
  else if (id === 'beret') { g.ball(0.04, 0.25, 0, 0.17, '#b3122a', 16, 1.05, 0.34, 1, 0, 0, -0.18).cyl(0.045, 0.29, 0, 0.012, 0.008, 0.05, '#7d0c1c', 6); wrapScarf('#1d2a44', '#f6f1e6'); }
  else if (id === 'samba') { const c = ['#ffcf33', '#1fb567', '#2f8fe0', '#ff5a8a', '#ff8b2c']; for (let i = -4; i <= 4; i++) g.ball(i * 0.055, 0.36 - Math.abs(i) * 0.022, -0.06, 0.05, c[(i + 5) % 5], 8, 0.55, 2.7, 0.3, -0.2, 0, -i * 0.17); g.ring(0, 0.2, 0.0, 0.16, 0.022, '#ffcf33', Math.PI / 2 - 0.25, 0, 0, 18).ball(0, 0.235, 0.16, 0.034, '#ff5a8a', 8); }
  else if (id === 'surf') { shades('#ffcf33', '#1c3d5a'); santa(0.225, 0.95); g.box(0, -0.032, 0.318, 0.05, 0.02, 0.012, '#fdfdfd'); }
  else if (id === 'santa') { santa(0.215, 1.15); wrapScarf('#1f7a4d', '#fff6ea'); }
  if (g.mark) wear.add(mesh(g, gm)); if (s.mark) scarf.add(mesh(s, gm));
}
