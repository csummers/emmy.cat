// What Gravy and Biscuit look like. How they behave is in friends.js.
import { T, Geo, M, mix, rgb, mesh, lit as lit0, lit2 as lit20, thinned } from './gfx.js';
import { PHY, clamp } from './sim.js';
const lit = thinned(lit0), lit2 = thinned(lit20), INK = '#17110f', PI = Math.PI;

function gravy() {
  const root = new T.Group(), belly = new T.Group(), head = new T.Group(), tail = new T.Group(), part = (to, fn, mat = lit) => { const g = new Geo(); fn(g); const m = mesh(g, mat); to.add(m); return m; };
  const A = rgb('#e08a35'), B = rgb('#b45d1c'), W = rgb('#ffe9cd'), fur = (x, y, z) => z > 0.45 && y < 0.1 ? W : y < -0.62 ? W : mix(A, B, clamp(Math.sin(x * 11) * 3 - 1.1 + y * 0.6, 0, 1));
  part(belly, g => {
    g.ball(0, 0.36, 0, 0.5, fur, 22, 1.56, 0.78, 1); // mostly this
    for (const s of [-1, 1]) g.ball(s * 0.27, 0.075, 0.47, 0.1, '#fff1dd', 9, 1.1, 0.75, 1.35);
    g.ball(0.62, 0.14, 0.24, 0.17, '#d87f2c', 9, 1.2, 0.8, 1);
  });
  part(head, g => {
    g.ball(0, 0, 0, 0.3, (x, y, z) => z > 0.5 && y < -0.15 ? W : mix(A, B, y > 0.35 ? clamp(Math.sin(x * 15 + 1.5) * 3 - 1, 0, 1) : 0), 18, 1.22, 0.94, 0.94);
    for (const s of [-1, 1]) { g.ball(s * 0.105, -0.09, 0.235, 0.115, '#fff1dd', 10, 1, 0.8, 0.75).cone(s * 0.225, 0.16, 0, 0.115, 0.2, ['#d87f2c', '#b45d1c'], 5, 0.1, 0, -s * 0.3).cone(s * 0.222, 0.165, 0.035, 0.07, 0.14, '#f3a9a0', 5, 0.1, 0, -s * 0.3); for (const k of [-1, 0, 1]) g.box(s * 0.36, -0.085 + k * 0.035, 0.24, 0.3, 0.008, 0.008, '#fff', 0, 0, s * k * 0.16); }
    g.ball(0, -0.035, 0.305, 0.036, '#e8857e', 7, 1.2, 0.8, 0.8).ball(0, -0.2, 0.12, 0.2, '#fff1dd', 10, 1.15, 0.5, 0.9); // second chin
    g.ring(0, -0.25, 0.0, 0.235, 0.032, '#2f8f4f', PI / 2 + 0.25, 0, 0, 18).ball(0, -0.31, 0.24, 0.05, '#ffca48', 8);
  });
  const shut = part(head, g => { for (const s of [-1, 1]) g.add(new T.TorusGeometry(0.052, 0.0105, 5, 10, PI), M(s * 0.125, 0.052, 0.262, 0, s * 0.35, PI), INK); });
  const open = part(head, g => { for (const s of [-1, 1]) { g.ball(s * 0.125, 0.045, 0.24, 0.056, '#d9e36a', 10, 1, 0.62, 0.6).ball(s * 0.125, 0.045, 0.268, 0.026, INK, 7, 0.7, 1.1, 0.5).ball(s * 0.125, 0.082, 0.243, 0.062, '#c8741f', 9, 1.05, 0.45, 0.62); } }); // one eyelid each, permanently at half mast
  part(tail, g => { for (let i = 0; i < 12; i++) { const k = i / 11; g.ball(-0.1 * i * (1 - k * 0.35), 0.02 * i * k, 0.018 * i, 0.115 - k * 0.035, i > 9 ? '#fff1dd' : i % 3 ? '#e08a35' : '#b45d1c', 8); } });
  tail.position.set(-0.62, 0.13, 0.1); head.position.set(0.16, 0.66, 0.4); root.add(belly, head, tail); root.traverse(o => { o.frustumCulled = false; });
  return { root, belly, head, tail, shut, open, sq: 0, v: 0, was: 0 };
}

function biscuit(def) {
  const root = new T.Group(), body = new T.Group(), head = new T.Group(), jaw = new T.Group(), tail = new T.Group(), part = (to, fn, mat = lit) => { const g = new Geo(); fn(g); const m = mesh(g, mat); to.add(m); return m; };
  const fur = '#b9793f', dark = '#8a5227', pale = '#f4dcb8', scarf = { rio: '#1fb567', sydney: '#28b5c4', whitehouse: '#24509e' }[def.id] || '#c4142b';
  part(body, g => {
    g.ball(0, 0, 0, 0.36, (x, y, z) => rgb(y < -0.45 || z > 0.72 ? pale : y > 0.5 && z < 0.2 ? dark : fur), 16, 0.92, 0.95, 1.75).ball(0, 0.06, 0.4, 0.33, (x, y, z) => rgb(z > 0.35 && y < 0.55 ? pale : fur), 12, 0.95, 1.05, 0.9);
    g.cyl(0, 0.12, 0.42, 0.24, 0.19, 0.42, fur, 10, 0.55).ring(0, 0.35, 0.56, 0.215, 0.075, scarf, PI / 2 + 0.55, 0, 0, 14).box(0.13, 0.0, 0.76, 0.13, 0.34, 0.05, scarf, 0, -0.15, 0.12);
    if (def.id === 'rio') { g.ring(0, -0.05, -0.05, 0.46, 0.15, '#ff5a8a', 0, 0, 0, 20); for (let i = 0; i < 4; i++) g.ring(0, -0.05, -0.05, 0.46, 0.156, '#fff', 0, 0, i * PI / 2, 5, 0.4); }
  });
  part(head, g => {
    g.ball(0, 0, 0, 0.27, (x, y, z) => rgb(Math.abs(x) < 0.2 && z > 0.2 ? pale : fur), 14, 1, 0.98, 1).ball(0, -0.05, 0.27, 0.155, pale, 10, 1.05, 0.72, 1.35).ball(0, 0.025, 0.47, 0.058, INK, 8, 1.25, 0.9, 0.9);
    for (const s of [-1, 1]) g.ball(s * 0.115, 0.075, 0.222, 0.046, INK, 8).ball(s * 0.115 + 0.014, 0.093, 0.26, 0.014, '#fff', 5).ball(s * 0.115, 0.15, 0.215, 0.04, dark, 6, 1.4, 0.5, 0.6);
    if (['rio', 'sydney'].includes(def.id)) g.box(0, 0.035, 0.26, 0.42, 0.1, 0.05, '#14161c').box(0, 0.09, 0.12, 0.54, 0.025, 0.3, '#14161c');
    else for (const s of [-1, 1]) g.cyl(s * 0.12, 0.2, 0, 0.026, 0.02, 0.42, '#7a4a26', 6, 0, 0, -s * 0.35).cyl(s * 0.2, 0.42, 0, 0.018, 0.012, 0.2, '#7a4a26', 5, 0, 0, s * 0.5).cyl(s * 0.17, 0.34, 0, 0.018, 0.012, 0.17, '#7a4a26', 5, 0, 0, -s * 1.1); // antlers. He was not consulted
  });
  part(jaw, g => g.ball(0, -0.035, 0.12, 0.115, pale, 8, 0.95, 0.35, 1.35).ball(0, -0.008, 0.17, 0.075, '#ff8f9b', 8, 0.85, 0.28, 1.5));
  const ears = [-1, 1].map(s => { const e = new T.Group(); part(e, g => g.ball(s * 0.03, -0.17, 0, 0.135, dark, 9, 0.5, 1.45, 0.95)); e.position.set(s * 0.235, 0.13, -0.02); head.add(e); return e; });
  part(tail, g => { for (let i = 0; i < 8; i++) g.ball(0, i * 0.085, -i * 0.045, 0.085 - i * 0.004, i > 5 ? pale : fur, 7); });
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const l = new T.Group(); part(l, g => g.cyl(0, -0.62, 0, 0.085, 0.115, 0.62, fur, 8).ball(0, -0.6, 0.05, 0.115, pale, 8, 1, 0.7, 1.35)); l.position.set(x * 0.2, -0.05, z > 0 ? 0.42 : -0.42); body.add(l); return l; });
  jaw.position.set(0, -0.1, 0.17); head.add(jaw); head.position.set(0, 0.72, 0.72); tail.position.set(0, 0.16, -0.56); body.add(head, tail); root.add(body);
  const shade = new T.Mesh(new T.CircleGeometry(0.75, 20), new T.MeshBasicMaterial({ color: '#0a1424', transparent: true, opacity: 0.3, depthWrite: false })); shade.rotation.x = -PI / 2; shade.position.y = 0.05; shade.scale.set(0.7, 1.15, 1); root.add(shade);
  return { root, body, head, jaw, tail, ears, legs, shade, low: 0, sit: 1, up: 0, gait: 0, lick: 0 };
}

export function makePals(sim, def, treeGroup, room) {
  const m = sim.loafs.length ? gravy() : null; if (m) treeGroup.add(m.root); let spot = -1, pour = 1;
  const dog = sim.dog && biscuit(def); if (dog) { sim.dog.settle(sim); room.add(dog.root); } // the presents are out by now
  return {
    cat: m, dog,
    update(t, dt, on, sagOf) {
      const g = sim.loafs[sim.loaf];
      if (m && g) {
        if (spot !== sim.loaf) { spot = sim.loaf; pour = 0; m.was = g.hits; const r = sim.R(g.p.y) + PHY.off - (g.p.in || 0), th = g.p.th + g.x / sim.R(g.p.y); m.root.position.set(Math.sin(th) * r, 0, Math.cos(th) * r); m.root.rotation.y = th; }
        const squash = g.flat > 0 ? (g.flat > 1.7 ? 0.5 : 0.56) : g.push > 0 ? 0.1 : 0; if (g.hits !== m.was) { m.was = g.hits; m.v += 9; } pour = Math.min(1, pour + dt * 3.5);
        m.v += ((squash - m.sq) * 160 - m.v * 13) * dt; m.sq = clamp(m.sq + m.v * dt, -0.18, 0.72); const b = Math.sin(t * 1.5) * 0.022, q = 1 - m.sq + b, up = g.flat > 0 || g.sulk > 0 || g.push > 0;
        m.root.scale.setScalar(0.2 + 0.8 * pour * (2 - pour)); m.root.position.y = sim.top(g.p, m.root.rotation.y) - 0.03 - sagOf(g.p); m.belly.scale.set(1 + m.sq * 0.34 - b * 0.5, q, 1 + m.sq * 0.3); m.head.position.y = 0.12 + 0.54 * q; m.head.rotation.set(g.flat > 0 ? 0.12 : 0.05 + b, g.sulk > 0 ? Math.sin(g.sulk * 14) * 0.22 : Math.sin(t * 0.21) * 0.12, up ? -0.06 : 0.14);
        m.open.visible = up; m.shut.visible = !up; m.tail.rotation.set(0, up ? Math.sin(t * 6) * 0.35 : Math.sin(t * 0.9) * 0.1, up ? Math.sin(t * 7) * 0.12 : 0);
      }
      if (!dog) return; const d = sim.dog, st = d.st, k = v => 1 - Math.exp(-dt * v); dog.root.visible = on; if (!on) return;
      const run = clamp(d.speed / 7, 0, 1), sleepy = st === 'sit' && d.awake < 0.15, sitting = (st === 'sit' && !sleepy) || st === 'happy'; dog.low += ((sleepy ? 1 : 0) - dog.low) * k(4); dog.sit += ((sitting ? 1 : 0) - dog.sit) * k(8); dog.up += ((st === 'foiled' && d.r < d.trunk + 0.6 ? 1 : 0) - dog.up) * k(9);
      dog.gait += dt * (4 + d.speed * 2.1) * (d.speed > 0.3 ? 1 : 0); const step = dog.gait, bark = d.barkT > 0 ? Math.sin(d.barkT / 0.22 * PI) : 0, hop = Math.abs(Math.sin(step)) * 0.17 * run;
      dog.root.position.set(d.x, d.y + (def.id === 'home' ? 0.07 : 0) + (def.id === 'rio' ? 0.05 * Math.sin(t * 2) : 0), d.z); dog.root.rotation.y = d.yaw;
      dog.body.position.set(0, 0.78 - dog.low * 0.48 - dog.sit * 0.16 + dog.up * 0.34 + hop + bark * 0.07, -dog.up * 0.1); dog.body.rotation.set(-dog.sit * 0.5 - dog.up * 0.95 + Math.sin(step) * 0.13 * run - bark * 0.08, 0, 0);
      dog.head.rotation.set(dog.low * 0.35 + dog.sit * 0.42 + dog.up * 0.45 - bark * 0.4 + (st === 'happy' ? Math.sin(t * 11) * 0.09 : 0), 0, st === 'happy' ? Math.sin(t * 3) * 0.22 : sleepy ? 0 : Math.sin(t * 0.7) * 0.07); dog.head.position.y = 0.72 - dog.low * 0.3;
      dog.jaw.rotation.x = 0.08 + bark * 0.75 + (run > 0.4 || st === 'happy' ? 0.3 + Math.sin(t * 13) * 0.08 : 0);
      dog.legs.forEach((l, i) => { const front = i < 2; l.rotation.x = Math.sin(step + (front ? 0 : PI * 0.8) + (i & 1 ? 0.4 : 0)) * 0.95 * run + (front ? dog.sit * 0.5 - dog.low * 1.35 - dog.up * 0.5 : -dog.sit * 0.85 + dog.low * 1.3 + dog.up * 0.95); l.scale.y = front ? 1 : 1 - dog.sit * 0.45; });
      const wag = st === 'happy' ? 17 : st === 'sit' && !sleepy ? 5 : st === 'chase' ? 11 : 0; dog.tail.rotation.set(st === 'flee' ? -2.3 : -0.35 - run * 0.5, 0, wag ? Math.sin(t * wag) * 0.55 : 0); dog.ears.forEach((e, i) => { const s = i ? 1 : -1; e.rotation.z = s * (0.1 + hop * 3.2 + bark * 0.5); e.rotation.x = -run * 0.35; });
    },
    dispose() { m?.root.removeFromParent(); dog?.root.removeFromParent(); },
  };
}
