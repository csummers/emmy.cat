// What the boxes, the robot vacuum and the sleeping human look like. What they do is in toys.js.
import { T, Geo, rgb, mesh, lit2, glow, thinned, dots, canvasTex } from './gfx.js';
import { PHY, clamp } from './sim.js';
import { person } from './scenes.js';
import { floorMaterial } from './floorplay.js';
const PI = Math.PI, INK = '#17110f', SUNNY = ['rio', 'sydney'], see = thinned(lit2);

const word = (t, fg, edge) => new T.SpriteMaterial({ transparent: true, depthWrite: false, map: canvasTex(128, 128, g => { g.font = '700 108px "Mountains of Christmas", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = edge; g.strokeText(t, 64, 70); g.fillStyle = fg; g.fillText(t, 64, 70); }) });

function carton() { // open at the top, and low enough to see all of her
  const g = new Geo(), A = '#c79a62', B = '#a97b45', C = '#dcb27a';
  g.box(0, 0, 0, 1.3, 0.05, 1.02, B); for (const s of [-1, 1]) g.box(0, 0, s * 0.5, 1.3, 0.3, 0.035, [B, A]).box(s * 0.64, 0, 0, 0.035, 0.3, 1.0, [B, C]);
  g.box(0, 0.2, 0.65, 1.26, 0.03, 0.36, C, 0, 0.7).box(0, 0.24, -0.66, 1.26, 0.03, 0.36, A, 0, -0.5).box(0.8, 0.22, 0, 0.36, 0.03, 0.98, A, 0, 0, -0.6).box(-0.8, 0.22, 0, 0.36, 0.03, 0.98, C, 0, 0, 0.6);
  g.box(0, 0, 0.52, 0.1, 0.3, 0.006, '#ead2a4'); for (const [x, y] of [[-0.42, 0.1], [0.42, 0.1]]) { g.ball(x, y, 0.52, 0.075, '#5a3a1c', 8, 1.1, 0.85, 0.12); for (const [u, v] of [[-0.09, 0.09], [-0.03, 0.13], [0.04, 0.13], [0.1, 0.09]]) g.ball(x + u, y + v, 0.52, 0.03, '#5a3a1c', 6, 1, 1, 0.3); }
  return g;
}

function vacuum(def) {
  const root = new T.Group(), g = new Geo(), e = new Geo(), brush = new Geo();
  g.cyl(0, 0.1, 0, 1.05, 1.0, 0.44, ['#2d323d', '#4a5160'], 26).cyl(0, 0.54, 0, 0.84, 0.8, 0.07, '#5b6375', 22).ring(0, 0.3, 0, 1.05, 0.045, '#c4142b', PI / 2, 0, 0, 30).box(0, 0.12, 0.98, 1.1, 0.16, 0.12, '#1a1d24');
  if (SUNNY.includes(def.id)) g.box(0, 0.42, 1.0, 0.9, 0.2, 0.08, '#101217').cyl(0, 0.61, -0.5, 0.36, 0.36, 0.03, '#e9cf8a', 14).cyl(0, 0.63, -0.5, 0.2, 0.17, 0.17, '#e9cf8a', 12); else g.cone(0, 0.6, -0.55, 0.28, 0.6, '#c4142b', 12, -0.25).ring(0, 0.62, -0.55, 0.27, 0.065, '#fff', PI / 2, 0, 0, 14).ball(0, 1.2, -0.7, 0.1, '#fff', 8);
  for (const s of [-1, 1]) e.ball(s * 0.24, 0.42, 1.0, 0.075, '#7af0b0', 8, 1, 1.3, 0.5); for (let i = 0; i < 6; i++) brush.box(Math.sin(i) * 0.12, 0, Math.cos(i) * 0.12, 0.025, 0.02, 0.4, '#e8d24a', i);
  root.add(mesh(g, floorMaterial)); if (!SUNNY.includes(def.id)) root.add(mesh(e, glow)); const b = mesh(brush, floorMaterial); b.position.set(0.72, 0.06, 0.8); root.add(b); return { root, brush: b };
}

// whoever was on duty tonight
const DUTY = {
  mall: { coat: '#c4142b', hat: 'santa', beard: true, belt: true }, whitehouse: { coat: '#14171d', pants: '#14171d', tie: '#8e1220', hair: '#b98a4a' }, rockefeller: { coat: '#e8b32a', hat: 'beanie', hc: '#23262d', skin: '#8d5a3a' }, london: { coat: '#c4142b', pants: '#15120f', hat: 'guard' },
  market: { coat: '#fff6ea', hat: 'beret', hc: '#ffffff', scarf: '#c4142b' }, paris: { coat: '#2a2d3a', hat: 'beret', hc: '#7a1626', scarf: '#fff6ea' }, rio: { coat: '#1fb567', pants: '#f4ecd8', hat: 'straw', skin: '#b97a52' }, sydney: { coat: '#ffcf33', pants: '#d3182f', hat: 'straw', skin: '#f2c9a8' }, northpole: { coat: '#1f8a4c', hat: 'elf', hc: '#1f8a4c', pants: '#c4142b' },
};
function sleeper(def, home) {
  const root = new T.Group(), face = new T.Group(), mask = new Geo(), eyes = new Geo(), part = (g, to = root) => { const m = mesh(g, floorMaterial); m.frustumCulled = false; to.add(m); return m; };
  if (!home) {
    const g = new Geo(), [a, b] = SUNNY.includes(def.id) ? ['#28b5c4', '#fff6ea'] : ['#c4142b', '#fff6ea'], TILT = 0.3; // a striped deck chair, feet at -x, head at +x
    for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9 * 5.2 - 2.5; g.box(u, 0.68 + (u + 2.5) * Math.tan(TILT) - 0.06, 0, 0.62, 0.1, 1.9, i % 2 ? a : b, 0, 0, TILT); } for (const s of [-1, 1]) { g.box(0.1, 1.36, s * 1.0, 5.5, 0.13, 0.13, '#8a5a30', 0, 0, TILT); for (const [u, h] of [[-2.2, 0.75], [1.9, 1.9]]) g.box(u, 0, s * 1.0, 0.14, h, 0.14, '#8a5a30'); }
    part(g); const p = new Geo(); person(p, DUTY[def.id] || DUTY.mall); const m = part(p), S = 1.9, k = Math.cos(TILT), q = Math.sin(TILT);
    m.matrixAutoUpdate = false; m.matrix.makeBasis(new T.Vector3(0, 0, S), new T.Vector3(k * S, q * S, 0), new T.Vector3(-q * S, k * S, 0)).setPosition(-2.35, 1.05, 0); face.matrixAutoUpdate = false; face.matrix.copy(m.matrix);
    mask.box(0, 1.89, 0.245, 0.5, 0.17, 0.1, '#33528f').box(0, 1.93, 0.02, 0.62, 0.05, 0.56, '#26406f'); for (const s of [-1, 1]) { mask.ball(s * 0.11, 1.965, 0.3, 0.05, '#fff6ea', 8, 1.3, 0.35, 0.3); eyes.ball(s * 0.11, 1.98, 0.27, 0.085, '#ffffff', 10, 1, 1.1, 0.5).ball(s * 0.11, 1.98, 0.315, 0.036, INK, 7); }
  } else {
    face.position.set(-6.75, 5.55, 23.2); face.rotation.set(0.75, PI, 0, 'YXZ'); face.rotation.set(-0.7, PI, 0, 'YXZ'); // the one on the sofa
    mask.box(0, -0.12, 1.06, 1.55, 0.52, 0.24, '#33528f').box(0, 0, 0, 2.36, 0.16, 2.2, '#26406f'); for (const s of [-1, 1]) { mask.ball(s * 0.38, 0.13, 1.2, 0.17, '#fff6ea', 8, 1.3, 0.35, 0.3); eyes.ball(s * 0.38, 0.12, 1.04, 0.28, '#ffffff', 12, 1, 1.1, 0.6).ball(s * 0.38, 0.12, 1.19, 0.12, INK, 8); }
  }
  const M = part(mask, face), E = part(eyes, face); root.add(face); E.visible = false; return { root, M, E };
}
function plate() {
  const root = new T.Group(), g = new Geo(), c = new Geo(); g.cyl(0, 0, 0, 0.5, 0.62, 0.07, ['#c9d3e4', '#ffffff'], 20).ring(0, 0.075, 0, 0.56, 0.02, '#c4142b', PI / 2, 0, 0, 24).cyl(0.86, 0, 0.1, 0.16, 0.2, 0.46, ['#ffffff', '#eef4ff'], 12);
  for (const [x, y, z, r] of [[-0.17, 0.08, 0.05, 0.1], [0.19, 0.08, 0.1, -0.2], [0.02, 0.08, -0.2, 0.3], [0.03, 0.16, 0.02, 0.1]]) { c.cyl(x, y, z, 0.19, 0.18, 0.07, '#c98a4a', 12, 0, r); for (let i = 0; i < 4; i++) c.ball(x + Math.sin(i * 1.7 + r) * 0.1, y + 0.075, z + Math.cos(i * 1.7 + r) * 0.1, 0.025, '#4a2a16', 5); }
  const cookies = mesh(c, floorMaterial), shine = dots([[0, 0.55, 0, '#ffdb7a', 1.7], [-0.45, 0.5, 0.1, '#fffbe4', 0.36], [0.4, 0.75, -0.1, '#fffbe4', 0.32]], { twinkle: 0.7 }); root.add(mesh(g, floorMaterial), cookies, shine); return { root, cookies, shine };
}

export function makeToybox(sim, def, tree, room) {
  const treeG = tree.group, boxes = sim.boxes.map(b => { const m = mesh(carton(), see); treeG.add(m); return { b, m, v: 0, sq: 0, was: b.hits }; });
  const vac = sim.vac && vacuum(def); if (vac) { sim.vac.settle(sim); room.add(vac.root); }
  const z = sim.sleeper, man = z && sleeper(def, z.home), dish = z && !z.off && plate(); if (man) { room.add(man.root); if (z.pad) { man.root.position.set(z.pad.x, 0, z.pad.z); man.root.rotation.y = Math.atan2(z.pad.sin, z.pad.cos); } }
  if (dish) { dish.root.position.set(z.px, z.py + 0.03, z.pz); dish.root.scale.setScalar(z.home ? 1.5 : 1.35); room.add(dish.root); }
  const zs = man ? [0, 1, 2].map(() => new T.Sprite(word('Z', '#ffffff', '#33528f'))) : [], huh = man && new T.Sprite(word('?', '#ffd24a', '#5a3000')), hey = man && new T.Sprite(word('!', '#ff5a4e', '#ffffff')); if (man) { huh.visible = hey.visible = false; room.add(...zs, huh, hey); }
  return {
    update(t, dt, studio) {
      const c = sim.cat;
      for (const k of boxes) {
        const { b, m } = k, inIt = c.box === b, r = sim.R(b.p.y) + PHY.off - (b.p.in || 0), th = b.p.th + b.x / sim.R(b.p.y); if (k.was !== b.hits) { k.was = b.hits; k.v = 7; } if (inIt && Math.abs(c.vx) > 1) k.v += Math.sin(t * 40) * 0.3;
        k.v += (-k.sq * 190 - k.v * 11) * dt; k.sq = clamp(k.sq + k.v * dt, -0.2, 0.3); m.material = inIt ? lit2 : see; // while she is in it, it stays solid: that is the whole point of a box
        m.position.set(Math.sin(th) * r, sim.top(b.p, th) - 0.05 - tree.sagOf(b.p), Math.cos(th) * r); m.rotation.y = th; m.scale.set(1 + k.sq * 0.5, 1 - k.sq, 1 + k.sq * 0.5);
      }
      if (vac) { const v = sim.vac, on = v.riding(sim); vac.root.visible = !studio; vac.root.position.set(v.x, (def.id === 'home' ? 0.07 : 0) + Math.abs(Math.sin(t * 31)) * 0.012 * v.speed / 3, v.z); vac.root.rotation.set(on ? -v.speed * 0.006 : 0, v.yaw, 0); vac.brush.rotation.y = t * 14; }
      if (!man) return; const st = z.st, up = st === 'peek' || st === 'awake', k = 1 - Math.exp(-dt * 14); man.E.visible = up; man.M.position.y += ((up ? (z.home ? 0.72 : 0.24) : 0) - man.M.position.y) * k; if (z.pad) man.root.scale.y = 1 + Math.sin(t * 1.7) * 0.008;
      const s = z.home ? 1.9 : 1.25, hy = z.y + (z.home ? 1.9 : 1.1); zs.forEach((m, i) => { const q = (t * 0.33 + i / 3) % 1; m.visible = st === 'deep' && !studio; m.position.set(z.x + Math.sin(q * 6 + i) * 0.4, hy + q * (z.home ? 5 : 3.4), z.z); m.material.opacity = Math.sin(q * PI); m.scale.setScalar(s * (0.5 + q * 0.8)); });
      huh.visible = st === 'stir' && z.near; hey.visible = up; for (const m of [huh, hey]) { m.position.set(z.x, hy + 0.9 + Math.abs(Math.sin(t * 7)) * 0.2, z.z); m.scale.setScalar(s * 1.5); }
      if (dish) { dish.cookies.visible = !z.got; dish.shine.visible = !z.got && sim.roaming && !studio; dish.root.visible = !studio; }
    },
  };
}
