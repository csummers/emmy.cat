// Two residents who were here first. Gravy, a very fat cat, sleeps on the way up. Biscuit, the dog, sits by the tree
// and puts up with Emmy, at a distance. Neither of them can hurt her or cost her a try.
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const GRAVY = { w: 0.78, h: 0.72, bounce: 15.2 }; // half as wide as he looks, how high his belly is, how well it bounces

// ---------- Gravy. There is one of him, and somehow he is always further up already
export function invite(s) {
  s.loafs = []; s.loaf = 0;
  const plain = s.main.filter((p, i) => i > 1 && !p.ring && !p.mv && ['branch', 'stout', 'ice'].includes(p.kind) && p.w > 1.45 && p.y < s.H * 0.9 && !s.haz.some(h => h.pad === p)), n = Math.round(s.H / 7);
  for (let k = 0; k < n; k++) {
    // only where the way on is a short hop: he may be in the way, but never where she needs a run-up
    const f = 0.24 + k / n * 0.72, hop = p => { const n = s.main[s.main.indexOf(p) + 1]; return Math.max(0, Math.abs(wrap(n.th - p.th)) * s.R(p.y) - 2.4) + Math.max(0, n.y - p.y - 2.4) * 2; };
    const cost = p => Math.abs(p.y - f * s.H) + hop(p) * 3, p = plain.filter(q => !s.loafs.some(l => Math.abs(l.p.y - q.y) < 5)).sort((a, b) => cost(a) - cost(b))[0]; if (!p || hop(p) > 1.6) continue;
    const next = s.main[s.main.indexOf(p) + 1], x = (Math.sign(wrap(next.th - p.th)) || 1) * p.w * 0.1;
    s.loafs.push({ p, x, flat: 0, push: 0, sulk: 0, hits: 0, woken: 0 }); // x: right in the middle, where everybody lands
  }
  s.loafs.sort((a, b) => a.p.y - b.p.y); s.dog = s.def.gym ? null : new Dog(s);
}
const lies = (s, g) => g.p.th + g.x / s.R(g.p.y);
// once she is well past him he is not there any more, he is up ahead
export function gravy(s) { const i = s.loafs.findIndex(g => g.p.y > s.cat.y - 3.4), k = i < 0 ? s.loafs.length - 1 : i; if (k > s.loaf && s.cat.state === 'play') s.emit('gravy', { n: k }); s.loaf = k; return s.loafs[k]; }

// falling onto him is like falling onto a trampoline that sighs
export function belly(s, y0) {
  const c = s.cat, g = s.loafs[s.loaf]; if (!g || g.flat > 0 || g.p === c.skip) return false;
  const th = lies(s, g), top = s.top(g.p, th) + GRAVY.h; if (Math.abs(s.dx(th, g.p.y)) > GRAVY.w || y0 < top - 0.05 || c.y > top) return false;
  g.flat = 1.7; g.push = 0; g.hits++;
  Object.assign(c, { y: top, vy: GRAVY.bounce, pad: null, hang: null, free: true, held: false, jumps: 1, flip: 0, gliding: false, glide: s.phy.glideT, safeY: g.p.y }); s.mainHit(g.p); s.checkpoint(g.p);
  s.emit('belly', { g, th, y: top }); s.gain(g.hits === 1 ? 80 : 20, th, top, 'belly'); return true;
}
// walking into him: he does not budge, and then, with a sigh, he does
export function lounge(s, dt, x, swat) {
  const c = s.cat, g = gravy(s); if (!g) return;
  g.flat = Math.max(0, g.flat - dt); g.sulk = Math.max(0, g.sulk - dt); const th = lies(s, g), d = s.dx(th, g.p.y), dy = s.top(g.p, th) - c.y;
  if (swat && g.sulk <= 0 && Math.abs(d) < 1.8 && Math.abs(dy) < 1.5) { g.sulk = 1.3; s.emit('grumble', { g, th, y: g.p.y + 1 }); if (!g.woken++) s.gain(40, th, g.p.y + 1, 'gravy'); }
  if (c.pad !== g.p || g.flat > 0 || Math.abs(d) >= GRAVY.w) { g.push = Math.max(0, g.push - dt * 2); return; }
  if (Math.abs(d) < GRAVY.w * 0.6) { g.flat = 1.4; return; } // she is on top of him already
  c.th = th - Math.sign(d) * GRAVY.w / s.R(g.p.y); if (c.vx * d > 0) c.vx = 0;
  if (x * d > 0) g.push += dt; if (g.push > 0.35) { g.push = 0; g.flat = 3.4; s.emit('shove', { g, th, y: g.p.y + 1 }); }
}

// ---------- Biscuit. He lives on the floor, so he thinks in x and z, like the room does
const SOLID = 0.55, WARN = 3.1, CALM = 4.7;
export class Dog {
  constructor(s) {
    this.st = 'sit'; this.t = this.cool = this.barkT = 0; this.speed = 0; this.close = 0; this.thanks = 0; this.boops = 0; this.awake = 0; this.fled = 0;
    this.y = 0; this.trunk = s.R(0) + 1.15; this.settle(s);
  }
  settle(s) { // his spot: in plain sight, just past the first branch, with nothing standing on it
    const n = s.main[1].th, from = Math.sign(n) || 1, r = s.R(0) + 2.8, a0 = Math.abs(n) + Math.max(0.62, 4.7 / r);
    for (let i = 0; i < 40; i++) { const a = from * (a0 + (i >> 1) * 0.08), q = r + (i & 1) * 0.5; this.x = Math.sin(a) * q; this.z = Math.cos(a) * q; if (!s.arena.pads.some(p => !p.rate && this.inside(p, 1))) break; }
    this.hx = this.x; this.hz = this.z; this.yaw = Math.atan2(this.x, this.z) - from * 1.2;
  }
  inside(p, m) { const dx = this.x - p.x, dz = this.z - p.z; return Math.abs(dx * p.cos - dz * p.sin) < p.w + m && Math.abs(dx * p.sin + dz * p.cos) < p.d + m; }
  get th() { return Math.atan2(this.x, this.z); }
  get r() { return Math.hypot(this.x, this.z); }
  go(st) { this.st = st; this.t = 0; }
  bark(s, n = 1) { this.barkT = 0.22; s.emit('bark', { th: this.th, r: this.r, y: 1.9, n }); }
  run(s, dt, x, z, v) {
    const dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz); this.speed += clamp((d > 0.25 ? v : 0) - this.speed, -26 * dt, 17 * dt); if (d < 0.02) return d;
    this.yaw += wrap(Math.atan2(dx, dz) - this.yaw) * (1 - Math.exp(-dt * 9)); const k = Math.min(this.speed * dt, d); this.x += dx / d * k; this.z += dz / d * k;
    let up = 0; for (const p of s.arena.pads) if (p.y <= 2 && this.inside(p, 0.35)) up = Math.max(up, p.y); this.y += (up - this.y) * (1 - Math.exp(-dt * (up > this.y ? 16 : 9))); // over the presents
    for (const p of s.arena.pads) if (p.solid && p.y > 2 && this.inside(p, SOLID)) { // but round the furniture
      const X = this.x - p.x, Z = this.z - p.z, u = X * p.cos - Z * p.sin, w = X * p.sin + Z * p.cos, a = p.w + SOLID - Math.abs(u), b = p.d + SOLID - Math.abs(w), side = a < b, g = (Math.sign(side ? u : w) || 1) * Math.min(a, b);
      this.x += (side ? p.cos : p.sin) * g; this.z += (side ? -p.sin : p.cos) * g;
    }
    const r = this.r || 1, L = s.arena.limit - 0.6; if (r < this.trunk) { this.x *= this.trunk / r; this.z *= this.trunk / r; }
    if (s.arena.id === 'home') { this.x = clamp(this.x, -L, L); this.z = clamp(this.z, -L, L); } else if (r > L) { this.x *= L / r; this.z *= L / r; }
    return d;
  }
  step(s, dt, swat) {
    const c = s.cat, play = c.state === 'play', cx = s.roaming ? s.arena.x : Math.sin(c.th) * c.r, cz = s.roaming ? s.arena.z : Math.cos(c.th) * c.r, dx = cx - this.x, dz = cz - this.z, d = Math.hypot(dx, dz), low = play && c.y < 1.5;
    this.t += dt; this.cool = Math.max(0, this.cool - dt); this.barkT = Math.max(0, this.barkT - dt); this.awake = clamp(this.awake + (play && d < 11 && c.y < 9 ? dt : -dt * 0.4), 0, 1);
    const face = k => { this.yaw += wrap(Math.atan2(dx, dz) - this.yaw) * (1 - Math.exp(-dt * k)); }, stop = () => { this.speed = Math.max(0, this.speed - dt * 26); };
    const v = s.vac, dv = v?.riding(s) ? Math.hypot(v.x - this.x, v.z - this.z) : 99; // he is not afraid of cats. He is afraid of that
    if (dv < 6.2 && this.st !== 'flee') { this.go('flee'); if (!this.fled++) s.gain(120, this.th, 1.9, 'flee'); s.emit('flee', { n: this.fled, th: this.th, r: this.r, y: 1.9 }); }
    if (this.st === 'flee') {
      const r = this.r || 1, L = s.arena.limit - 2.6, k = Math.min(1, Math.max(0, r - L + 3) / 3), side = Math.sign(wrap(this.th - Math.atan2(v.x, v.z))) || 1, ax = (this.x - v.x) / (dv + 0.01), az = (this.z - v.z) / (dv + 0.01);
      this.run(s, dt, this.x + (ax * (1 - k) + (this.z / r * side - this.x / r * 0.5) * k) * 6, this.z + (az * (1 - k) + (-this.x / r * side - this.z / r * 0.5) * k) * 6, 12.5);
      if (this.t > 1 && dv > 9) { this.go('home'); this.cool = 4; } return;
    }
    if (swat && play && d < 2.1 && c.y < 2.4 && this.st !== 'happy') { this.go('happy'); this.cool = 5; s.emit('boop', { th: this.th, r: this.r, y: 1.9 }); if (!this.boops++) s.gain(40, this.th, 1.9, 'dog'); return; }
    if (this.st === 'sit' || this.st === 'home') {
      if (this.st === 'home') { if (this.run(s, dt, this.hx, this.hz, 4.2) < 0.3 || this.t > 9) this.go('sit'); } else { stop(); if (this.awake > 0.3) face(4); }
      if (low && d < WARN && this.cool <= 0) { this.go('warn'); this.bark(s); }
    } else if (this.st === 'warn') { // one polite bark, one less polite one, and only then
      stop(); face(9); if (this.t > 0.55 && this.t - dt <= 0.55) this.bark(s, 2);
      if (this.t > 1.05) { if (low && d < CALM) { this.go('chase'); this.next = 0.35; s.emit('chase', {}); } else { this.go('sit'); this.cool = 9; } }
    } else if (this.st === 'chase') {
      this.run(s, dt, cx, cz, s.roaming ? 8.1 : 5.9); if ((this.next -= dt) <= 0) { this.next = 0.85; this.bark(s, 2); }
      if (play && c.y > 1.8) { // up something: well done
        const tree = !s.roaming; this.go(tree ? 'trunk' : 'foiled'); if (this.close++ < 3) s.gain(80, c.th, c.y + 1, 'phew'); s.emit('phew', { n: this.close });
      } else if (low && d < 1.15) { this.go('happy'); this.cool = 5; this.hop(s, dx / (d || 1), dz / (d || 1)); s.emit('lick', {}); }
      else if (this.t > 6.5 || d > 14 || !play) { this.go('home'); this.cool = 2; s.emit('bored', {}); }
    } else if (this.st === 'trunk') { // he does not stop in time, and the tree notices
      const r = this.r; this.run(s, dt, this.x / r * this.trunk * 0.98, this.z / r * this.trunk * 0.98, 8);
      if (this.r < this.trunk + 0.12 || this.t > 1.2) { this.go('foiled'); this.thump(s); }
    } else if (this.st === 'foiled') { stop(); face(6); if (this.t > 0.7 && this.t - dt <= 0.7 || this.t > 1.5 && this.t - dt <= 1.5) this.bark(s); if (this.t > 2.8) { this.go('home'); this.cool = 2.5; } }
    else if (this.st === 'happy') { stop(); face(7); if (this.t > 2.1) this.go('home'); }
  }
  // caught: he licks her, she leaves the floor. That is all that happens
  hop(s, nx, nz) {
    const c = s.cat; Object.assign(c, { pad: null, hang: null, vy: 9.5, free: true, jumps: 1, glide: s.phy.glideT, charge: 0, inv: Math.max(c.inv, 1) });
    if (s.roaming) { s.arena.support = null; s.arena.vx = nx * 7; s.arena.vz = nz * 7; } else c.vx = (Math.sign(nx * Math.cos(c.th) - nz * Math.sin(c.th)) || 1) * 5;
  }
  thump(s) {
    s.wobble = 1; const low = s.orns.filter(o => !o.s && !o.carried && o.y < 8 && !['pickle', 'catnip', 'special'].includes(o.type)).sort((a, b) => Math.abs(wrap(a.th - this.th)) * 3 + a.y - Math.abs(wrap(b.th - this.th)) * 3 - b.y).slice(0, 3);
    for (const o of low) s.knock(o, 0, 1.5, 1, true); s.emit('thump', { th: this.th, r: this.r, n: low.length });
  }
}
