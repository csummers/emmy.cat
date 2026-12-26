// Things nobody should have given a kitten: a laser pointer, some cardboard boxes, a robot vacuum and a sleeping
// human with cookies. (The loose fairy lights are in mischief.js.) All of it is optional, and none of it can cost her a try.
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const busy = (s, p) => s.haz.some(h => h.pad === p && !h.dead) || s.loafs.some(g => g.p === p);

// ---------- the red dot. It sits on the branch she needs next, and slips out from under her paws just in time
const PULLS = 5;
export function point(s) { s.dot = null; s.dots = 0; s.dotT = s.def.gym ? Infinity : s.def.haz?.laser ? 3 : 6; }
function ahead(s, y, far = 7.5) { // the next good landing on the way up: nothing that bounces, breaks or bites. Gravy is fine. Gravy will not notice
  for (const [i, p] of s.main.entries()) if (p.y > y + 0.38 && !p.ring && !p.gone && !['spring', 'twig'].includes(p.kind) && !s.haz.some(h => h.pad === p && !h.dead) && !s.boxes.some(b => b.p === p)) return p.y < y + far ? i : -1;
  return -1;
}
function shine(s, d, i) { Object.assign(d, { i, fth: d.th, fy: d.y, k: 0, idle: 0 }); }
export function laser(s, dt, swat) {
  const c = s.cat, d = s.dot;
  const off = (wait, why) => { s.dot = null; s.dotT = wait * (s.def.haz?.laser ? 0.45 : 1); s.emit(why, { th: d.th, y: d.y }); };
  if (!d) {
    if ((s.dotT -= dt) > 0 || !c.pad || c.box) return;
    const i = ahead(s, c.y, 4.2); if (i < 0) { s.dotT = 0.4; return; } // only where she can see it
    const p = s.main[i]; s.dot = { th: p.th, y: p.y + 0.12, t: 0, n: 0 }; shine(s, s.dot, i); s.dot.k = 1; s.dots++; s.emit('laser', { n: s.dots }); return;
  }
  const p = s.main[d.i], R = s.R(p.y); d.t += dt; d.idle += dt; d.k = Math.min(1, d.k + dt * 3.6);
  const th = p.th + (Math.sin(d.t * 1.7) * 0.6 * p.w + Math.sin(d.t * 7.3) * 0.14) / R, k = d.k * d.k * (3 - 2 * d.k), g = s.loafs[s.loaf], y = s.top(p, th) + 0.1 + (g?.p === p && !g.flat && Math.abs(wrap(th - p.th) * R - g.x) < 0.7 ? 0.8 : 0);
  d.th = d.fth + wrap(th - d.fth) * k; d.y = d.fy + (y - d.fy) * k + Math.sin(k * Math.PI) * 0.5;
  if (d.idle > 15 || p.gone) return off(14, 'dotgone');
  if ((c.pad && c.y > p.y + 1.1) || p.y - c.y > 8) { const i = ahead(s, c.y); return i < 0 ? off(8, 'dotgone') : shine(s, d, i); } // she took a short cut, or the long way down
  const dx = s.dx(d.th, d.y), dy = d.y - c.y;
  if (d.k < 1 || Math.abs(dy) > 1.3 || Math.abs(dx) > (swat || c.swatT > 0 ? 2 : c.pad === p ? 1.45 : 1)) return;
  d.n++; s.gain(20 + 10 * d.n, d.th, d.y, 'dot'); s.emit('dot', { n: d.n, th: d.th, y: d.y });
  const i = ahead(s, p.y); if (d.n >= PULLS || i < 0) { s.gain(200, d.th, d.y, 'battery'); off(22, 'battery'); } else shine(s, d, i);
}

// ---------- cardboard. If it fits, she sits
export const BOX = { w: 0.62 };
export function pack(s) {
  s.boxes = []; if (s.def.gym) return; const n = Math.round(s.H / 7), next = p => s.main[s.main.indexOf(p) + 1];
  const plain = s.main.filter((p, i) => i > 2 && !p.ring && !p.mv && !p.wr && !next(p).wr && ['branch', 'stout', 'ice'].includes(p.kind) && p.w > 1.4 && p.y < s.H * 0.93 && !busy(s, p) && !s.haz.some(h => h.kind === 'icicle' && Math.abs(wrap(h.th - p.th)) * s.R(p.y) < p.w && h.y > p.y && h.y < p.y + 6));
  const hop = p => Math.max(0, Math.abs(wrap(next(p).th - p.th)) * s.R(p.y) - 2.4) + Math.max(0, next(p).y - p.y - 2.4) * 2; // the way on is short from here
  for (let k = 0; k < n; k++) {
    const f = 0.1 + (k + 0.5) / n * 0.84, cost = p => Math.abs(p.y - f * s.H) + hop(p) * 2.5, p = plain.filter(q => !s.boxes.some(b => Math.abs(b.p.y - q.y) < 4.6)).sort((a, b) => cost(a) - cost(b))[0]; if (!p || hop(p) > 2.6) continue;
    s.boxes.push({ p, x: 0, t: 0, cool: 0, hits: 0, sat: false }); s.sprigs = s.sprigs.filter(q => q.p !== p);
  }
  s.boxes.sort((a, b) => a.p.y - b.p.y);
}
const lies = (s, b) => b.p.th + b.x / s.R(b.p.y);
function climbIn(s, b) {
  const c = s.cat, first = !b.hits++; Object.assign(b, { t: 0, from: wrap(c.th - lies(s, b)) }); Object.assign(c, { box: b, vx: 0, vy: 0, buf: 0, charge: 0, flip: 0, jumps: 1, gliding: false });
  s.mainHit(b.p); if (first) s.gain(60, c.th, c.y, 'box'); s.emit('boxed', { b, first }); s.checkpoint(b.p);
}
export function outOfBox(s) { const c = s.cat; if (c.box) { c.box.cool = 1.6; c.box = null; } }
// the first time, being on the same branch is enough: she cannot help it. After that she has to mean it: land in it, thumbs off
export function fits(s, dt, x = 0) {
  const c = s.cat; for (const b of s.boxes) {
    b.cool = Math.max(0, b.cool - dt); if (c.box || c.pad !== b.p || b.cool > 0 || c.stun > 0) continue;
    if (Math.abs(s.dx(lies(s, b), b.p.y)) < (!b.hits ? 1.6 : c.landed && Math.abs(x) < 0.15 ? BOX.w + 0.12 : 0)) climbIn(s, b);
  }
  c.landed = false;
}
export function boxed(s, dt, inp) {
  const c = s.cat, b = c.box, p = b.p, P = s.phy; b.t += dt;
  const x = inp.nudged || Math.abs(inp.x) < 0.15 ? 0 : clamp(inp.x, -1, 1), was = b.x; b.x = clamp(b.x + x * 3.6 * dt, 0.4 - p.w, p.w - 0.4); if (x) c.face = x > 0 ? 1 : -1; b.push = x ? (b.push || 0) + dt : 0; // it slides, with her in it
  const k = Math.min(1, b.t / 0.2); // a hop, and in
  c.vx = (b.x - was) / dt; c.vy = 0; c.th = lies(s, b) + b.from * (1 - k); c.y = s.top(p) + Math.sin(k * Math.PI) * Math.min(0.5, Math.abs(b.from) * s.R(p.y) * 0.6); c.safeY = p.y; c.coy = 0;
  if (b.t > 1 && !b.sat) { b.sat = true; s.gain(50, c.th, c.y, 'sits'); s.emit('sits', { b }); }
  if (inp.downP) { outOfBox(s); Object.assign(c, { skip: p, skipT: 0.45, pad: null, vy: -3.2, jumps: 1, held: false }); s.emit('ooze', { p }); return; }
  if (b.push > 0.45) { b.push = 0; outOfBox(s); c.vx = x * P.run; s.emit('tipout', { p }); return; } // keep pushing and it tips her out, already running
  if (inp.jumpP && b.t > 0.1) { outOfBox(s); Object.assign(c, { last: p, pad: null, vy: P.jump * 1.15, vx: x * P.run, buf: 0, held: true, free: true, jumps: 1, glide: P.glideT }); s.emit('popout', { b }); }
}

// ---------- the robot vacuum. Lives on the floor, minds its own business, can be driven
const SIZE = 1.05, HIGH = 0.65;
export class Vac {
  constructor(s) {
    this.pad = { kind: 'perch', name: 'Robot vacuum', x: 0, z: 0, y: HIGH, w: SIZE, d: SIZE, cos: 1, sin: 0, solid: true, rate: 1 }; s.arena.pads.push(this.pad);
    Object.assign(this, { yaw: 0, speed: 0, dir: 1, cool: 0, hop: 0, bonk: 0, thud: 0, away: null, far: 0, paid: 0, rides: 0, age: 0, still: 0, lap: 9, vx: 0, vz: 0 }); this.settle(s);
  }
  get x() { return this.pad.x; } get z() { return this.pad.z; }
  settle(s) { // the clearest circle round the tree is the one it cleans
    const r0 = s.R(0) + 3.4, r1 = s.arena.limit - 1.8, A = s.arena; let best = 1e9; this.trunk = s.R(0) + 0.9 + SIZE;
    for (let r = r0; r <= r1; r += 0.4) { let n = Math.abs(r - r0 - 2.5); for (let i = 0; i < 48; i++) { const x = Math.sin(i / 48 * 6.283) * r, z = Math.cos(i / 48 * 6.283) * r; if (A.pads.some(p => p !== this.pad && p.solid && !p.rate && p.y > 0.2 && within(p, x, z, SIZE))) n++; else if (crowded(A, x, z, SIZE + 0.6)) n += 0.3; } if (n < best) { best = n; this.orbit = r; } }
    const side = Math.sign(s.main[1].th) || 1; for (let i = 0; i < 30; i++) { const a = -side * (0.45 + i * 0.2), x = Math.sin(a) * this.orbit, z = Math.cos(a) * this.orbit; this.pad.x = x; this.pad.z = z; this.yaw = a - side * 1.57; this.dir = -side; if (!A.pads.some(p => p !== this.pad && p.y > 0.2 && within(p, x, z, SIZE + 0.2)) && !crowded(A, x, z, 1.8)) break; }
  }
  riding(s) { return s.roaming && s.arena.support === this.pad; }
  // she only has to walk into it: the last half metre is a hop
  near(s, ax, az) {
    const a = s.arena, c = s.cat, dx = this.x - a.x, dz = this.z - a.z, d = Math.hypot(dx, dz);
    if (this.cool > 0 || this.hop > 0 || !c.pad || c.y > 0.3 || d > SIZE * 1.3 + 0.6 || (ax * dx + az * dz) / d < 0.35) return;
    this.hop = 0.42; c.vy = 8.2; c.pad = a.support = null; c.jumps = 1; s.emit('jump', {});
  }
  // off she goes, forwards. It backs out from under her, or she would only land on it again
  leave(a, x, z) { const m = Math.hypot(x, z), v = Math.max(6.5, this.speed), nx = m > 0.2 ? x / m : Math.sin(this.yaw), nz = m > 0.2 ? z / m : Math.cos(this.yaw); a.vx = nx * v; a.vz = nz * v; this.cool = 1.5; this.away = [-nx * 6, -nz * 6]; }
  guide(a, dt) { if (this.hop <= 0) return; this.hop -= dt; const t = Math.max(0.05, this.hop); a.vx = (this.x - a.x) / t; a.vz = (this.z - a.z) / t; }
  step(s, dt, inp) {
    const A = s.arena, P = this.pad, on = this.riding(s), was = [P.x, P.z]; this.cool = Math.max(0, this.cool - dt); this.bonk -= dt; this.thud -= dt; let v = 3.1;
    if (on) {
      if (!this.age) { s.emit('ride', { n: this.rides }); if (!this.rides++) s.gain(100, s.cat.th, 1.6, 'ride'); }
      this.age += dt; const x = inp?.wx || 0, z = inp?.wz || 0, m = Math.min(1, Math.hypot(x, z)); v = 2.6;
      if (m > 0.2) { const w = wrap(Math.atan2(x, z) - this.yaw); this.yaw += clamp(w, -3.5 * dt, 3.5 * dt); v = 11.5 * m * Math.max(0.35, Math.cos(w)); }
    } else {
      if (this.age) { this.age = 0; if (this.cool <= 0) { this.cool = 0.8; this.away = null; } }
      const a = Math.atan2(P.x, P.z) + this.dir * 2.4 / this.orbit; this.yaw += clamp(wrap(Math.atan2(Math.sin(a) * this.orbit - P.x, Math.cos(a) * this.orbit - P.z) - this.yaw), -2.6 * dt, 2.6 * dt);
    }
    this.speed += clamp(v - this.speed, -20 * dt, 13 * dt); const back = !on && this.cool > 0.8 && this.away; if (back) this.speed = 0; P.x += (back ? back[0] : Math.sin(this.yaw) * this.speed) * dt; P.z += (back ? back[1] : Math.cos(this.yaw) * this.speed) * dt; this.keepOff(s, on, dt);
    P.cos = Math.cos(this.yaw); P.sin = Math.sin(this.yaw); this.vx = (P.x - was[0]) / dt; this.vz = (P.z - was[1]) / dt; const went = Math.hypot(P.x - was[0], P.z - was[1]);
    if (on) { A.x = P.x; A.z = P.z; A.yaw = this.yaw; A.vx = A.vz = 0; this.far += went; if (this.far > this.paid + 30) { this.paid += 30; s.gain(30, s.cat.th, 1.6, 'vroom'); } this.still = 0; }
    else if ((this.still += dt) > 1.6) { const a = Math.atan2(P.x, P.z); if (Math.abs(wrap(a - this.lap)) * this.orbit < 1.8) { this.dir *= -1; this.yaw += Math.PI * 0.8; } this.still = 0; this.lap = a; } // no headway: turn round, like all of them
  }
  keepOff(s, on, dt) {
    const A = s.arena, P = this.pad; const hit = (nx, nz) => { const v = -(Math.sin(this.yaw) * nx + Math.cos(this.yaw) * nz) * this.speed; if (v > 4.5 && this.bonk <= 0) { this.bonk = 0.5; this.speed *= 0.25; return v; } return 0; };
    for (const p of A.pads) {
      if (p === P || !p.solid || p.y < 0.2 || p.rammed || !within(p, P.x, P.z, SIZE)) continue;
      if (on && ['Parcel', 'Stool'].includes(p.name) && this.speed > 4) { p.rammed = true; this.speed *= 0.7; s.gain(40, Math.atan2(p.x, p.z), 1.4, 'ram'); s.emit('ram', { x: p.x, z: p.z }); continue; } // straight through it
      const X = P.x - p.x, Z = P.z - p.z, u = X * p.cos - Z * p.sin, w = X * p.sin + Z * p.cos, a = p.w + SIZE - Math.abs(u), b = p.d + SIZE - Math.abs(w), side = a < b, g = Math.sign(side ? u : w) || 1, nx = (side ? p.cos : p.sin) * g, nz = (side ? -p.sin : p.cos) * g;
      P.x += nx * Math.min(a, b); P.z += nz * Math.min(a, b); if (on && hit(nx, nz)) s.emit('bonk', { th: Math.atan2(P.x, P.z), r: Math.hypot(P.x, P.z) });
      const hx = Math.sin(this.yaw), hz = Math.cos(this.yaw); if (hx * nx + hz * nz > -0.3) continue; // head on, it feels its way along to the nearest corner
      const tx = side ? p.sin : p.cos, tz = side ? p.cos : -p.sin, along = hx * tx + hz * tz, q = Math.abs(along) > 0.35 ? Math.sign(along) : Math.sign(side ? w : u) || 1; P.x += tx * q * 5 * dt; P.z += tz * q * 5 * dt;
    }
    const round = (x, z, m) => { const X = P.x - x, Z = P.z - z, d = Math.hypot(X, Z) || 0.01; if (d < m) { P.x = x + X / d * m; P.z = z + Z / d * m; } };
    for (const f of A.folk) { // people get out of the way of a vacuum, sideways
      const X = f[0] - P.x, Z = f[1] - P.z, d = Math.hypot(X, Z) || 0.01, m = SIZE + 0.5; if (d > m) continue; const hx = Math.sin(this.yaw), hz = Math.cos(this.yaw), q = Math.sign(X * hz - Z * hx) || 1, a = X / d + hz * q * 1.4, b = Z / d - hx * q * 1.4, l = Math.hypot(a, b) || 1, go = Math.min(m - d, 14 * dt); f[0] += a / l * go; f[1] += b / l * go;
    }
    const nap = s.sleeper; if (!on && nap && !nap.off && !nap.home) round(nap.px, nap.pz, SIZE + 1.1);
    const r = Math.hypot(P.x, P.z) || 1, L = A.limit - SIZE;
    if (r < this.trunk) { const nx = P.x / r, nz = P.z / r; P.x = nx * this.trunk; P.z = nz * this.trunk; if (on && hit(nx, nz) && this.thud <= 0) { this.thud = 1.2; shake(s, Math.atan2(nx, nz)); } }
    if (A.id === 'home') { P.x = clamp(P.x, -L, L); P.z = clamp(P.z, -L, L); } else if (r > L) { P.x *= L / r; P.z *= L / r; }
  }
}
const crowded = (a, x, z, m) => a.folk.some(f => Math.hypot(f[0] - x, f[1] - z) < m);
const within = (p, x, z, m) => { const dx = x - p.x, dz = z - p.z; return Math.abs(dx * p.cos - dz * p.sin) < p.w + m && Math.abs(dx * p.sin + dz * p.cos) < p.d + m; };
function shake(s, th) {
  s.wobble = 1; const low = s.orns.filter(o => !o.s && !o.carried && o.y < 9 && !['pickle', 'catnip', 'special'].includes(o.type)).sort((a, b) => Math.abs(wrap(a.th - th)) * 3 + a.y - Math.abs(wrap(b.th - th)) * 3 - b.y).slice(0, 4);
  for (const o of low) s.knock(o, 0, 1.5, 1, true); s.emit('ramtree', { th, n: low.length });
}

// ---------- a sleeping human, and a plate of cookies he is supposed to be guarding.
// While he snores, she may move. When the snoring stops, she is an ornament.
export class Sleeper {
  constructor(s) {
    this.home = s.def.id === 'home'; Object.assign(this, { st: 'deep', t: 0, len: 3.5, got: false, near: false, stills: 0, woken: 0, x: -6.8, z: 23.2, y: 5.4, yaw: Math.PI, px: 2.7, pz: 22.9, py: 6.36 }); this.off = !!s.def.gym;
    if (!this.home && !this.off) { this.pad = { kind: 'perch', name: 'Deck chair', x: 0, z: 0, y: 1.5, w: 2.5, d: 1.15, cos: 1, sin: 0, solid: true }; s.arena.pads.push(this.pad); this.settle(s); }
  }
  settle(s) { // somewhere he can stretch out, with room for a plate on the side nearest the tree
    if (!this.pad) return; const side = Math.sign(s.main[1].th) || 1, A = s.arena, P = this.pad, free = (x, z, m) => !crowded(A, x, z, m + 0.5) && !A.pads.some(p => p !== P && p !== s.vac?.pad && p.y > 0.05 && within(p, x, z, m)); let best = -1;
    for (let i = 0; i < 40; i++) for (let r = s.R(0) + 6.6; r < A.limit - 1.6; r += 0.7) {
      const a = -side * (0.75 + i * 0.13), sn = Math.sin(a), cs = Math.cos(a), at = (u, w) => [sn * (r + w) + cs * u, cs * (r + w) - sn * u]; let n = 0;
      for (const [u, w, m] of [[-2.2, 0, 1.2], [-1, 0, 1.2], [0, 0, 1.2], [1, 0, 1.2], [2.2, 0, 1.2], [-1.2, -2.3, 1.5], [0, -2.3, 1.1], [-1.2, -4, 1]]) if (free(...at(u, w), m)) n++;
      if (Math.hypot(s.dog?.hx - sn * r, s.dog?.hz - cs * r) < 6) n -= 3; const score = n - i * 0.04; if (score <= best) continue; best = score;
      Object.assign(P, { x: sn * r, z: cs * r, cos: cs, sin: sn }); [this.x, this.z] = at(1.1, 0); [this.px, this.pz] = at(-1.2, -2.3); this.y = 2.2; this.py = 0; this.yaw = a + Math.PI;
    }
  }
  inside(s) { const a = s.arena; return s.roaming && (this.home ? s.cat.y > 3.4 && Math.abs(a.x) < 10 && a.z > 19.4 : Math.hypot(a.x - this.px, a.z - this.pz) < 6.2 && s.cat.y < 4); }
  go(st, len) { this.st = st; this.t = 0; this.len = len; }
  step(s, dt, inp) {
    if (this.off) return; const c = s.cat, a = s.arena, near = !this.got && this.inside(s); this.t += dt;
    if (near && !this.near) { if (this.st !== 'awake') this.go('deep', 2.6); s.emit('hush', { n: this.woken }); } this.near = near;
    if (near && this.st !== 'awake' && Math.hypot(a.x - this.px, a.z - this.pz) < 1.25 && Math.abs(c.y - this.py) < 1) { this.got = true; this.near = false; this.go('deep', 6); s.gain(250, c.th, c.y + 1, 'cookies'); s.emit('cookies', {}); return; }
    if (this.st === 'peek' && near && this.t > 0.2 && (Math.hypot(inp.wx || 0, inp.wz || 0) > 0.25 || inp.jumpP || inp.charge)) { // no hard feelings: she is put back where she started
      this.woken++; this.go('awake', 2.4); const dx = this.home ? 0 : -this.px, dz = this.home ? -1 : -this.pz, d = Math.hypot(dx, dz) || 1; a.support = null; a.vx = dx / d * 8.5; a.vz = dz / d * 8.5; Object.assign(c, { pad: null, vy: 11, jumps: 1, charge: 0 }); s.emit('scold', { n: this.woken }); return;
    }
    if (this.t < this.len) return;
    if (this.st === 'deep') { if (near) { this.go('stir', 1); s.emit('stir', {}); } else this.go('deep', 3); }
    else if (this.st === 'stir') { this.go('peek', 1.5); }
    else { if (this.st === 'peek' && near) { if (this.stills++ < 4) s.gain(25, c.th, c.y + 1, 'statue'); s.emit('statue', { n: this.stills }); } this.go('deep', 3 + this.stills * 0.7 % 1.6); }
  }
}
