// The tree and everything on it: needles, branches, ornaments, wreaths, trouble, and mice.
import { T, Geo, M, rgb, mix, lit as lit0, lit2 as lit20, glow, mesh as mesh0, shiny, dots, prim, canvasTex, clock, thin, thinned } from './gfx.js';
import { TAU, PHY, TYPES, clamp, lerp, rng, bough, nook } from './sim.js';
const GOLD = '#f2c14e', SNOW = ['#b4c9de', '#ffffff'], up = new T.Vector3(0, 1, 0);
const lit = thinned(lit0), lit2 = thinned(lit20), mesh = (g, m = lit) => mesh0(g, m);
const O = new T.Object3D(), HIDE = new T.Matrix4().makeScale(0, 0, 0), C = new T.Color();
export const gloss = shiny('gloss'), satin = shiny('satin'), glossHang = shiny('gloss', true), satinHang = shiny('satin', true);

// one fir bough lying along +z, length 1: a soft body with a jagged fringe
function boughInto(g, m, pal, frost) {
  const d = rgb(pal[0]), l = rgb(pal[1]), tip = rgb(frost ? '#e9f3fb' : pal[2]);
  const col = z => (z < 0.72 ? mix(d, l, z / 0.72) : mix(l, tip, (z - 0.72) / 0.28 * (frost ? 0.9 : 0.7)));
  g.add(prim('bough', () => { const c = new T.ConeGeometry(0.2, 0.96, 6, 2); c.rotateX(Math.PI / 2); c.translate(0, 0, 0.48); c.scale(1, 0.62, 1); return c; }), m, (x, y, z) => col(z + (y > 0.05 ? 0.12 : -0.18)));
  const v = new T.Vector3(), P = (x, y, z) => { v.set(x, y, z).applyMatrix4(m); return [v.x, v.y, v.z]; };
  for (let k = 0; k < 7; k++) { const z = 0.04 + k * 0.125, L = 0.36 * (1 - k * 0.085); for (const s of [-1, 1]) g.tri(P(s * 0.05, 0.05, z), P(s * L, -0.05, z + 0.24), P(s * 0.05, 0.03, z + 0.13), s > 0 ? [col(z), col(Math.min(1, z + 0.35)), col(z + 0.1)] : [col(z), col(Math.min(1, z + 0.35)), col(z + 0.1)]); }
}

const WRAPS = [['#c4142b', GOLD], ['#1f7a4d', '#fff6ea'], ['#2f5fae', '#f7e9c8'], ['#f0e6d2', '#c4142b'], ['#7a2e8a', GOLD], ['#0f6e73', '#ffd9d0']];
// ---------- a limb: x runs along it, z = 0 is the line Emmy walks, y = 0 the top of the bark
const WOOD = {
  branch: { r: [0.23, 0.09], bark: ['#4a2f1c', '#9a6a40'], fr: 1 }, stout: { r: [0.31, 0.15], bark: ['#432a19', '#8f6038'], fr: 1.12 }, nap: { r: [0.3, 0.16], bark: ['#432a19', '#8f6038'], fr: 1.05 },
  spring: { r: [0.17, 0.06], bark: ['#5f8a1e', '#c6e64a'], fr: 0.9, pal: ['#4f8a1f', '#a5d63a', '#eeffa0'] }, ice: { r: [0.29, 0.14], bark: ['#5fb0e0', '#e4f8ff'], fr: 1, pal: ['#3f8fae', '#9fd8ee', '#ffffff'] },
  twig: { r: [0.15, 0.05], bark: ['#6f6255', '#c9bba6'], fr: 0.6, pal: ['#7a4f22', '#b8792f', '#e0a85a'] }, mover: { r: [0.24, 0.1], bark: ['#4a2f1c', '#9a6a40'], fr: 1 },
};
const hexMix = (a, b, k) => '#' + new T.Color(a).lerp(new T.Color(b), k).getHexString();
const QE = new T.Euler(0, 0, 0, 'YXZ'), QQ = new T.Quaternion();
// a frond that starts at x,y,z, points to `yaw` (0 = straight out at the audience, +-90 deg = along the limb) and droops by `dip`
const aim = (x, y, z, yaw, dip, len, wide = 1) => new T.Matrix4().compose(new T.Vector3(x, y, z), QQ.setFromEuler(QE.set(dip, yaw, 0)).clone(), new T.Vector3(len * wide, len, len));
function sweep(g, f, n, m, col) { // a tube through stations f(i / n) = [x, topY, z, radius]
  const p = [], ix = [], S = []; for (let i = 0; i <= n; i++) { const [x, y, z, q] = f(i / n); S.push([x, q]); for (let j = 0; j <= m; j++) { const a = j / m * TAU, k = q * (1 + 0.1 * Math.sin(i * 2.7 + j * 1.9) * (Math.cos(a) > 0.6 ? 0 : 1)); p.push(x, y - q + Math.cos(a) * k, z + Math.sin(a) * k * 1.12); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(p, 3)); b.setIndex(ix); b.computeVertexNormals(); let c = 0; g.add(b, M(), () => { const i = Math.floor(c / (m + 1)), j = c % (m + 1); c++; return col(i / n, Math.cos(j / m * TAU), i, j); });
}
function limb(g, p, rnd, def, lite) {
  const k = WOOD[p.kind] || WOOD.branch, w = p.w, s = p.tip || 1, frost = def.pal.frost && !k.pal, tr = def.pal.tree, pal = k.pal || [hexMix(tr[0], tr[1], 0.55), hexMix(tr[1], tr[2], 0.4), tr[2]];
  const top = u => bough(p, clamp(u, -1.15, 1.15) * w * s) - Math.max(0, u - 1.0) * 0.35, rad = u => Math.max(0.02, lerp(k.r[0], k.r[1], clamp((u + 1) / 2, 0, 1)) * (u > 1 ? 1 - (u - 1) * 2.6 : 1)), deep = u => (u > -0.82 ? 0.04 * Math.sin(u * 5 + p.id) : -Math.pow((-0.82 - u) / 0.5, 1.35) * 1.7);
  const lo = rgb(k.bark[0]), hi = rgb(k.bark[1]), snow = rgb(p.kind === 'ice' ? '#ffffff' : '#f6fbff'), snowy = def.pal.frost && p.kind !== 'spring' && p.kind !== 'twig';
  sweep(g, t => { const u = lerp(-1.34, 1.3, t); return [u * w * s, top(u), deep(u), rad(u)]; }, lite ? 9 : 15, 7, (t, c, i, j) => { const grain = 0.5 + 0.5 * Math.sin(i * 1.7 + j * 2.9 + p.id); return c > 0.85 && snowy && grain > 0.12 ? snow : mix(lo, hi, clamp(0.35 + c * 0.5 + grain * 0.22, 0, 1)); });
  if (snowy && !lite) for (let i = 0; i < w * 2.6; i++) { const u = lerp(-0.8, 0.9, rnd()); g.ball(u * w * s, top(u) - 0.045, deep(u) + (rnd() - 0.5) * 0.1, 0.13 + rnd() * 0.08, snow3, 6, 1.9, 0.5, 1.15); }
  // needles: feathered along both sides, hanging clear of the walking line
  const n = Math.max(3, Math.round(w * (lite ? 2.2 : 3.4) * (p.kind === 'twig' ? 0.45 : 1)));
  for (let i = 0; i < n; i++) {
    const u = lerp(-0.92, 1.02, (i + 0.25 + rnd() * 0.5) / n), x = u * w * s, y = top(u) - rad(u) * 1.25, z = deep(u), L = k.fr * lerp(1.45, 0.85, (u + 1) / 2) * (0.88 + rnd() * 0.24);
    boughInto(g, aim(x, y, z, s * (0.75 + rnd() * 0.4), 0.42 + rnd() * 0.25, L), pal, frost);
    if (i % 2 === 0 || lite) boughInto(g, aim(x, y - 0.05, z, s * (0.1 + rnd() * 0.5), 0.95 + rnd() * 0.25, L * 0.85), pal, frost);
    if (!lite && i % 2) boughInto(g, aim(x, y, z, s * (Math.PI - 0.95 - rnd() * 0.3), 0.12 + rnd() * 0.15, L * 1.05), pal, frost);
  }
  if (p.kind !== 'twig' || rnd() < 0.5) for (const [a, d, l] of [[1.5, 0.22, 1], [1.05, 0.42, 0.85], [2.05, 0.2, 0.8]]) boughInto(g, aim(w * s * 0.96, top(0.96) - rad(0.96), 0, s * a, p.kind === 'spring' ? d - 0.75 : d, l * k.fr), pal, frost);
  if (p.kind === 'ice') for (let i = 0; i < w * 4; i++) { const h = 0.25 + rnd() * 0.55, u = lerp(-0.8, 1.05, rnd()); g.cone(u * w * s, top(u) - rad(u) * 1.8 - h, deep(u) + rad(u) * 0.7, 0.075, h, ['#f0fbff', '#8fd0f2'], 5, Math.PI); }
  if (p.kind === 'twig') { for (let i = 0; i < 5; i++) { const u = lerp(-0.6, 0.9, i / 4); g.cone(u * w * s, top(u) - rad(u) - 0.1, 0, 0.045, 0.55 + rnd() * 0.3, k.bark, 5, 1.1 + rnd() * 0.9, s * (0.6 + rnd() * 0.5)); } for (const u of [-0.5, 0.18]) g.ring(u * w * s, top(u) - rad(u), 0, rad(u) * 0.98, 0.022, '#2c211a', 0, Math.PI / 2 + 0.25, 0, 9); }
  if (p.kind === 'nap') { // somebody knitted her a scarf for the branch
    const c = ['#c4142b', '#fff6ea']; sweep(g, t => { const u = lerp(-0.46, 0.46, t); return [u * w * s, top(u) + 0.07, 0, rad(u) + 0.1]; }, 12, 9, (t, q, i) => rgb(c[Math.floor(i / 1.5) % 2]));
    for (const [x, h, a] of [[-0.35, 1.0, 0.1], [-0.12, 0.75, -0.12]]) for (let i = 0; i < 5; i++) g.box(x + a * i * 0.16, -0.5 - (i + 1) * h / 5, 0.36, 0.24, h / 5, 0.07, c[i % 2], 0, 0, a);
    g.ball(0, 0.035, 0, 1, '#e8485c', 14, w * 0.4, 0.085, 0.42);
  }
}
const snow3 = ['#cfe0f0', '#ffffff'];
const flexOf = (p, x) => { const u = clamp((x * (p.tip || 1) / p.w + 1) / 2, 0, 1); return 0.15 + 0.85 * u * u; }; // the tip gives, the root does not
function shoot(g, q, def) { // the upright twigs she slaloms round
  const tr = def.pal.tree, pal = [hexMix(tr[0], tr[1], 0.7), hexMix(tr[1], tr[2], 0.6), tr[2]], x = q.x, y = q.y - q.p.y, l = q.side * 0.14; g.cyl(x, y - 0.12, 0, 0.06, 0.03, 0.72, ['#4a2f1c', '#9a6a40'], 6, 0, 0, l);
  for (let i = 0; i < 5; i++) boughInto(g, aim(x - l * (0.2 + i * 0.12), y + 0.14 + i * 0.11, 0, i * 2.4, -0.95, 0.46 - i * 0.04), pal, def.pal.frost); g.ball(x - l * 0.75, y + 0.72, 0, 0.07, '#e0203a', 7);
}

// things that ride around: one per country
const MOVERS = {
  drone(g) { g.box(0, -0.2, 0, 2.9, 0.2, 1.3, ['#9aa7b5', '#ffffff']).ball(0, -0.3, 0.2, 0.42, '#1c222b', 12, 1.2, 0.7, 1).ball(0, -0.34, 0.6, 0.13, '#e0162b', 8); for (const x of [-1, 1]) for (const z of [-1, 1]) g.cyl(x * 1.35, -0.3, z * 0.72, 0.06, 0.06, 0.3, '#1c222b', 6).cyl(x * 1.35, -0.34, z * 0.72, 0.5, 0.5, 0.03, '#5c6876', 14); },
  taxi(g) { g.box(0, -0.86, 0, 3, 0.55, 1.3, ['#d99a10', '#ffc928']).box(0, -0.34, 0, 2.3, 0.3, 1.2, '#20262e').box(0, -0.06, 0, 2.95, 0.07, 1.4, SNOW).box(0, -0.62, 0.66, 2.95, 0.09, 0.02, '#15171a'); for (const x of [-0.95, 0.95]) g.cyl(x, -1.05, 0.55, 0.27, 0.27, 0.25, '#15171a', 12, Math.PI / 2).cyl(x, -1.05, 0.66, 0.13, 0.13, 0.08, '#cfd6dd', 10, Math.PI / 2); g.box(1.5, -0.66, 0.4, 0.04, 0.16, 0.22, '#fff7c9').box(-1.5, -0.66, 0.4, 0.04, 0.16, 0.22, '#e0162b'); },
  bus(g) { g.box(0, -1.75, 0, 3.05, 1.68, 1.25, ['#a30f1d', '#d81e2c']).box(0, -0.07, 0, 3.12, 0.08, 1.35, SNOW); for (const y of [-0.62, -1.38]) for (let i = 0; i < 5; i++) g.box(-1.16 + i * 0.58, y, 0.63, 0.46, 0.36, 0.02, '#ffe9a8'); g.box(0, -0.93, 0.635, 2.9, 0.16, 0.02, '#fff6ea'); for (const x of [-0.95, 0.95]) g.cyl(x, -1.98, 0.5, 0.28, 0.28, 0.3, '#15171a', 12, Math.PI / 2); },
  sled(g) { g.box(0, -0.16, 0, 3, 0.16, 1.2, ['#b9793f', '#fff8ee']); for (const z of [-0.5, 0.5]) { g.box(0, -0.62, z, 2.9, 0.08, 0.09, '#c4142b').ring(1.45, -0.35, z, 0.24, 0.045, '#c4142b', 0, 0, -1.6, 14, 3.4); for (const x of [-0.9, 0, 0.9]) g.box(x, -0.56, z, 0.08, 0.42, 0.08, '#8a5427'); } },
  balloon(g) { g.box(0, -0.12, 0, 2.9, 0.12, 1.25, SNOW).box(0, -0.62, 0, 2.5, 0.5, 1.05, ['#8a5a2c', '#c98f4c']); for (let i = 0; i < 5; i++) g.ball(-1.1 + i * 0.55, -0.2, 0.6, 0.18, i % 2 ? GOLD : '#7a1f4a', 8, 1.3, 0.7, 0.5); for (const x of [-1.35, 1.35]) g.cyl(x, -0.1, -0.5, 0.03, 0.03, 2.5, '#caa24a', 4); for (const x of [-1.35, 1.35]) g.ball(x, 2.9, -0.5, 0.72, (a, b) => rgb(Math.floor((Math.atan2(a, 0.5) + 4) * 3) % 2 ? '#7a1f4a' : '#f3d9a0'), 12, 1, 1.15, 1); },
  gondola(g) { g.box(0, -0.12, 0, 3, 0.12, 1.3, SNOW).box(0, -1.3, 0, 2.7, 0.2, 1.2, '#e2b22a').box(0, -1.1, 0, 2.6, 0.98, 1.1, '#ffcf33').box(0, -0.9, 0.56, 2.3, 0.55, 0.02, '#1d5b86').cyl(0, 0, -0.75, 0.04, 0.04, 3, '#555', 4); },
  surf(g) { g.ball(0, -0.1, 0, 1, (x, y, z) => (Math.abs(z) < 0.12 ? rgb('#ff5a4e') : y > 0 ? rgb('#fffdf5') : rgb('#28b5c4')), 20, 1.75, 0.12, 0.62).cone(-1.2, -0.62, 0, 0.16, 0.5, '#ff5a4e', 5, Math.PI); for (let i = 0; i < 6; i++) g.ball(-1.3 + i * 0.52, -0.42, 0.1 * (i % 2), 0.36, i % 2 ? '#e9fbff' : '#8fe3ee', 8, 1.1, 0.6, 1); },
  sleigh(g) { g.box(0, -0.12, 0, 2.9, 0.12, 1.25, SNOW).box(0, -0.86, 0, 2.6, 0.76, 1.1, ['#8d0f20', '#c4142b']).ring(1.35, -0.42, 0.5, 0.42, 0.07, GOLD, 0, 0, -1.7, 18, 4).ring(-1.35, -0.42, 0.5, 0.42, 0.07, GOLD, 0, 0, 1.4, 18, 4); for (const z of [-0.5, 0.5]) g.box(0, -1.2, z, 3, 0.08, 0.09, GOLD); for (let i = 0; i < 5; i++) g.ball(-1 + i * 0.5, -0.4, 0.58, 0.07, GOLD, 6); },
};

function ornGeo(type, def) { // each about 0.35 across, hanging from y = +0.4
  const g = new Geo(), hook = () => g.box(0, 0.36, 0, 0.014, 0.3, 0.014, '#d9c48a'), cap = (y = 0.3) => g.cyl(0, y, 0, 0.09, 0.08, 0.09, '#fff3cf', 8).ring(0, y + 0.12, 0, 0.045, 0.012, '#fff3cf', 0, 0, 0, 8);
  if (type === 'bauble') { g.ball(0, 0, 0, 0.33, '#ffffff', 16); cap(); hook(); }
  else if (type === 'stripe') { g.ball(0, 0.02, 0, 0.27, (x, y) => (Math.sin(y * 11) > 0.1 ? rgb('#ffffff') : rgb('#8b8b8b')), 16, 1, 1.45, 1).cone(0, -0.6, 0, 0.05, 0.25, '#ffffff', 6, Math.PI); cap(0.38); hook(); }
  else if (type === 'bell') { g.add(new T.LatheGeometry([[0.02, 0.28], [0.13, 0.25], [0.18, 0.1], [0.21, -0.1], [0.32, -0.24], [0.3, -0.27]].map(p => new T.Vector2(...p)).reverse(), 16), M(), GOLD).ball(0, -0.27, 0, 0.08, '#b07c1c', 8); for (const s of [-1, 1]) g.ball(s * 0.12, 0.3, 0.05, 0.11, '#e0203a', 8, 1.2, 0.7, 0.6, 0, 0, s * 0.4); hook(); }
  else if (type === 'cane') { const c = new T.CatmullRomCurve3([[-0.02, -0.5], [-0.02, -0.1], [-0.02, 0.22], [0.08, 0.42], [0.24, 0.4], [0.3, 0.24]].map(p => new T.Vector3(p[0], p[1], 0))), tg = new T.TubeGeometry(c, 30, 0.075, 7), uv = tg.attributes.uv; let i = 0; g.add(tg, M(), () => { const u = uv.getX(i), v = uv.getY(i); i++; return rgb(((u * 9 + v) % 1) < 0.5 ? '#e0162b' : '#fffaf2'); }); }
  else if (type === 'flake') { for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; g.box(0, -0.4, 0, 0.055, 0.8, 0.05, '#e6f6ff', 0, 0, a); for (const s of [-1, 1]) for (const q of [-1, 1]) g.box(-Math.sin(a) * 0.27 * s, Math.cos(a) * 0.27 * s - 0.1, 0, 0.04, 0.2, 0.05, '#bfe6ff', 0, 0, a + q * 0.8); } hook(); }
  else if (type === 'ginger') { const b = '#b5702f'; g.ball(0, 0.24, 0, 0.19, b, 12, 1, 1, 0.4).ball(0, -0.05, 0, 0.21, b, 12, 0.95, 1.15, 0.36); for (const s of [-1, 1]) { g.ball(s * 0.24, 0.02, 0, 0.1, b, 8, 1.6, 0.9, 0.7, 0, 0, s * 0.35).ball(s * 0.11, -0.32, 0, 0.11, b, 8, 0.9, 1.5, 0.7).box(s * 0.33, -0.02, 0.05, 0.03, 0.13, 0.05, '#fffaf2', 0, 0, s * 0.3).ball(s * 0.07, 0.28, 0.075, 0.025, '#fffaf2', 6); } for (let k = 0; k < 2; k++) g.ball(0, 0.04 - k * 0.13, 0.08, 0.035, k ? '#1f9d55' : '#e0162b', 6); g.ball(0, 0.19, 0.075, 0.03, '#fffaf2', 6, 2.2, 0.6, 0.6); hook(); }
  else if (type === 'fish') { g.ball(0, 0, 0, 0.28, (x, y) => mix(rgb('#ff7a2b'), rgb('#ffd166'), clamp(y + 0.4, 0, 1)), 14, 1.3, 0.8, 0.45); g.cone(-0.42, -0.17, 0, 0.19, 0.3, '#e0485c', 6, 0, 0, -Math.PI / 2).ball(0.2, 0.06, 0.1, 0.05, '#ffffff', 6).ball(0.215, 0.065, 0.13, 0.025, '#111', 6).cone(0, 0.16, 0, 0.09, 0.18, '#e0485c', 5); hook(); }
  else if (type === 'mouse') { g.ball(0, -0.02, 0, 0.23, '#a9b2c0', 12, 1.35, 0.85, 0.8).ball(0.3, 0.0, 0, 0.12, '#a9b2c0', 8, 1.2, 0.9, 0.9).ball(0.42, 0, 0, 0.035, '#ff8fb0', 6); for (const z of [-1, 1]) g.ball(0.2, 0.17, z * 0.1, 0.1, '#ffb7cb', 8, 0.4, 1, 1).ball(0.34, 0.07, z * 0.08, 0.025, '#111', 5); g.ring(-0.42, 0.04, 0, 0.13, 0.018, '#ff8fb0', 0, 0, 0.6, 12, 4); hook(); }
  else if (type === 'gold') { for (let k = 0; k < 5; k++) { const a = k * TAU / 5; g.cone(Math.sin(a) * 0.2, Math.cos(a) * 0.2 - 0.17, 0, 0.13, 0.34, '#ffd24a', 5, 0, 0, -a); } g.ball(0, 0, 0, 0.17, '#ffe08a', 10, 1, 1, 0.8); hook(); }
  else if (type === 'catnip') { g.ball(0, 0.1, 0, 0.15, (x, y) => rgb(Math.sin(y * 14) > 0 ? '#1f9d55' : '#fffaf2'), 12, 1, 2, 0.9).ball(0.12, -0.2, 0, 0.16, '#1f9d55', 10, 1.4, 0.9, 0.9).cyl(0, 0.32, 0, 0.18, 0.18, 0.12, '#fffaf2', 10).ball(0, 0.5, 0, 0.09, '#6fe08a', 6, 0.6, 1.3, 0.3); hook(); }
  else if (type === 'pickle') { g.ball(0, 0, 0, 0.21, (x, y, z) => mix(rgb('#2f7a1f'), rgb('#7cc242'), clamp(0.5 + Math.sin(x * 14 + y * 9) * 0.4, 0, 1)), 14, 1, 2.05, 1, 0, 0, 0.25); for (let i = 0; i < 14; i++) { const a = i * 2.4, y = -0.32 + i * 0.05, r = 0.2 * Math.sqrt(1 - (y / 0.44) ** 2); g.ball(Math.sin(a) * r - y * 0.25, y, Math.cos(a) * r, 0.035, '#a5dc62', 5); } cap(0.4); hook(); }
  else if (type === 'special') {
    const S = {
      photo() { g.box(0, -0.3, 0, 0.56, 0.62, 0.05, GOLD).box(0, -0.23, 0.028, 0.42, 0.48, 0.01, '#8fc7e8').ball(0, 0.02, 0.04, 0.1, '#94897a', 8, 1, 1, 0.3); for (const s of [-1, 1]) g.cone(s * 0.07, 0.07, 0.04, 0.04, 0.13, '#94897a', 4); g.ball(0, -0.18, 0.035, 0.14, '#c4142b', 8, 1.1, 0.6, 0.2); },
      pretzel() { for (const s of [-1, 1]) g.ring(s * 0.15, 0.02, 0, 0.17, 0.06, '#a8622a', 0, 0, 0, 16); g.ring(0, -0.12, 0, 0.24, 0.06, '#b8702f', 0, 0, Math.PI, 16, Math.PI); for (let i = 0; i < 9; i++) g.ball(Math.sin(i * 2.2) * 0.26, Math.cos(i * 1.7) * 0.18, 0.07, 0.02, '#fffaf2', 4); },
      eagle() { g.ball(0, 0, 0, 0.17, GOLD, 10, 0.9, 1.5, 0.8).ball(0, 0.27, 0.04, 0.1, '#fffaf2', 8).cone(0, 0.2, 0.15, 0.04, 0.12, '#ffb020', 5, 1.6); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.ball(s * (0.2 + i * 0.09), 0.1 + i * 0.02 - i * i * 0.02, 0, 0.1, GOLD, 6, 0.7, 1.7, 0.35, 0, 0, s * (0.3 + i * 0.2)); },
      taxi() { g.box(0, -0.16, 0, 0.7, 0.2, 0.3, '#ffc928').box(-0.02, 0.04, 0, 0.42, 0.17, 0.27, '#ffc928').box(-0.02, 0.06, 0, 0.36, 0.12, 0.28, '#20262e').box(0, 0.21, 0, 0.14, 0.06, 0.1, '#fffaf2'); for (const x of [-0.2, 0.2]) g.cyl(x, -0.24, 0, 0.09, 0.09, 0.32, '#15171a', 10, Math.PI / 2); },
      teacup() { g.cyl(0, -0.16, 0, 0.15, 0.27, 0.32, '#fffaf2', 16).cyl(0, 0.14, 0, 0.25, 0.25, 0.02, '#8a4b1e', 14).ring(0.3, 0, 0, 0.1, 0.03, '#fffaf2', 0, 0, 0, 12).cyl(0, -0.22, 0, 0.3, 0.34, 0.04, '#dbe8f5', 16).ring(0, 0.1, 0, 0.265, 0.018, '#2f6fb3', Math.PI / 2, 0, 0, 18); },
      heart() { for (const s of [-1, 1]) g.ball(s * 0.13, 0.1, 0, 0.19, '#9a5a24', 12, 1, 1, 0.45); g.cone(0, -0.4, 0, 0.3, 0.44, '#9a5a24', 14, Math.PI).ring(0, 0.02, 0.09, 0.17, 0.018, '#fffaf2', 0, 0, 0, 14).ball(0, 0.02, 0.1, 0.06, '#e0162b', 8); },
      croissant() { for (let i = -3; i <= 3; i++) g.ball(i * 0.11, 0.1 - i * i * 0.032, 0, 0.17 - Math.abs(i) * 0.028, i % 2 ? '#d18a35' : '#e8a94c', 9, 0.75, 1, 0.9, 0, 0, -i * 0.25); },
      fruit() { g.ball(0, -0.06, 0, 0.23, (x, y, z) => rgb(Math.sin(x * 16) * Math.sin(y * 16) > 0 ? '#ffcf33' : '#e39a1c'), 14, 1, 1.35, 1); for (let i = 0; i < 6; i++) g.cone(Math.sin(i) * 0.05, 0.2, Math.cos(i) * 0.05, 0.05, 0.3, '#1fa35a', 4, Math.cos(i) * 0.4, 0, -Math.sin(i) * 0.4); },
      thong() { g.ball(0, 0, 0, 0.2, '#28b5c4', 14, 0.95, 2, 0.3).ball(0, 0, 0.03, 0.19, '#ffd24a', 14, 0.85, 1.9, 0.28); for (const s of [-1, 1]) g.box(s * 0.08, 0.02, 0.09, 0.035, 0.26, 0.04, '#ff5a8a', 0, 0, s * 0.5); },
      sleigh() { g.box(0, -0.12, 0, 0.5, 0.22, 0.3, '#c4142b').box(-0.22, 0.05, 0, 0.09, 0.22, 0.3, '#c4142b').ball(0, 0.16, 0, 0.17, '#8a5a2c', 8); for (const z of [-0.14, 0.14]) g.box(0, -0.24, z, 0.7, 0.04, 0.04, GOLD).ring(0.32, -0.12, z, 0.1, 0.025, GOLD, 0, 0, -1.6, 10, 3.2); },
    }; S[def.special](); hook();
  }
  return g.build();
}
const SHINY = new Set(['bauble', 'stripe', 'bell', 'gold', 'pickle']);
const SOFT = new Set(['cane', 'ginger', 'fish', 'mouse', 'special', 'catnip', 'pickle']);
export const isGlass = t => !SOFT.has(t);

export function makeStar(def) {
  const g = new Geo(), n = def.id === 'rockefeller' ? 14 : 5, grp = new T.Group();
  if (n === 5) { for (let k = 0; k < 5; k++) { const a = k * TAU / 5; g.cone(Math.sin(a) * 0.52, Math.cos(a) * 0.52 - 0.47, 0, 0.36, 0.95, ['#ffc02e', '#fff0a8'], 4, 0, 0, -a); } g.ball(0, 0, 0, 0.42, '#ffd75e', 12, 1, 1, 0.7); }
  else { for (let k = 0; k < 26; k++) { const y = 1 - (k + 0.5) / 13, a = k * 2.4, r = Math.sqrt(1 - y * y), d = new T.Vector3(Math.sin(a) * r, y, Math.cos(a) * r), q = new T.Quaternion().setFromUnitVectors(up, d); g.add(prim('spike', () => { const c = new T.ConeGeometry(0.15, 1, 5); c.translate(0, 0.5, 0); return c; }), new T.Matrix4().compose(d.clone().multiplyScalar(0.2), q, new T.Vector3(1, k % 3 ? 0.85 : 1.25, 1)), ['#fff3c4', '#ffffff']); } g.ball(0, 0, 0, 0.36, '#ffe9a8', 12); }
  const m = mesh(g, gloss), lift = new T.Mesh(m.geometry, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.38, blending: T.AdditiveBlending, depthWrite: false })); grp.add(m, lift); return grp; // lit from within
}

// the biggest present in the world, after Emmy has opened it
export function makeBox() {
  const g = new Geo(), W = 1.05, h = 0.86, c = ['#a01224', '#d3223a'], gold = ['#e0a020', '#ffd75e'], card = '#c99a62';
  g.box(0, -0.08, 0, W * 2, 0.08, W * 2, card);
  for (let k = 0; k < 4; k++) g.at(0, 0, 0, k * Math.PI / 2, 1, () => { g.box(0, 0, W, W * 2, h, 0.07, c).box(0, 0, W + 0.02, 0.36, h + 0.01, 0.07, gold).box(0, 0.02, W - 0.05, W * 1.94, h - 0.02, 0.04, card); g.at(0, h, W, 0, 1, () => g.box(0, -0.02, 0.3, W * 1.9, 0.05, 0.62, card, 0, 0.62)); });
  g.at(1.9, -0.75, 0.5, 0.5, 1, () => { g.box(0, 0, 0, 2.3, 0.4, 2.3, c, 0, 0, 0.42).box(0, 0.01, 0, 0.4, 0.42, 2.32, gold, 0, 0, 0.42); for (const s of [-1, 1]) g.ball(s * 0.3 - 0.12, 0.62, 0, 0.32, gold, 12, 1.2, 0.7, 0.8, 0, 0, s * 0.5); });
  const G = new T.Group(); G.add(mesh(g, lit)); return G;
}

export function makeTree(sim, def, lowEnd) {
  const G = new T.Group(), R = sim.R, H = sim.H, rnd = rng(def.seed * 7 + 1), pal = def.pal, anim = [];
  const Rv = y => (y <= H ? R(y) : Math.max(0.1, lerp(R(H) - 0.5, 0.1, (y - H) / 2)));
  // ---- needles: thousands of boughs, one draw call
  const bg = new Geo(); boughInto(bg, M(), pal.tree, pal.frost); const spots = [];
  const step = lowEnd ? 1.05 : 0.86;
  for (let y = 0.7; y < H + 1.5; y += step * (y > H ? 0.55 : 1)) { const tier = ((y / 2.6) % 1), r = Rv(y) * (1 - 0.05 * tier) - 0.12, n = Math.ceil(TAU * r / (lowEnd ? 1.05 : 0.84)); for (let i = 0; i < n; i++) spots.push([y + (rnd() - 0.5) * 0.45, (i + rnd() * 0.8) / n * TAU, r - rnd() * 0.35]); }
  const uCat = { value: new T.Vector4(0, -99, 0, 0) }; // needles part around Emmy
  const PART = 'vec4 mvPosition = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n mvPosition = instanceMatrix * mvPosition;\n#endif\n vec3 pd = mvPosition.xyz - uCat.xyz; float pl = length(pd) + 0.001; mvPosition.xyz += pd / pl * smoothstep(1.35, 0.25, pl) * uCat.w * PK;\n mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;';
  const folMat = lit2.clone(); folMat.onBeforeCompile = s => { thin(s, true, true); s.uniforms.uCat = uCat; s.vertexShader = 'uniform vec4 uCat;\n' + s.vertexShader.replace('#include <project_vertex>', PART.replace('PK', '1.0')); }; folMat.customProgramCacheKey = () => 'fol';
  const fol = new T.InstancedMesh(bg.build(), folMat, spots.length);
  spots.forEach(([y, a, r], i) => { const L = Math.min(2.1, r * 0.85 + 0.35) * (0.85 + rnd() * 0.3), droop = def.flip && y < H * 0.8 ? -0.35 - rnd() * 0.35 : 0.42 + rnd() * 0.3, c = Math.cos(droop) * L; O.position.set(Math.sin(a) * (r - c), y + Math.sin(droop) * L * 0.5, Math.cos(a) * (r - c)); O.rotation.set(droop, a, 0, 'YXZ'); O.scale.set(L * 0.95, L, L); O.updateMatrix(); fol.setMatrixAt(i, O.matrix); const s = 0.6 + rnd() * 0.36; fol.setColorAt(i, C.setRGB(s, s, s * (0.92 + rnd() * 0.16))); });
  O.rotation.order = 'XYZ'; O.scale.set(1, 1, 1); fol.frustumCulled = false; G.add(fol);
  const core = new Geo(), rows = []; for (let i = 0; i <= 24; i++) { const y = lerp(0.2, H + 1.4, i / 24); rows.push(new T.Vector2(Math.max(0.05, Rv(y) - 1.15 - nook(Rv(y))), y)); }
  core.add(new T.LatheGeometry(rows, 26), M(), mixHex(pal.tree[0], 0.55)); core.cyl(0, -0.2, 0, 1.0, 0.8, 1.4, '#4a2f1c', 12); if (!def.flip) core.cyl(0, 0, 0, R(0) * 0.62, R(0) * 0.58, 0.14, '#b3122a', 28).ring(0, 0.1, 0, R(0) * 0.6, 0.16, '#fff6ea', Math.PI / 2, 0, 0, 40);
  G.add(mesh(core, lit2));

  // ---- branches she can stand on, all in one mesh; the shader dips whichever one she lands on
  const pg = new Geo(), lights = [], bulb = pal.lights;
  const uSag = { value: new T.Vector4(-1, 0, -1, 0) };
  const riders = [], bigs = [];
  for (const p of sim.pads) {
    pg.pid = p.id; const r = R(p.y) + PHY.off - (p.in || 0), k = pg.mark;
    if (p.kind === 'ground') continue;
    if (p.kind === 'track' || p.kind === 'crown') {
      const c = p.kind === 'crown', n = Math.round(TAU * r / 1.55);
      for (let i = 0; i < n; i++) { const k0 = pg.mark; limb(pg, { id: i, kind: 'branch', w: 1.2, tip: 1, bow: 0.03, droop: 0.02 }, rnd, def, true); pg.bend(k0, r, i / n * TAU, p.y); } // a whorl of boughs, tip over root, all the way round
      if (!c) { for (let i = 0; i < r * 5; i++) { const a = i / Math.ceil(r * 5) * TAU; pg.box(Math.sin(a) * r, p.y - 0.13, Math.cos(a) * r, 0.16, 0.08, 1.1, '#7a4a26', a); } for (const d of [-0.4, 0.4]) pg.ring(0, p.y - 0.02, 0, r + d, 0.04, '#d9a933', Math.PI / 2, 0, 0, 72); }
      for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; lights.push([Math.sin(a) * (r + 0.45), p.y - 0.42, Math.cos(a) * (r + 0.45), c ? '#ffd98a' : bulb[i % bulb.length], 0.5]); }
      continue;
    }
    if (p.mv === 'orbit') { // the train
      const cars = [0, 1, 2].map(i => { const g = new Geo(), m = new T.Group(), col = ['#c4142b', '#1f7a4d', '#2f5fae'][i]; g.box(0, -0.78, 0, 1.75, 0.66, 1.15, col).box(0, -0.12, 0, 1.85, 0.12, 1.25, SNOW).box(0, -0.5, 0.585, 1.4, 0.2, 0.02, GOLD); for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) g.cyl(x, -0.98, z, 0.22, 0.22, 0.14, '#20262e', 10, Math.PI / 2).cyl(x, -0.95, z * 1.16, 0.09, 0.09, 0.08, GOLD, 8, Math.PI / 2); if (i === 0) g.cyl(0.95, -0.72, 0, 0.36, 0.36, 0.7, '#20262e', 14, 0, 0, Math.PI / 2).ball(1.35, -0.38, 0, 0.13, '#fff3b0', 8).cyl(1.0, -0.05, 0, 0.1, 0.17, 0.32, '#20262e', 10); m.add(mesh(g)); G.add(m); return m; });
      riders.push({ p, cars }); continue;
    }
    if (p.mv) { const g = new Geo(), v = new Geo(), m = new T.Group(); limb(g, p, rnd, def); for (const x of [-0.55, 0.55]) g.cyl(x, -1.05, 0.2, 0.025, 0.025, 1.0, '#e0203a', 5); g.ball(0, -0.3, 0.32, 0.15, '#e0203a', 8, 1.5, 0.8, 0.7); (MOVERS[def.mover] || MOVERS.sled)(v); const vm = mesh(v, lit2); vm.scale.setScalar(0.56); vm.position.set(0, -1.02, 0.2); m.add(mesh(g, lit2), vm); G.add(m); riders.push({ p, m, vm }); continue; }
    if (p.kind === 'twig') { const m = new T.Group(), g = new Geo(); limb(g, p, rnd, def); m.add(mesh(g, lit2)); G.add(m); bigs.push({ p, m }); continue; }
    limb(pg, p, rnd, def); for (const q of sim.sprigs) if (q.p === p) shoot(pg, q, def);
    if (p.kind === 'stout' && p.id % 2) { const [a, b] = WRAPS[Math.floor(rnd() * WRAPS.length)], x = p.w * 0.62 * p.tip; pg.box(x, -1.0, 0.18, 0.5, 0.42, 0.42, a).box(x, -1.0, 0.18, 0.51, 0.43, 0.09, b).box(x, -1.0, 0.18, 0.09, 0.43, 0.43, b).cyl(x, -0.6, 0.18, 0.015, 0.015, 0.45, b, 4); for (const q of [-1, 1]) pg.ball(x + q * 0.09, -0.54, 0.18, 0.09, b, 6, 1.2, 0.7, 0.6); }
    for (let i = k; i < pg.mark; i++) pg.k[i] = p.id + 0.95 * flexOf(p, pg.p[i * 3]); pg.bend(k, r, p.th, p.y);
    const n = Math.round(p.w * 4.6), kr = (WOOD[p.kind] || WOOD.branch).r; for (let i = 0; i <= n; i++) { const x = lerp(-p.w, p.w, i / n) * 0.96, a = p.th + x / r, v = i * 1.25, rr = lerp(kr[0], kr[1], (x * p.tip / p.w + 1) / 2) + 0.05, q = r + Math.abs(Math.cos(v)) * rr; lights.push([Math.sin(a) * q, p.y + bough(p, x) - rr + Math.sin(v) * rr * 0.75, Math.cos(a) * q, p.main ? '#ffd98a' : bulb[i % bulb.length], p.main ? 0.42 : 0.34]); } // fairy lights wound round the wood
  }
  const sagMat = lit2.clone(); sagMat.onBeforeCompile = s => { thin(s); s.uniforms.uSag = uSag; s.uniforms.uCat = uCat; s.vertexShader = 'attribute float pid; uniform vec4 uSag, uCat;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float pi_ = floor(pid + 0.001), pw = (pid - pi_) / 0.95; if (abs(pi_ - uSag.x) < 0.5) transformed.y -= uSag.y * pw; else if (abs(pi_ - uSag.z) < 0.5) transformed.y -= uSag.w * pw;').replace('#include <project_vertex>', PART.replace('PK', '0.22')); }; sagMat.customProgramCacheKey = () => 'limb';
  // Gold studs mark both tips of fixed, landable boughs.
  for(const p of sim.pads) if(!p.ring && !p.mv && p.kind!=='twig'){
    for(const side of [-1,1]) {
      const r=R(p.y)+PHY.off-(p.in||0)+.1, x=side*p.w*.87, a=p.th+x/r;
      lights.push([Math.sin(a)*r,p.y+bough(p,x)+.09,Math.cos(a)*r,p.kind==='spring'?'#baff63':'#ffcf5a',.48]);
    }
  }
  const padMesh = mesh(pg.build(true), sagMat); padMesh.frustumCulled = false; G.add(padMesh);

  // ---- fairy lights
  const strings = def.flip ? 5 : 6, per = Math.round(H * (lowEnd ? 5 : 8)), wire = [];
  for (let s = 0; s < strings; s++) for (let i = 0; i < per; i++) { const y = lerp(0.8, H + 1.6, i / per), a = s / strings * TAU + y * 0.42, r = Rv(y) + 0.06 + Math.sin(i * 1.9) * 0.08 - (s % 3 === 2 ? nook(Rv(y)) * 0.9 : 0), /* some strings run through the inside */ yy = y + Math.sin(i * 0.8) * 0.15; lights.push([Math.sin(a) * r, yy, Math.cos(a) * r, bulb[(i + s) % bulb.length], 0.4 + rnd() * 0.12]); }
  const lamp = dots(lights, { twinkle: 0.55 }); G.add(lamp);

  // ---- ornaments
  const orn = {}, need = {}; for (const o of sim.orns) (need[o.type] = need[o.type] || []).push(o);
  const colA = pal.balls.map(h => new T.Color(h));
  for (const t of TYPES) if (need[t]) {
    const m = new T.InstancedMesh(ornGeo(t, def), SHINY.has(t) ? glossHang : satinHang, need[t].length); m.frustumCulled = false; orn[t] = m; G.add(m);
    need[t].forEach((o, i) => { o.i = i; o.rot = (rnd() - 0.5) * 0.8; O.position.set(o.x, o.y, o.z); O.rotation.set(0, o.th + o.rot * (t === 'bauble' ? 1 : 0.6), 0); O.scale.setScalar(t === 'pickle' || t === 'gold' ? 1.25 : t === 'bauble' ? 0.95 + rnd() * 0.35 : 1.12); O.updateMatrix(); m.setMatrixAt(i, O.matrix); if (t === 'bauble' || t === 'stripe') m.setColorAt(i, colA[o.c % colA.length]); });
  }
  // ---- wreaths
  const wreaths = sim.wreaths.map(w => { const g = new Geo(); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; boughInto(g, M(Math.sin(a) * 1.0, Math.cos(a) * 1.0, 0, -0.25 + (i % 3) * 0.3, 0, 0, 0.62).multiply(M(0, 0, 0, 0, Math.PI / 2 * (i % 2 ? 1 : -1), 0)), ['#14532f', '#2f8f4f', '#7fd08a'], false); if (i % 3 === 0) g.ball(Math.sin(a) * 1.02, Math.cos(a) * 1.02, 0.24, 0.1, '#e0162b', 6); } for (const s of [-1, 1]) g.ball(s * 0.28, -1.05, 0.28, 0.26, '#e0162b', 8, 1.2, 0.7, 0.4, 0, 0, s * 0.4); const m = mesh(g, lit2), r = R(w.y) + PHY.off; m.position.set(Math.sin(w.th) * r, w.y, Math.cos(w.th) * r); m.rotation.y = w.th; const halo = dots(Array.from({ length: 14 }, (_, i) => [Math.sin(i / 14 * TAU) * 1.02, Math.cos(i / 14 * TAU) * 1.02, 0.35, '#ffe08a', 0.6])); m.add(halo); G.add(m); return { w, m }; });
  // ---- star
  const star = makeStar(def), rays = new T.Mesh(new T.PlaneGeometry(9, 9), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, map: canvasTex(256, 256, g => { const q = g.createRadialGradient(128, 128, 4, 128, 128, 126); q.addColorStop(0, 'rgba(255,236,170,.95)'); q.addColorStop(0.16, 'rgba(255,205,96,.42)'); q.addColorStop(1, 'rgba(255,180,60,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); g.translate(128, 128); for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.fillStyle = 'rgba(255,236,180,.16)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-7, 124); g.lineTo(7, 124); g.fill(); } }) })); star.position.set(0, H + 2.7, 0); star.scale.setScalar(1.25); G.add(star, rays);

  // ---- trouble
  const birds = sim.haz.filter(h => h.kind === 'bird'), nuts = sim.haz.filter(h => h.kind === 'nut'), ices = sim.haz.filter(h => h.kind === 'icicle');
  let bm, wm; if (birds.length) {
    const c = { pigeon: ['#6f7a88', '#3f7f6a', '#f0a030'], dove: ['#f4f4f8', '#ffffff', '#f0a0a0'], toucan: ['#16181d', '#fff6ea', '#ff9a1f'], gull: ['#ffffff', '#ffffff', '#ffb52e'] }[def.bird] || ['#6f7a88', '#3f7f6a', '#f0a030'], g = new Geo(), k = def.bird === 'toucan';
    g.ball(0, 0, 0, 0.3, c[0], 12, 0.85, 0.85, 1.35).ball(0, 0.24, 0.32, 0.19, c[1], 10).cone(0, 0.12, k ? 0.72 : 0.56, k ? 0.13 : 0.06, k ? 0.6 : 0.2, c[2], 7, Math.PI / 2 + (k ? 0.2 : 0)).box(0, -0.02, -0.5, 0.3, 0.05, 0.4, c[0], 0, 0.2); for (const s of [-1, 1]) g.ball(s * 0.12, 0.3, 0.42, 0.065, '#fff', 7).ball(s * 0.135, 0.3, 0.47, 0.034, '#111', 6); if (def.bird !== 'gull') g.cone(0, 0.38, 0.28, 0.13, 0.26, '#c4142b', 8, -0.2).ball(0, 0.65, 0.23, 0.05, '#fff', 6);
    const wg = new Geo(); wg.ball(0.36, 0, 0, 0.36, (x) => (x > 0.5 && def.bird === 'gull' ? rgb('#5a6472') : rgb(c[0])), 8, 1, 0.1, 0.55); bm = new T.InstancedMesh(g.build(), lit, birds.length); wm = new T.InstancedMesh(wg.build(), lit2, birds.length * 2); bm.frustumCulled = wm.frustumCulled = false; G.add(bm, wm);
  }
  const nutM = nuts.map(h => { const m = new T.Group(), g = new Geo(), j = new Geo();
    g.box(-0.18, 0, 0, 0.26, 0.5, 0.32, '#1b2a55').box(0.18, 0, 0, 0.26, 0.5, 0.32, '#1b2a55').box(0, 0.48, 0, 0.76, 0.62, 0.44, '#c4142b').box(0, 0.72, 0.225, 0.5, 0.05, 0.02, GOLD).box(0, 0.58, 0.225, 0.5, 0.05, 0.02, GOLD).box(0, 1.32, 0, 0.56, 0.3, 0.44, '#f0c9a4').box(0, 1.6, 0, 0.6, 0.42, 0.48, '#15171a').box(0, 1.62, 0.245, 0.3, 0.16, 0.02, GOLD).box(0, 1.3, 0.235, 0.5, 0.08, 0.05, '#fffaf2').ball(0, 1.42, 0.25, 0.06, '#e58c7c', 6); for (const s of [-1, 1]) g.ball(s * 0.14, 1.52, 0.225, 0.055, '#fff', 7).ball(s * 0.13, 1.52, 0.262, 0.028, '#111', 6).box(s * 0.13, 1.57, 0.235, 0.16, 0.035, 0.03, '#2a1a12', 0, 0, s * -0.3).box(s * 0.48, 0.5, 0, 0.18, 0.55, 0.26, '#c4142b').ball(s * 0.48, 1.08, 0, 0.16, GOLD, 8, 1, 0.6, 1);
    j.box(0, -0.2, 0, 0.5, 0.2, 0.44, '#f0c9a4').box(0, -0.02, 0.17, 0.42, 0.07, 0.06, '#ffffff').box(0, -0.42, 0.18, 0.3, 0.26, 0.1, '#fffaf2'); const jaw = mesh(j); jaw.position.y = 1.3; m.add(mesh(g), jaw); m.scale.setScalar(0.82); G.add(m); return { h, m, jaw }; });
  const iceM = ices.map(h => { const g = new Geo(); g.cone(0, -1.25, 0, 0.2, 1.4, ['#eaffff', '#7cc7f0'], 7, Math.PI).cone(0.16, -0.65, 0, 0.1, 0.7, ['#eaffff', '#7cc7f0'], 6, Math.PI); const m = mesh(g, satin); G.add(m); return { h, m }; });
  // ---- the lob: whatever the humans are throwing this time
  const lobCol = { spray: '#7fd4ff', snowball: '#ffffff' }[def.haz?.lob?.skin] || '#fff', lobG = new Geo(); if (def.haz?.lob?.skin === 'spray') for (let i = 0; i < 7; i++) lobG.ball(Math.sin(i * 2.1) * 0.24, Math.cos(i * 1.7) * 0.24, Math.sin(i * 3.3) * 0.24, 0.13 + (i % 3) * 0.04, lobCol, 6); else lobG.ball(0, 0, 0, 0.36, ['#b9cfe6', lobCol], 10);
  const lob = mesh(lobG, satin); lob.visible = false; const aim = new T.Mesh(new T.RingGeometry(0.82, 1, 32), new T.MeshBasicMaterial({ color: '#ff3b4e', transparent: true, opacity: 0.9, depthTest: false, side: T.DoubleSide })); aim.renderOrder = 5; aim.visible = false; G.add(lob, aim);
  const dot = dots([[0, 0, 0, '#ff1a2a', 1.5, 0], [0, 0, 0, '#ff6a6a', 0.7, 0]], { twinkle: 0.2 }); dot.material.depthTest = false; dot.visible = false; G.add(dot);
  // ---- a mouse, dressed for the season
  const mg = new Geo(); mg.ball(0, 0.17, -0.02, 0.17, '#b8a894', 12, 0.95, 0.95, 1.4).ball(0, 0.24, 0.24, 0.115, '#c4b5a1', 10, 1, 0.95, 1.2).ball(0, 0.23, 0.385, 0.026, '#ff8fb0', 6).ball(0, 0.11, 0.05, 0.13, '#efe4d4', 8, 0.9, 0.7, 1.3); for (const s of [-1, 1]) mg.ball(s * 0.105, 0.36, 0.18, 0.09, '#f4b3bd', 9, 1, 1, 0.35).ball(s * 0.105, 0.36, 0.168, 0.1, '#a89682', 9, 1, 1, 0.3).ball(s * 0.06, 0.28, 0.33, 0.026, '#0d0c0c', 6).ball(s * 0.09, 0.03, 0.12, 0.04, '#f4b3bd', 5).ball(s * 0.09, 0.03, -0.14, 0.045, '#f4b3bd', 5); mg.cone(0, 0.33, 0.2, 0.075, 0.2, '#c4142b', 8, -0.3).ball(0, 0.53, 0.15, 0.034, '#fff', 6).ring(0, 0.345, 0.2, 0.072, 0.02, '#fff', Math.PI / 2 - 0.3, 0, 0, 10).ring(0, 0.16, -0.5, 0.24, 0.016, '#f4b3bd', 0, Math.PI / 2, 0.6, 14, 2.4);
  const mouse = mesh(mg); mouse.scale.setScalar(1.35); mouse.visible = false; G.add(mouse);
  // ---- guide paw, shadow
  const paw = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthTest: false, map: canvasTex(128, 128, g => { g.shadowColor = 'rgba(90,40,0,.55)'; g.shadowBlur = 8; g.fillStyle = '#ffd24a'; const e = (x, y, a, b, r) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); }; e(64, 82, 28, 23, 0); e(28, 56, 11, 15, -0.4); e(50, 35, 11, 16, -0.1); e(78, 35, 11, 16, 0.1); e(100, 56, 11, 15, 0.4); }) })); paw.scale.setScalar(0.85); paw.renderOrder = 6; G.add(paw);
  const shadow = new T.Mesh(new T.CircleGeometry(0.62, 20), new T.MeshBasicMaterial({ color: '#0a1424', transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); shadow.rotation.order = 'YXZ'; G.add(shadow);

  let pawPad = null, sag = 0, sagV = 0, cur = -1, dark = 1;
  const put = (m, th, y, r, ry = th) => { m.position.set(Math.sin(th) * r, y, Math.cos(th) * r); m.rotation.y = ry; };
  return {
    group: G, star, orn, lamp, rays, Rv,
    bump(p, v) { if (cur !== p.id) { uSag.value.z = cur; uSag.value.w = sag; cur = p.id; uSag.value.x = cur; sag = 0; } sagV += Math.min(v, 16) * 0.16; },
    dim(v) { dark = v; }, sagOf: p => p.id === cur ? sag * 0.8 : 0, part(x, y, z, k) { uCat.value.set(x, y + 0.55, z, k); },
    update(s, t, dt, cam) {
      const c = s.cat;
      sagV += (-sag * 190 - sagV * 11) * dt; sag += sagV * dt; uSag.value.y = sag; uSag.value.w *= Math.exp(-dt * 9); lamp.material.uniforms.uA.value = dark*(1+s.wave*.35);
      if(def.id==='rockefeller'){
        const dots=lamp.geometry.attributes.sz, heights=lamp.geometry.attributes.position;
        for(let i=0;i<dots.count;i++) dots.setX(i,.45+1.25*Math.max(0,Math.cos(heights.getY(i)*.6+t*5))**8);
        dots.needsUpdate=true;
      }
      for (const r of riders) if (r.m) { put(r.m, r.p.th, r.p.y - (cur === r.p.id ? sag * 0.4 : 0), R(r.p.y) + PHY.off); r.m.rotation.z = cur === r.p.id ? -sag * 0.12 * r.p.tip : 0; r.vm.rotation.z = Math.sin(t * 2.3 + r.p.id) * 0.12 - clamp(r.p.dth * 400, -0.25, 0.25); } else r.cars.forEach((m, i) => put(m, r.p.th + (1 - i) * 1.95 / (R(r.p.y) + 0.45), r.p.y, R(r.p.y) + PHY.off));
      for (const b of bigs) { const p = b.p, sh = p.t > 0 && !p.gone ? Math.sin(t * 60) * 0.05 * (1.2 - p.t) : 0; b.m.visible = !p.gone || p.fy > 0; put(b.m, p.th + sh * 0.3, p.gone ? p.fy : p.y - (cur === p.id ? sag * 0.4 : 0), R(p.y) + PHY.off + (p.gone ? (p.y - p.fy) * 0.12 : 0)); b.m.rotation.z = p.gone ? (p.y - p.fy) * 0.2 : sh * 2; }
      const touched = new Set(); for (const o of s.orns) { if (!o.restore && (o.done || (!o.s && !o.carried))) continue;
        const m = orn[o.type]; touched.add(m);
        if(o.carried || o.restore) {
          O.position.set(o.x,o.y,o.z);O.scale.setScalar(1);O.rotation.set(0,o.th,0);O.updateMatrix();
          m.setMatrixAt(o.i,O.matrix);o.restore=false;continue;
        }
        if (o.s === 2) { o.done = true; if (isGlass(o.type) || def.ground === 'water') { m.setMatrixAt(o.i, HIDE); continue; } O.position.set(o.x, 0.2, o.z); O.rotation.set(Math.PI / 2, 0, o.spin); }
        else { O.position.set(o.x, o.y, o.z); O.rotation.set(o.t * o.spin, o.th, o.t * o.spin * 0.7); }
        O.scale.setScalar(1.15); O.updateMatrix(); m.setMatrixAt(o.i, O.matrix); }
      touched.forEach(m => { m.instanceMatrix.needsUpdate = true; });
      for (const w of wreaths) { const k = w.w.t > 0 ? 1 + w.w.t * 0.25 : 1 + Math.sin(t * 3) * 0.03; w.m.scale.setScalar(k); w.m.rotation.z = w.w.t > 0 ? w.w.t * 6 : Math.sin(t * 1.4) * 0.1; }
      const st = s.star; if (st.s) { star.position.set(st.x, st.y, st.z); if (st.s === 1) { star.rotation.z += dt * 6; star.rotation.x += dt * 4; } } else { star.rotation.y = t * 0.8; star.position.y = H + 2.7 + Math.sin(t * 1.8) * 0.06; }
      rays.position.copy(star.position); if (st.s === 2) { rays.scale.setScalar(0.4); } rays.quaternion.copy(cam.quaternion); rays.rotateZ(t * 0.15);
      birds.forEach((h, i) => { const r = R(clamp(h.y, 0, H)) + PHY.off + (h.dead ? 1 : 0), d = Math.sign(h.spd), f = h.dead ? 0.3 : Math.sin(h.t * 16) * 0.9; O.scale.setScalar(h.dead && h.y < -2 ? 0 : 1.25); O.position.set(Math.sin(h.th) * r, h.y, Math.cos(h.th) * r); O.rotation.set(h.dead ? h.t * 9 : 0, h.th + d * Math.PI / 2 - d * 0.3, 0); O.updateMatrix(); bm.setMatrixAt(i, O.matrix); const base = O.matrix.clone(); for (const k of [0, 1]) wm.setMatrixAt(i * 2 + k, base.clone().multiply(M(0, 0.1, 0, 0, k ? Math.PI : 0, k ? f : f, 1))); }); if (bm) bm.instanceMatrix.needsUpdate = wm.instanceMatrix.needsUpdate = true;
      for (const n of nutM) { n.m.visible = !(n.h.dead && n.h.y < -3); put(n.m, n.h.th, n.h.y, R(clamp(n.h.y, 0, H)) + PHY.off + (n.h.dead ? 0.9 : 0)); n.m.rotation.x = n.h.dead ? n.h.t * 5 : 0; n.jaw.position.y = 1.3 - n.h.open * 0.26; n.m.position.y += n.h.open * 0.12; }
      for (const n of iceM) { n.m.visible = !n.h.dead; put(n.m, n.h.th + (n.h.st === 1 ? Math.sin(t * 70) * 0.01 : 0), n.h.y + 0.6, R(clamp(n.h.y, 0, H)) + PHY.off); }
      const L = s.lob; aim.visible=!!L; lob.visible = !!L; if (L) { const r = R(clamp(L.y, 0, H)) + PHY.off, k = L.t / L.d, [x,y,z,q] = s.lobAt(L); put(aim, L.th, L.y, r + 0.4); aim.scale.setScalar(lerp(2.4, 1, clamp(k * 1.3, 0, 1))); aim.material.opacity = 0.5 + 0.4 * Math.sin(t * 22); lob.position.set(x,y,z); lob.rotation.x = t * 9; lob.visible = q > 0; }
      dot.visible = !!s.dot && !s.roaming && c.state === 'play'; if (s.dot) { const d = s.dot, r = R(clamp(d.y, 0, H)) + PHY.off + 0.12 - (s.main[d.i].in || 0) * d.k; dot.position.set(Math.sin(d.th) * r, d.y, Math.cos(d.th) * r); }
      const mo = s.mouse; mouse.visible = !!mo; if (mo) { const r = R(mo.y) + PHY.off - (mo.p.in || 0) - (1 - mo.out) * 1.6, go = mo.wait <= 0; put(mouse, mo.th, mo.y + (go ? Math.abs(Math.sin(t * (mo.scared ? 40 : 22))) * 0.07 : 0), r, mo.th + mo.dir * (Math.PI / 2 - (go ? 0.15 : 0.8))); mouse.rotation.x = go ? 0 : -0.25; mouse.scale.setScalar(1.35 * Math.max(0.01, mo.out)); }
      const nx = s.next; paw.visible = !s.roaming && c.state === 'play' && !s.idle; if (paw.visible) { const ring = nx.ring, a = ring ? c.th : nx.th, r = R(nx.y) + 0.8 - (nx.in || 0); paw.position.set(Math.sin(a) * r, nx.y + (nx === s.crown ? 3.4 : 1.35) + Math.sin(t * 4) * 0.13, Math.cos(a) * r); paw.scale.setScalar(clamp(paw.position.distanceTo(cam.position) * 0.13, 0.16, 0.95)); const near = Math.hypot(ring ? 9 : s.dx(a, c.y), paw.position.y - c.y - 0.6); paw.material.opacity = c.pad===s.crown ? 0 : 0.92 * clamp(near - 1.1, 0, 1); }
      if(s.roaming) {
        const a=s.arena, h=c.y-a.below.y;
        shadow.visible=true;
        shadow.position.set(a.x,a.below.y+(def.id==='home'&&a.below===a.floor?.083:.06),a.z);
        shadow.rotation.set(-Math.PI/2,a.yaw,0,'YXZ');
        shadow.scale.set(.72,1.25,1);
        shadow.material.opacity=.44/(1+.22*h);
        return 0;
      }
      let gy = null, gp = null; if (c.state === 'play') for (const p of s.pads) if (!p.gone && p.y <= c.y + 0.1 && (gy === null || p.y > gy) && (p.ring || Math.abs(s.dx(p.th, p.y)) < p.w + 0.2)) { gy = p.y; gp = p; } shadow.visible = gy !== null && !c.hang; if (gy !== null) { const r = R(gy) + PHY.off - (gp.in || 0), thin = gp.kind !== 'ground'; gy = s.top(gp); shadow.position.set(Math.sin(c.th) * r, gy + (def.id==='home' && !thin?.084:.03) - (c.pad ? sag * flexOf(gp, -s.dx(gp.th, gp.y)) : 0), Math.cos(c.th) * r); shadow.rotation.set(-Math.PI / 2, c.th, 0, 'YXZ'); const h = c.y - gy; shadow.scale.set(1.25 - Math.min(0.6, h * 0.12), (0.72 - Math.min(0.35, h * 0.07)) * (thin ? 0.34 : 1), 1); shadow.material.opacity = 0.56 - Math.min(0.34, h * 0.07); }
      return c.pad && !c.pad.ring ? sag * (c.pad.mv || c.pad.kind === 'twig' ? 0.4 : flexOf(c.pad, -s.dx(c.pad.th, c.pad.y))) : 0;
    },
  };
}
function mixHex(h, k) { return '#' + new T.Color(h).multiplyScalar(k).getHexString(); }
