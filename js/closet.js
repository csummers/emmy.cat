// Emmy's closet: a velvet curtain, a hatbox to sit on, and a live fitting. What you see is what she wears up the tree.
// It is its own little scene with its own Emmy, so it opens from any menu without disturbing the tree behind it.
import { T, Geo, M, mesh, lit, lit2, glow, dots, rgb, mix, px, see } from './gfx.js';
import { clamp, lerp, wrap, TAU } from './sim.js';
import { makeEmmy } from './emmy.js';
import { makeFx } from './fx.js';
import { WARDROBE } from './collection.js';

const BOX = 0.62, FOV = 30, SHOT = 176; // hatbox height, lens, and the size of the little pictures in pixels
const GLIT = ['#ffd24a', '#ffffff', '#ff6a78', '#7ae09a', '#7ac0ff'];
const LOCAL = ['muffs', 'guard', 'beret', 'surf']; // the four on the "local fashion" button

function boudoir() {
  const g = new Geo(), shine = new Geo();
  // the curtain: real folds, brightest where the lamp hits it
  const c = new T.PlaneGeometry(22, 9, 330, 9), p = c.attributes.position, fold = x => Math.sin(x * 6.2 + Math.sin(x * 1.7)) * 0.66 + Math.sin(x * 13.1 + 1) * 0.2 + Math.sin(x * 1.3) * 0.14;
  for (let i = 0; i < p.count; i++) p.setZ(i, fold(p.getX(i)) * 0.2);
  c.computeVertexNormals();
  g.add(c, M(0, 4.3, -2.3), (x, y) => { const near = clamp(1.15 - Math.hypot(x, (y + 2.4) * 1.1) / 6.5, 0.16, 1); return mix(rgb('#2c0410'), rgb('#c4193a'), near * (0.55 + 0.45 * fold(x))); });
  g.quad(0, 0, 0, 24, 18, '#4a2317', 0, -Math.PI / 2);
  for (const [r, y, col] of [[2.35, 0.012, '#f5e3c0'], [2.24, 0.02, '#14503a'], [1.5, 0.028, '#f5c451'], [1.44, 0.036, '#0f3d2c']]) g.cyl(0, y - 0.01, 0, r, r, 0.01, col, 56);
  // the hatbox
  const stripe = i => (i % 2 ? '#fff3df' : '#1b6a49');
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.box(Math.sin(a) * 0.69, 0.03, Math.cos(a) * 0.69, 0.186, BOX - 0.1, 0.03, stripe(i), a); }
  g.cyl(0, BOX - 0.16, 0, 0.76, 0.76, 0.16, '#f5c451', 48).cyl(0, 0.03, 0, 0.72, 0.72, 0.05, '#f5c451', 48);
  // presents, because it is that time of year
  const gift = (x, z, w, h, col, rib, ry) => g.at(x, 0, z, ry, 1, q => { q.box(0, 0, 0, w, h, w, col).box(0, 0, 0, w * 0.16, h + 0.012, w + 0.012, rib).box(0, 0, 0, w + 0.012, h + 0.012, w * 0.16, rib); for (const k of [-1, 1]) q.ball(k * w * 0.13, h + 0.06, 0, w * 0.13, rib, 8, 1.3, 0.7, 0.8, 0, 0, k * 0.4); });
  gift(-1.55, -0.95, 0.78, 0.62, '#1f7a4d', '#ffd24a', 0.35); gift(-2.35, -0.6, 0.55, 0.42, '#f6ead2', '#c4142b', -0.3); gift(1.6, -1.0, 0.7, 0.88, '#24509e', '#fff6ea', -0.25); gift(2.4, -0.55, 0.62, 0.4, '#f5c451', '#a8152b', 0.5);
  // garland along the curtain rail
  const lamps = [], cols = ['#ff5a6a', '#ffd24a', '#6fe08a', '#7ac0ff', '#ffffff'];
  for (let i = 0; i < 150; i++) { const x = (i / 149 - 0.5) * 17, y = 3.0 - 0.4 * Math.abs(Math.sin(x * 0.72 + 0.8)), a = i * 2.4; g.cone(x, y, -1.86 + Math.sin(a) * 0.05, 0.085, 0.34, i % 3 ? '#1d5a39' : '#2f7d4d', 5, a, 0, a * 1.7); if (i % 4 === 0) { shine.ball(x, y - 0.1, -1.7, 0.036, cols[(i / 4) % 5], 6); lamps.push([x, y - 0.1, -1.68, cols[(i / 4) % 5], 0.34, i]); } }
  const room = new T.Group(); room.add(mesh(g, lit2), mesh(shine, glow), dots(lamps, { twinkle: 0.55 }));
  return room;
}

export function makeCloset({ renderer, $, save, keep, audio, ratio, calm }) {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, 0.1, 60), snap = new T.PerspectiveCamera(20, 1, 0.1, 30);
  const wall = new T.Color('#4a0a18'), paper = new T.Color('#f4e2c2'); scene.background = wall; scene.fog = new T.Fog('#4a0a18', 40, 90);
  const hemi = new T.HemisphereLight('#fff0df', '#7a4438', 2.1), key = new T.DirectionalLight('#fff1d8', 2.5); key.position.set(2.4, 5, 5); scene.add(hemi, key, key.target);
  const room = boudoir(); scene.add(room); const emmy = makeEmmy(null); scene.add(emmy.root); const fx = makeFx(scene);
  const shots = {}, pose = { mode: 'sit', th: 0, turn: 0, vx: 0, vy: 0, face: 1, on: true, hang: -1, look: 0 };
  const has = o => !!save.best[o.level.id], find = id => WARDROBE.find(o => o.id === id);
  let on = null, seen = null, yaw = 0.34, want = 0.34, from = 0, spin = 0, tour = 0, tourT = 0, held = null, lastX = 0, size = '', touched = false;

  const sit = (dt, t, turn) => { emmy.root.position.set(0, BOX, 0); emmy.yawOff = turn; pose.look = clamp(wrap(-turn), -0.75, 0.75) * 0.8; emmy.update(dt, t, pose); };
  // A portrait of her in one outfit, as a picture any button can use. Drawn in a corner of the game's canvas, which is redrawn right after.
  function portrait(id) {
    if (shots[id]) return shots[id];
    const c = document.createElement('canvas'), g = c.getContext('2d'), k = renderer.getPixelRatio(), view = renderer.domElement, S = Math.min(SHOT, view.width, view.height); c.width = c.height = S;
    emmy.wear(id); emmy.snap(); sit(1e-4, 0.6, 0.3); see.value.w = -1; room.visible = fx.object.visible = false; scene.background = paper;
    const h = emmy.head.getWorldPosition(new T.Vector3()); snap.position.set(h.x, h.y + 0.14, h.z + 3.35); snap.lookAt(h.x, h.y + 0.05, h.z);
    renderer.setViewport(0, 0, S / k, S / k); renderer.setScissor(0, 0, S / k, S / k); renderer.setScissorTest(true); renderer.render(scene, snap);
    g.drawImage(view, 0, view.height - S, S, S, 0, 0, S, S);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, view.width / k, view.height / k); room.visible = fx.object.visible = true; scene.background = wall; emmy.wear(seen); emmy.snap();
    return shots[id] = c.toDataURL('image/png');
  }
  function tiles() {
    const pic = id => `<img src="${portrait(id)}" alt="" draggable="false">`, badge = k => `<svg viewBox="0 0 24 24"><use href="#i-${k}"/></svg>`;
    const tile = (id, name, art, open, label) => `<button class="togs${open ? '' : ' locked'}${id ? '' : ' wide'}" data-id="${id}" aria-label="${label}"><span class="art">${art}</span><span class="nm">${name}</span>${badge(open ? 'tick' : 'lock')}</button>`;
    $('hangers').innerHTML = tile('', 'Local fashion', LOCAL.map(pic).join(''), true, 'Local fashion, a different outfit for every tree') + WARDROBE.map(o => tile(o.id, o.name, pic(o.id), has(o), has(o) ? o.name : `${o.name}, not earned yet`)).join('');
  }
  function mark() { for (const b of $('hangers').children) { b.classList.toggle('on', b.dataset.id === (save.gear || '')); b.classList.toggle('seen', b.dataset.id === on); b.setAttribute('aria-pressed', b.dataset.id === (save.gear || '')); } }
  function put(id) { seen = id; emmy.wear(id); }
  // Try something on. Only what she has earned stays on when the closet closes.
  function choose(id, quiet) {
    const o = find(id), mine = !o || has(o); on = id; tour = tourT = 0;
    if (mine) { save.gear = id; keep(); }
    put(o ? id : WARDROBE[0].id); mark();
    $('wearing').firstElementChild.textContent = o ? o.name : 'Local fashion';
    $('wearing').lastElementChild.textContent = !o ? 'She dresses for the city: a different outfit for every tree.' : mine ? o.note : `Just trying it on. To earn it, finish tree ${o.n}, ${o.level.name}.`;
    if (quiet) return;
    audio.fx(mine ? 'wreath' : 'creak'); audio.fx('meow', { n: 1 }); emmy.meow(1); emmy.land(7);
    fx.burst(0, BOX + 0.9, 0.1, 34, { s: 2.6, up: 3.2, size: 0.085, t: 0.9, g: 6, cols: mine ? GLIT : ['#fff6ea', '#d9cdb9'] });
    if (!calm) { want = 0.34; from = want - TAU + wrap(yaw - want); spin = 1; } // a twirl, starting from wherever she was facing
  }
  $('hangers').addEventListener('click', e => { const b = e.target.closest('.togs'); if (b) { audio.start(); choose(b.dataset.id); } });

  // Drag to turn her round. She keeps an eye on you as long as her neck allows.
  const stage = $('spin');
  stage.addEventListener('pointerdown', e => { if (held !== null) return; held = e.pointerId; lastX = e.clientX; spin = 0; want = yaw; try { stage.setPointerCapture(held); } catch { /* the finger already left */ } });
  stage.addEventListener('pointermove', e => { if (e.pointerId !== held) return; want += (e.clientX - lastX) * 0.013; lastX = e.clientX; if (!touched && Math.abs(want - yaw) > 0.1) { touched = true; $('closet').classList.add('turned'); } });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(n, e => { if (e.pointerId === held) held = null; });

  // Emmy stands in the middle of whatever the rack of clothes leaves free.
  function fit() {
    const w = innerWidth, h = innerHeight, now = [w, h, ratio()].join(); if (now === size) return; size = now;
    const r = $('rack').getBoundingClientRect(), below = r.left < w * 0.2, fw = below ? w : r.left, fh = below ? r.top : h, tan = Math.tan(FOV * Math.PI / 360);
    const tall = 2.5, broad = 2.05, d = Math.max(tall / (2 * tan * fh / h), broad / (2 * tan * fw / h));
    cam.aspect = w / h; cam.position.set(0, 1.95, d); cam.lookAt(0, 1.42, 0); cam.setViewOffset(w, h, w / 2 - fw / 2, h / 2 - fh / 2, w, h);
  }
  return {
    emmy, portrait, choose, get trying() { return on; },
    // id: something she should be wearing when the curtain opens
    open(id) { size = ''; yaw = want = 0.34; spin = 0; tiles(); choose(id ?? save.gear ?? '', id === undefined); },
    refit() { size = ''; },
    draw(dt, t) {
      fit(); if (on === '' && (tourT += dt) > (calm ? 3 : 1.7)) { tourT = 0; tour = (tour + 1) % WARDROBE.length; put(WARDROBE[tour].id); fx.burst(0, BOX + 1.15, 0.1, 12, { s: 1.8, up: 1.6, size: 0.1, t: 0.6, g: 5, cols: GLIT }); }
      if (spin > 0) { spin = Math.max(0, spin - dt / 0.85); const k = 1 - spin; yaw = lerp(from, want, k * k * (3 - 2 * k)); } else yaw = lerp(yaw, want, 1 - Math.exp(-dt * 14));
      sit(Math.max(1e-4, dt), t, yaw); fx.update(dt); see.value.w = -1;
      const old = px.value; px.value = innerHeight * ratio() / (2 * Math.tan(FOV * Math.PI / 360)); renderer.render(scene, cam); px.value = old;
    },
  };
}
