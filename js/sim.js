import { Arena } from './roam.js';
import { stage, encounter, letGo } from './mischief.js';
import { invite, belly, lounge } from './friends.js';
import { pack, point, laser, fits, boxed, outOfBox, Vac, Sleeper } from './toys.js';
// Pure game logic: no graphics in here, so it can run (and be tested) anywhere.
// Emmy lives on the surface of the tree: `th` is her angle around it, `y` her height.
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
export const toward = (v, t, d) => (v < t ? Math.min(v + d, t) : Math.max(v - d, t));
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const PHY = {
  run: 7.6, acc: 64, fric: 58, airAcc: 40, airFric: 8, iceAcc: 15, iceFric: 5,
  jump: 12.6, jump2: 11.4, gUp: 31, gCut: 74, gDown: 37, term: 19,
  glideV: 2.5, glideT: 0.95, coyote: 0.2, buffer: 0.18,
  spring: 18.2, wreath: 14.6, fall: 7, off: 0.45, reach: 0.92, arms: 0.95, grab: 0.8,
};
// Thumbs get a higher jump, more time to press and a longer reach.
export const TOUCH = { ...PHY, jump: 14.2, jump2: 12.8, coyote: 0.3, buffer: 0.28, glideT: 1.3, arms: 1.15, grab: 1.05, iceAcc: 26, iceFric: 18 };
export const POINTS = { bauble: 10, stripe: 15, cane: 15, flake: 20, bell: 25, ginger: 30, fish: 50, mouse: 50, special: 75, gold: 100, catnip: 50, pickle: 500 };
export const TYPES = Object.keys(POINTS);
const MIX = { bauble: 46, stripe: 16, bell: 9, cane: 9, flake: 6, ginger: 6, fish: 3, mouse: 3, special: 7, gold: 3 };
const WIDE = { stout: [1.3, 1.7], twig: [1.1, 1.3], spring: [1.25, 1.4], mover: [1.45, 1.65] };

// Every perch is a branch. x runs along it, p.tip says which end is the thin one.
// Returns how far the bark is above (+) or below (-) p.y at that spot.
export const bough = (p, x) => { if (p.bow === undefined) return 0; const u = clamp(x * p.tip / p.w, -1.15, 1.15); return -p.bow * u * u - p.droop * u; };

// How deep a bough can sit inside the tree at a spot where the tree is r wide. It is only depth: the climb itself is flat.
export const nook = r => clamp((r - 2.3) * 0.5, 0, 1.5);

export function profile(def) {
  const p = def.prof, H = def.H;
  return y => {
    const f = clamp(y / H, 0, 1);
    for (let i = 1; i < p.length; i++) if (f <= p[i][0]) return lerp(p[i - 1][1], p[i][1], (f - p[i - 1][0]) / (p[i][0] - p[i - 1][0]));
    return p[p.length - 1][1];
  };
}

// ---------- level layout (same seed, same tree) ----------
export function build(def) {
  const rnd = rng(def.seed), rr = (a, b) => a + (b - a) * rnd(), R = profile(def), H = def.H;
  const pick = o => { let s = 0; for (const k in o) s += o[k]; s *= rnd(); for (const k in o) if ((s -= o[k]) <= 0) return k; return Object.keys(o)[0]; };
  let pads = [];
  const haz = [], wreaths = [], orns = [];
  const mk = (kind, th, y, w, o) => { const p = { kind, th, y, w, th0: th, y0: y, dth: 0, dy: 0, gone: false, t: 0, ring: false, main: false, ...o }; pads.push(p);
    if (!p.ring && kind !== 'train') { p.tip = p.main && rnd() < 0.75 ? -(p.dir || 1) : rnd() < 0.5 ? -1 : 1; p.side = pads.length % 2 ? 1 : -1; [p.bow, p.droop] = { spring: [-0.2, -0.12], nap: [-0.05, 0.02], stout: [0.1, 0.08], twig: [0.08, 0.14] }[kind] || [rr(0.07, 0.17), rr(0.06, 0.2)]; }
    return p; };
  const ground = mk('ground', 0, 0, 99, { ring: true, main: true });
  const main = [ground], naps = [...def.naps], trains = [...(def.trains || [])];
  let prev = ground, th = 0, y = 0, dir = 1, run = 0, knot = 0;
  for (;;) {
    const rem = H - y;
    if (rem <= 2.5) break;
    let dy = rr(def.dy[0], def.dy[1]), wr = false;
    // a thicket: a few boughs laced across each other, to be threaded straight up through the middle
    if (knot > 0) knot--; else if (prev !== ground && prev.kind !== 'spring' && rem > 8 && rnd() < (def.weave ?? 0.22)) knot = 2 + Math.floor(rnd() * 2);
    const lace = knot > 0;
    if (prev.kind === 'spring') dy = rr(3.4, 4.2); else if (lace) dy = rr(1.7, 2.1);
    else if (def.wreath && prev.y > 3 && rem > 9 && !prev.wr && rnd() < def.wreath) { wr = true; dy = rr(4.0, 4.7); }
    if (rem - dy < 1.5) { dy = rem - 1.5; wr = wr && dy > 3.7; }
    y += dy;
    if (trains.length && y >= trains[0] * H) {
      trains.shift();
      const p = mk('track', th, y, 99, { ring: true, main: true, wr });
      mk('train', th + 2, y + 1, 2.9, { mv: 'orbit', spd: def.trainSpd || 0.42 });
      if (wr) wreaths.push({ th, y: prev.y + 2.5, t: 0 });
      main.push(p); prev = p; dir = rnd() < 0.5 ? 1 : -1; continue;
    }
    let kind = 'branch';
    if (naps.length && y >= naps[0] * H) { naps.shift(); kind = 'nap'; }
    else {
      kind = pick(def.mix);
      if (lace && kind !== 'ice' && kind !== 'stout') kind = 'branch';
      if (kind === 'spring' && (rem < 10 || wr || prev.kind === 'spring' || prev.kind === 'twig')) kind = 'branch';
      if (kind === 'mover' && prev.kind === 'mover') kind = 'branch';
      if ((kind === 'twig' || kind === 'mover') && (wr || prev.kind === 'spring' || H - y <= 2.9)) kind = 'branch';
    }
    const ww = kind === 'nap' ? [2.2, 2.2] : WIDE[kind] || def.w, w = rr(ww[0], ww[1]) + (kind === 'ice' ? 0.35 : 0);
    let gap = rr(def.gap[0], def.gap[1]);
    if (prev.kind === 'spring' || wr) gap = rr(0.6, 1.6);
    else gap *= 1 - Math.max(0, dy - 2.2) * 0.35;
    if (kind === 'mover') gap += 0.5;
    if (run > 2 && rnd() < (def.turn ?? 0.2)) { dir = -dir; run = 0; } else run++;
    const rad = R(y), pw = prev.ring ? 1.6 : prev.w, from = th;
    if (lace && !wr && prev.kind !== 'spring' && !prev.ring) { dir = -dir; run = 0; gap = -(pw + w) * rr(0.45, 0.62); }
    th += dir * (pw + gap + w) / rad;
    const o = { main: true, wr, dir };
    if (kind === 'mover') Object.assign(o, rnd() < 0.7 ? { mv: 'osc', amp: 1.5 / rad, spd: rr(1, 1.5), ph: rr(0, 6) } : { mv: 'lift', amp: 0.8, spd: rr(1, 1.5), ph: rr(0, 6) });
    const p = mk(kind, th, y, w, o);
    if (wr) wreaths.push({ th: lerp(from, th, 0.5), y: prev.y + 2.5, t: 0 });
    main.push(p); prev = p;
  }
  const crown = mk('crown', th, H, 99, { ring: true, main: true }); main.push(crown);

  // extra branches: detours, safety nets and hiding places
  for (let i = 0, n = 0; i < def.fill * 14 && n < def.fill; i++) {
    const fy = rr(2, H - 3), ft = rr(0, TAU), k = pick({ branch: 6, stout: 2, spring: def.mix.spring ? 0.8 : 0, ice: def.mix.ice || 0 }), ww = WIDE[k] || def.w, w = rr(ww[0], ww[1]) * 0.85;
    if (pads.some(q => q.kind !== 'ground' && Math.abs(q.y - fy) < (q.ring ? 1.9 : 1.6) && (q.ring || Math.abs(wrap(q.th - ft)) * R(fy) < w + q.w + (q.mv ? 2.4 : 0.7)))) continue;
    mk(k, ft, fy, w); n++;
  }
  // drop anything a determined kitten could not get to
  const seen = new Set(main), q = [...main];
  while (q.length) {
    const a = q.pop();
    for (const b of pads) if (!seen.has(b)) {
      const d = b.y - a.y, g = a.ring || b.ring ? 0 : Math.max(0, Math.abs(wrap(a.th - b.th)) * R(b.y) - a.w - b.w);
      if (d <= 2.9 && d >= -5 && g <= 4.2 - Math.max(0, d) * 0.8) { seen.add(b); q.push(b); }
    }
  }
  pads = pads.filter(p => seen.has(p) || p.kind === 'train');
  pads.forEach((p, i) => { p.id = i; });

  // ---------- ornaments ----------
  const arc = (a, b, yy) => Math.abs(wrap(a - b)) * R(yy);
  const orn = (type, t, oy, force) => {
    if (!force) {
      if (oy < 0.9 || oy > H - 0.4) return null;
      for (const o of orns) if (Math.abs(o.y - oy) < 0.95 && arc(o.th, t, oy) < 0.95) return null;
      for (const p of pads) if (oy > p.y - 0.45 && oy < p.y + 0.5 && (p.ring || arc(p.th, t, oy) < p.w + 0.3)) return null;
      for (const w of wreaths) if (Math.abs(w.y - oy) < 1.5 && arc(w.th, t, oy) < 1.5) return null;
    }
    const o = { type, th: t, y: oy, c: Math.floor(rnd() * 64), s: 0, x: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, chain: 0, t: 0 };
    orns.push(o); return o;
  };
  const types = { ...MIX, ...(def.types || {}) }, any = () => pick(types);
  const spare = pads.filter(p => !p.main && !p.mv && p.y > H * 0.22 && p.y < H * 0.85);
  let best = null, bd = -1;
  for (const p of spare) { let d = 99; for (const m of main) if (!m.ring) d = Math.min(d, Math.hypot(arc(p.th, m.th, p.y), (p.y - m.y) * 1.4)); if (d > bd) { bd = d; best = p; } }
  best = best || main[Math.floor(main.length * 0.6)];
  orn('pickle', best.th, best.y + 0.75, true);
  const nip = main.filter(p => p.kind === 'branch' || p.kind === 'stout' || p.kind === 'ice');
  for (let i = 0; i < (def.catnip ?? 1); i++) { const p = nip[Math.floor(nip.length * (0.3 + 0.45 * i))]; if (p) orn('catnip', p.th, p.y + 0.75, true); }
  for (let i = 1; i < main.length - 1; i++) {
    const a = main[i - 1], b = main[i];
    if (!a.ring && !b.ring && !b.wr && rnd() < 0.8) for (const t of [0.32, 0.5, 0.68]) orn(any(), lerp(a.th, b.th, t), lerp(a.y, b.y, t) + 0.7 + Math.sin(Math.PI * t) * 1.0);
    if (!b.ring && b.kind !== 'nap') { const n = b.w > 1.7 ? 2 : 1; for (let k = 0; k < n; k++) orn(any(), b.th + (n > 1 ? (k ? 0.5 : -0.5) : 0) * b.w / R(b.y), b.y - 1.0); }
  }
  for (const p of pads) if (!p.main && !p.ring && !p.mv) { orn(rnd() < 0.25 ? 'gold' : any(), p.th - 0.55 * p.w / R(p.y), p.y + 0.75); orn(any(), p.th + 0.55 * p.w / R(p.y), p.y + 0.75); }
  for (const p of pads) if (p.kind === 'track') for (let k = 0; k < 10; k++) orn(any(), k / 10 * TAU, p.y + 2.7);
  for (let i = 0; i < def.orn * 25 && orns.length < def.orn; i++) orn(any(), rr(0, TAU), rr(1.2, H - 0.8));

  // ---------- trouble ----------
  const hz = def.haz || {}, still = main.filter(p => (p.kind === 'branch' || p.kind === 'stout' || p.kind === 'ice') && p.y > 5 && p.w > 1.5 && p.y < H - 3);
  const spread = (n, list, fn) => { for (let i = 0; i < n && list.length; i++) { const p = list[Math.floor((i + 0.5) / n * list.length)]; if (!p.used) { p.used = true; fn(p, i); } } };
  spread(hz.nuts || 0, still.filter(p => p.w > 1.6), p => haz.push({ kind: 'nut', pad: p, th: p.th + (p.dir || 1) * 0.35 * p.w / R(p.y), y: p.y + bough(p, (p.dir || 1) * 0.35 * p.w), t: rr(0, 2), dead: 0, open: 0 }));
  spread(hz.birds || 0, still, (p, i) => haz.push({ kind: 'bird', th: p.th + 2, y: p.y + 2.1, y0: p.y + 2.1, spd: (i % 2 ? -1 : 1) * rr(0.26, 0.42), t: rr(0, 6), dead: 0 }));
  spread(hz.icicles || 0, still, p => haz.push({ kind: 'icicle', th: p.th, y: p.y + 3.4, y0: p.y + 3.4, floor: p.y, t: 0, st: 0, vy: 0, dead: 0 }));

  // ---------- upright shoots on the wider boughs: Emmy slaloms round these without being asked ----------
  const sprigs = []; let sd = 1;
  for (const p of pads) {
    if (p.ring || p.mv || p.w < 1.45 || !(p.kind === 'branch' || p.kind === 'stout') || haz.some(h => h.pad === p)) continue;
    for (const u of p.w > 1.9 ? [-0.42, 0.34] : [rnd() < 0.5 ? -0.3 : 0.3]) {
      const st = p.th + u * p.w / R(p.y), sy = p.y + bough(p, u * p.w);
      if (orns.some(o => Math.abs(o.y - sy - 0.6) < 0.8 && arc(o.th, st, sy) < 0.6)) continue;
      sprigs.push({ th: st, y: sy, side: sd, p, x: u * p.w }); sd = -sd;
    }
  }
  // ---------- in and out: every other bough on the way up grows deeper inside, so she weaves through the needles
  const plain = p => !p.ring && !p.mv && !p.wr && ['branch', 'stout', 'ice'].includes(p.kind) && !haz.some(h => h.pad === p || h.kind === 'icicle' && Math.abs(h.th - p.th) < 1e-6);
  let weave = 0; for (const p of main) p.in = plain(p) ? nook(R(p.y)) * [0.15, 1, 0.45, 0.9][weave++ % 4] : 0;
  for (const p of pads) if (!p.main) p.in = plain(p) ? nook(R(p.y)) * [0, 0.7, 0.35][p.id % 3] : 0;
  return { R, pads, main, orns, haz, wreaths, crown, sprigs };
}

// ---------- the running game ----------
export class Sim {
  constructor(def, maximum = false) {
    this.arena=new Arena(def); this.roaming=false; this.exploreTime=0;
    this.def = def; Object.assign(this, build(def));
    this.H = def.H; this.time = 0; this.ev = []; this.rnd = rng(def.seed + 99);
    this.score = 0; this.combo = 0; this.comboT = 0; this.bestCombo = 0; this.tries = 3; this.knocked = 0; this.falls = 0; this.idle = true;
    this.pickle = false; this.prog = 0; this.cp = this.pads[0]; this.cpTh = 0;
    this.wind = 0; this.windT = 5; this.tilt = 0; this.tiltPhi = 0;
    this.lob = null; this.lobT = 7;
    this.mouse = null; this.mouseT = 5; this.mice = 0;
    this.threads = 0; this.balls = []; this.spat = this.hits = 0; this.star = { s: 0, x: 0, y: this.H + 2.7, z: 0, vx: 0, vy: 0, vz: 0, spin: 0 };
    this.cat = { state: 'play', th: 0, y: 0, vx: 0, vy: 0, r: this.R(0) + PHY.off, face: 1, pad: this.pads[0], jumps: 1, coy: 0, buf: 0, held: false, free: false, glide: PHY.glideT, gliding: false, safeY: 0, stun: 0, inv: 0, zoom: 0, swatT: 0, swatCd: 0, t: 0, flip: 0, last: null, hang: null, hangCd: 0, skip: null, skipT: 0, weave: 0, weaveT: -9, in: 0, box: null, landed: false };
    this.maximum = maximum;
    this.souvenir = false; this.damage = 0; this.collateral = 0; this.cascade = 0;
    this.wave = 0; this.wobble = 0; this.shortcut = null; this.springs = [];
    Object.assign(this.cat, { charge:0, reverse:0, glance:0 });
    stage(this); invite(this); pack(this); point(this);
    this.sleeper = this.def.gym && def.id !== 'home' ? null : new Sleeper(this); this.vac = def.gym || def.nap ? null : new Vac(this);
    for (const o of this.orns) { o.in = this.nearIn(o); this.place(o); o.homeTh=o.th; o.homeY=o.y; }
  }
  emit(t, o) { this.ev.push({ t, ...o }); }
  get phy() { return this.easy ? TOUCH : PHY; } // easy: played with thumbs
  // ornaments hang as deep as the bough they belong to
  nearIn(o) { let v = 0, bd = 1.7; for (const p of this.pads) if (!p.ring && !p.mv) { const d = Math.hypot(Math.max(0, Math.abs(wrap(o.th - p.th)) * this.R(p.y) - p.w), o.y - p.y); if (d < bd) { bd = d; v = p.in; } } return v; }
  // she drifts in or out towards the bough she is on, or the one she is about to reach
  tuck(dt) {
    const c = this.cat; let want = 0, on = c.pad || c.hang?.p;
    if (on) want = on.in || 0;
    else if (!this.shortcut) { let bd = 2.6; for (const p of this.pads) { if (p.ring || p.gone || (p === c.last && c.vy > 0) || p === c.skip) continue; const dy = p.y - c.y; if (dy > (c.vy > 0 ? 2.9 : 0.6) || dy < -3) continue; const d = Math.max(0, Math.abs(this.dx(p.th, p.y)) - p.w) + Math.abs(dy) * 0.5; if (d < bd) { bd = d; want = p.in || 0; } } }
    c.in += (want - c.in) * (1 - Math.exp(-dt * (on ? 13 : 5.5))); c.r = this.R(c.y) + PHY.off - c.in;
  }
  place(o) { const r = this.R(o.y) + PHY.off + 0.12 - (o.in || 0); o.x = Math.sin(o.th) * r; o.z = Math.cos(o.th) * r; }
  dx(th, y = this.cat.y) { return wrap(th - this.cat.th) * this.R(y); }
  top(p, th = this.cat.th) { return p.y + bough(p, wrap(th - p.th) * this.R(p.y)); }
  // how far a bit of Emmy has to lean out of (+) or into (-) the tree to get round the wood. ox, oy: that bit, measured from her feet
  lane(ox, oy) {
    const c = this.cat, y = c.y + oy; let v = 0; if (c.state !== 'play') return 0;
    if (c.pad || c.vy < 0) for (const s of this.sprigs) { if (Math.abs(s.y - c.y) > 1) continue; const d = this.dx(s.th, s.y) - ox; if (Math.abs(d) < 1.3) v += s.side * 0.34 * Math.exp(-d * d * 4.5); }
    if (!c.pad && !c.hang) for (const p of this.pads) {
      if (p.ring || p.gone || p.kind === 'train' || Math.abs(p.y - y) > 1.3) continue;
      const ty = this.top(p), d = ty - y; if (p === c.last && c.vy > 0 && c.y >= ty - 0.05) continue; if (Math.abs(d) > 0.8 || (c.vy <= 0 && c.y > ty - 0.3 && p !== c.skip)) continue;
      const e = Math.abs(this.dx(p.th, p.y)) - p.w; if (e < 0.4) v += p.side * 0.56 * (1 - d * d / 0.64) * clamp(1 - e * 2, 0, 1);
    }
    return clamp(v, -0.62, 0.62);
  }
  thread(p, dir) { // over, under, through
    const c = this.cat; c.weave = this.time - c.weaveT < 1.7 ? c.weave + 1 : 1; c.weaveT = this.time;
    if (!p.thr) { p.thr = true; this.threads++; this.gain(15 + Math.min(5, c.weave) * 5, c.th, this.top(p) + 0.5, 'weave'); }
    this.emit('thread', { p, n: c.weave, dir });
  }

  step(dt, inp) {
    const swat = inp.swatP;
    if(this.roaming) this.exploreTime+=dt;
    this.time += dt; const c = this.cat; c.t += dt;
    this.movePads(dt);
    this.wave = Math.max(0,this.wave-dt);
    this.wobble *= Math.exp(-dt*2.5);
    c.glance = Math.max(0,c.glance-dt);
    if (this.roaming) { this.arena.step(this,dt,inp,this.phy); if (this.roaming) this.sleeper?.step(this,dt,inp); }
    else if (c.state === 'play') { this.env(dt); encounter(this,dt); this.play(dt, inp); if (c.state === 'play') { this.touch(inp, dt); this.trouble(dt); this.scurry(dt); } if (c.state === 'play' && !this.roaming) this.tuck(dt); }
    else if (c.state === 'tumble') this.tumble(dt);
    else if (c.state === 'star') this.pounce(dt);
    this.vac?.step(this, dt, inp);
    if (this.dog) this.dog.step(this, dt, swat);
    this.fly(dt); if (this.balls.length) this.shots(dt);
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) { if (this.combo > 1) this.emit('comboEnd', { n: this.combo }); this.combo = 0; }
  }

  get canExplore() {
    const c=this.cat;
    return !this.def.gym && c.state==='play' && (this.roaming || (c.pad && c.y<7 && !this.shortcut));
  }
  explore() {
    if(!this.canExplore) return;
    if(this.roaming) this.arena.leave(this);
    else { outOfBox(this); letGo(this); this.arena.enter(this); }
  }

  movePads(dt) {
    const T = this.time;
    for (const p of this.pads) {
      if (p.mv) {
        const ot = p.th, oy = p.y;
        if (p.mv === 'osc') p.th = p.th0 + Math.sin(T * p.spd + p.ph) * p.amp;
        else if (p.mv === 'lift') p.y = p.y0 + Math.sin(T * p.spd + p.ph) * p.amp;
        else p.th = p.th0 + T * p.spd;
        p.dth = p.th - ot; p.dy = p.y - oy;
      } else if (p.kind === 'twig' && p.t > 0) {
        p.t -= dt;
        if (!p.gone && p.t <= 0) { p.gone = true; p.t = 3.6; p.fy = p.y; p.fv = 0; this.emit('snap', { p }); }
        else if (p.gone) {
          if (p.fy > 0) { p.fv -= 30 * dt; p.fy += p.fv * dt; if (p.fy <= 0) { p.fy = 0; this.emit('bigsmash', { th: p.th, r: this.R(p.y) + PHY.off + p.y*.12 }); this.gain(60, p.th, 1, 'bigsmash'); } }
          if (p.t <= 0) { p.gone = false; p.t = 0; }
        }
      }
    }
  }

  env(dt) {
    const h = this.def.haz || {}, c = this.cat;
    if (h.wind) {
      this.windT -= dt;
      if (this.windT <= 0) { if (this.gust) { this.gust = 0; this.windT = 5.5; } else { this.gust = this.rnd() < 0.5 ? -1 : 1; this.windT = 2.4; this.emit('gust', { d: this.gust }); } }
      this.wind = lerp(this.wind, (this.gust || 0) * h.wind, 1 - Math.exp(-dt * 3));
    }
    if (h.sway) { this.tiltPhi = this.time * 0.11; this.tilt = Math.sin(this.time * 0.75) * h.sway * clamp(this.time / 4, 0, 1); }
    const ground = c.pad ? (c.pad.kind === 'ice' ? 0.55 : 0.12) : 1;
    let drift = this.wind * ground;
    if (h.sway && c.y > 1) drift += Math.sin(this.tiltPhi - c.th) * this.tilt / h.sway * (c.pad ? 1.5 : 1);
    if (drift) c.th += drift * dt / this.R(c.y);
  }

  play(dt, inp) {
    const c = this.cat, P = this.phy, R = this.R(c.y);
    c.stun -= dt; c.inv -= dt; c.swatT -= dt; c.swatCd -= dt; c.hangCd -= dt; if (c.zoom > 0) c.zoom -= dt; if ((c.skipT -= dt) <= 0) c.skip = null;
    if (c.hang) return this.dangle(dt, inp);
    if (c.pad && c.stun<=0 && inp.charge) c.charge=Math.min(1,c.charge+dt*1.55);
    else if (c.charge) {
      if (c.pad && c.stun<=0 && !inp.jumpP && !inp.downP) {
        c.last=c.pad; c.pad=null; c.coy=c.buf=0;
        c.vy=P.jump+5.5*c.charge; c.free=true; c.jumps=1; c.glide=P.glideT;
        this.emit('charged',{power:c.charge});
      }
      c.charge=0;
    }
    if (c.box) { if (c.pad === c.box.p) return boxed(this, dt, inp); outOfBox(this); }
    if (this.shortcut) {
      const a=this.shortcut;
      a.t+=dt; c.th=a.th+a.dir*Math.sin(a.t*3)*2.6/this.R(c.y);
      c.y=a.y+2.8*(1-Math.cos(a.t*3)); c.r=this.R(c.y)+P.off;
      if (a.t>.51 || inp.jumpP || inp.downP) {
        this.shortcut=null; c.vy=inp.downP?-2:11; c.vx=a.dir*4; c.free=true; c.jumps=1;
      }
      return;
    }
    const ax = c.stun > 0 ? 0 : clamp(inp.x, -1, 1), on = !!c.pad;
    const ice = on && (c.pad.kind === 'ice' || (c.pad.kind === 'ground' && this.def.iceFloor));
    const spd = P.run * (c.charge ? .12 : 1) * (c.zoom > 0 ? 1.28 : 1);
    const a = on ? (ax ? (ice ? P.iceAcc : P.acc) : (ice ? P.iceFric : P.fric)) : (ax ? P.airAcc : P.airFric);
    if (c.stun <= 0 || on) c.vx = toward(c.vx, ax * spd, a * dt);
    if (Math.abs(ax) > 0.15 && !inp.nudged) c.face = ax > 0 ? 1 : -1;
    c.th += c.vx * dt / R;

    if (on) {
      const p = c.pad; c.th += p.dth; c.y = this.top(p); c.coy = P.coyote; c.safeY = p.y;
      if (p.gone || (!p.ring && Math.abs(this.dx(p.th, p.y)) > p.w + 0.26)) { c.pad = null; c.vy = Math.min(0, p.dy / dt); this.emit('slip'); }
    } else c.coy -= dt;

    if (inp.jumpP) c.buf = P.buffer; else c.buf -= dt;
    if (!inp.jump) c.held = false;
    if (inp.downP && c.stun <= 0) { // go boneless and pour through the branch
      if (c.pad && !c.pad.ring) { const p = c.pad; c.skip = p; c.skipT = 0.45; c.pad = null; c.coy = 0; c.buf = 0; c.vy = -3.2; c.held = false; c.jumps = 1; this.emit('ooze', { p }); }
      else if (!c.pad) { c.vy = Math.min(c.vy, -9); c.held = false; }
    }
    if (c.buf > 0 && c.stun <= 0) {
      if (c.pad || c.coy > 0) { this.emit('jump', { p: c.pad }); c.last=c.pad; c.vy = P.jump; c.pad = null; c.coy = 0; c.buf = 0; c.held = true; c.free = !!this.easy; c.jumps = 1; c.glide = P.glideT; } // with thumbs, a tap is a whole jump
      else if (c.jumps > 0) { c.jumps--; c.vy = P.jump2; c.buf = 0; c.held = true; c.free = !!this.easy; c.flip = 1; c.glide = P.glideT; this.emit('jump2'); }
    }
    c.gliding = false;
    if (!c.pad) {
      const y0 = c.y;
      if (c.reverse>0) { c.reverse=Math.max(0,c.reverse-dt); c.vy=Math.min(15,c.vy+dt*25); }
      else if (c.vy > 0) c.vy -= (c.held || c.free ? P.gUp : P.gCut) * dt; else { c.free = false; c.vy -= P.gDown * dt; }
      if (c.vy < -P.glideV && inp.jump && c.held && c.glide > 0 && c.stun <= 0) { c.vy = -P.glideV; c.glide -= dt; c.gliding = true; }
      c.vy = Math.max(c.vy, -P.term); c.y += c.vy * dt;
      if (c.y>y0) for (const p of this.main) {
        if ((p.kind==='nap'||p.kind==='track') && y0<p.y && c.y>=p.y) this.checkpoint(p);
      }
      if (c.vy <= 0 && belly(this, y0)) return;
      if (c.vy <= 0) {
        let hit = null, hy = 0, grab = null;
        for (const p of this.pads) {
          if (p.gone || p === c.skip || Math.abs(p.y - c.y) > 2.2) continue;
          const ty = this.top(p), e = p.ring ? 0 : Math.abs(this.dx(p.th, p.y)) - p.w;
          if (e <= 0.28 && ty >= c.y - 0.01 && ty <= y0 + 0.55 && !(hit && ty < hy)) { hit = p; hy = ty; }
          // not high enough to land, but near enough for a pair of front paws
          else if (e <= P.grab && !p.ring && p.kind !== 'spring' && p.kind !== 'train' && c.hangCd <= 0 && c.stun <= 0 && y0 + P.arms >= ty && c.y + P.arms < ty) grab = p;
        }
        if (hit) this.land(hit, y0);
        else if (grab) { c.hang = { p: grab, t: 0 }; c.vy = 0; c.vx = 0; c.jumps = 1; c.glide = P.glideT; c.gliding = false; c.flip = 0; c.safeY = Math.max(c.safeY, grab.y); this.emit('grab', { p: grab }); this.mainHit(grab); }
      } else for (const p of this.pads) if (!p.ring && !p.gone && p.kind !== 'train' && p.y > y0 - 0.5 && p.y < c.y + 0.5) { const ty = this.top(p); if (ty > y0 && ty <= c.y && Math.abs(this.dx(p.th, p.y)) < p.w + 0.1) this.thread(p, 1); }
    }
    if (c.flip > 0) c.flip = Math.max(0, c.flip - dt * 2.6);
    c.r = this.R(c.y) + P.off;
    if (c.state === 'play' && c.y > this.H + 1.0 && c.stun <= 0) return this.goStar();
    if (!c.pad && c.y < c.safeY - P.fall && c.y > 0.4) {
      c.state = 'tumble'; c.t = 0; this.falls++; this.combo = 0; this.comboT = 0; c.gliding = false; c.flip = 0; c.hang = null; this.lob = null; this.emit('fall', { h: c.safeY });
    }
  }

  // holding on by two paws: a wobble, then up and over, unless somebody presses something
  dangle(dt, inp) {
    const c = this.cat, h = c.hang, p = h.p, P = this.phy; h.t += dt; c.vx = c.vy = 0; c.coy = 0; c.th += p.dth;
    const x = this.dx(p.th, p.y), lim = p.w - 0.15; if (Math.abs(x) > lim) c.th += Math.sign(x) * Math.min(Math.abs(x) - lim, 3 * dt) / this.R(c.y);
    const ty = this.top(p), k = clamp((h.t - 0.2) / 0.24, 0, 1), e = k * k * (3 - 2 * k); h.k = k; c.y = ty - P.arms * (1 - e); c.r = this.R(c.y) + P.off;
    if (inp.jumpP) c.buf = P.buffer; else c.buf -= dt;
    const let_go = () => { c.hang = null; c.hangCd = 0.45; c.skip = p; c.skipT = 0.3; };
    if (p.gone || c.stun > 0) return let_go();
    if (inp.downP) { let_go(); c.vy = -3; return; }
    if (c.buf > 0 && h.t > 0.06) { c.hang = null; c.buf = 0; c.vy = P.jump; c.held = true; c.free = !!this.easy; c.jumps = 1; c.hangCd = 0.2; this.emit('jump', { p }); return; }
    if (k >= 1) { c.hang = null; this.land(p, c.y); }
  }

  land(p, y0) {
    const c = this.cat, v = -c.vy, climb = this.top(p) - y0;
    c.y = this.top(p); c.pad = p; c.vy = 0; c.jumps = 1; c.glide = this.phy.glideT; c.flip = 0; c.safeY = p.y;
    if (p.kind === 'spring') { c.pad = null; c.vy = PHY.spring; c.free = true; c.y += 0.02; this.emit('spring', { p }); this.mainHit(p); return; }
    this.emit(climb > 0.12 ? 'scramble' : 'land', { p, v }); c.landed = true;
    if (p.kind === 'twig' && p.t <= 0) { p.t = this.def.crumble || 0.9; this.emit('creak', { p }); }
    if (p.kind === 'nap' || p.kind === 'track' || this.loafs.some(g => g.p === p)) this.checkpoint(p); // Gravy keeps her place, too
    this.mainHit(p);
  }
  checkpoint(p) {
    if (p.y<=this.cp.y) return;
    const g=this.loafs.find(l=>l.p===p);
    this.cp=p; this.cpTh=p.ring?this.cat.th:p.th-(g?Math.sign(g.x)*p.w*.55/this.R(p.y):0);
    this.emit('nap',{p});
  }
  mainHit(p) { if (p.main) { const i = this.main.indexOf(p); if (i > this.prog) this.prog = i; } }

  // running into things, swatting things
  touch(inp, dt) {
    const c = this.cat, cy = c.y + 0.5;
    if (inp.swatP && c.swatCd <= 0 && c.stun <= 0) { c.swatT = 0.2; c.swatCd = 0.32; this.emit('swat'); }
    const sw = c.swatT > 0; lounge(this, dt, inp.x, inp.swatP); fits(this, dt, inp.x); laser(this, dt, inp.swatP);
    for (const o of this.orns) {
      if (o.s || o.carried) continue;
      const dy = o.y - cy; if (dy > 1.8 || dy < -1.5) continue;
      const dx = this.dx(o.th, o.y);
      if (sw && o.type==='cane' && !this.shortcut && Math.abs(dx)<2.2 && Math.abs(dy)<1.6) {
        this.shortcut={th:c.th,y:c.y,t:0,dir:c.face};
        c.pad=c.hang=null; c.vy=c.vx=c.coy=0;
        this.knock(o,c.face*8,6,2); this.emit('swing'); continue;
      }
      if (sw && dx*c.face>-.5 && dx*c.face<2.2 && dy>-1.2 && dy<1.6) this.knock(o,c.face*7,5,2);
      else if (dx * dx + dy * dy < PHY.reach * PHY.reach) this.knock(o, c.vx * 0.6 + Math.sign(dx || c.face) * 1.5, 2.4 + Math.max(0, c.vy) * 0.3, 1);

    }
    for (const spring of this.springs) {
      spring.t-=dt;
      if (spring.t>0 && Math.abs(this.dx(spring.th))<1.35 && Math.abs(c.y-spring.y)<1.1) {
        spring.t=0; this.boost(PHY.spring); this.emit('iceboost');
      }
    }
    this.springs=this.springs.filter(v=>v.t>0);
    for (const w of this.wreaths) {
      if (w.t > 0) { w.t -= dt; continue; }
      const dx = this.dx(w.th, w.y), dy = w.y - cy;
      if (dx * dx + dy * dy < 2.1) { w.t = 1.6; c.hang = null; c.reverse=this.def.flip ? .31 : 0; c.vy = this.def.flip ? 6 : PHY.wreath; c.free = true; c.jumps = 1; c.pad = null; c.glide = PHY.glideT; this.emit('wreath', { th: w.th, y: w.y }); this.gain(40, w.th, w.y, 'wreath'); }
    }
    if (c.pad && c.pad.kind === 'track') for (const p of this.pads) if (p.kind === 'train' && Math.abs(p.y - 1 - c.y) < 0.1 && Math.abs(this.dx(p.th, p.y)) < p.w + 0.2) { c.vy = 10.5; c.free = true; c.pad = null; this.emit('choo'); this.gain(25, c.th, c.y + 1, 'choo'); }
  }

  gain(base, th, y, why, type) {
    this.combo++; this.comboT = 2.3; if (this.combo > this.bestCombo) this.bestCombo = this.combo;
    const m = Math.min(9, 1 + Math.floor(this.combo / 4)) * (this.cat.zoom > 0 ? 2 : 1), pts = base * m;
    this.score += pts; this.emit('score', { pts, m, th, y, why, type, combo: this.combo });
    if (this.combo === 12 && this.cat.zoom <= 0) { this.cat.zoom = 5; this.emit('zoom', {}); }
  }
  boost(speed) {
    Object.assign(this.cat,{pad:null,hang:null,vy:speed,jumps:1,free:true,glide:PHY.glideT});
    this.shortcut=null;
  }
  blast(th,y,radius,limit) {
    this.wave=1.8;
    this.emit('wave',{th,y,radius});
    for (const q of this.orns) {
      if (!limit || q.s || q.carried || ['pickle','catnip','special'].includes(q.type)) continue;
      const dx=wrap(q.th-th)*this.R(q.y);
      if (Math.hypot(dx,q.y-y)>radius) continue;
      this.knock(q, Math.sign(dx)*2, 2, 1, true); limit--;
    }
  }
  knock(o, vt, vy, chain, cascade=false) {
    if (o.s || o.carried) return;
    if (this.maximum) { vy*=1.45; vt*=1.35; }
    if (cascade) this.cascade++;
    this.wobble=Math.min(1,this.wobble+.26);
    if (o.type==='special') {
      if (!this.souvenir) this.emit('souvenir');
      this.souvenir=true;
    }
    const s = Math.sin(o.th), k = Math.cos(o.th), out = 2.2 + this.rnd() * 2.4;
    o.s = 1; o.t = 0; o.vx = k * vt + s * out; o.vz = -s * vt + k * out; o.vy = vy; o.spin = (this.rnd() - 0.5) * 16; o.chain = this.maximum && !cascade || o.type==='gold' ? 6 : chain;
    if (!o.repaired) this.knocked++; this.damage+=37.5; this.emit('knock', { type: o.type, x: o.x, y: o.y, z: o.z, o });
    this.gain(o.repaired ? 125 : POINTS[o.type], o.th, o.y, 'orn', o.type);
    const c = this.cat;
    if (o.type==='bell' && !cascade && chain>=2) this.blast(o.th,o.y,this.maximum?7:4.4,8);
    if (o.type==='flake' && !cascade && chain>=2) {
      this.springs.push({th:o.th,y:o.y-.6,t:9});
      this.emit('thaw',{o});
    }
    if (o.type==='gold' || this.combo%8===0) this.cat.glance=.85;
    if (o.type === 'pickle') { this.pickle = true; c.hang = null; c.vy = 19; c.free = true; c.pad = null; c.jumps = 1; c.inv = 1.5; this.emit('pickle'); }
    if (o.type === 'catnip') { c.zoom = 6; this.emit('zoom', { nip: true }); }
  }

  fly(dt) {
    for (const o of this.orns) {
      if (o.s !== 1) continue;
      o.t += dt; o.vy -= 24 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
      if (o.chain > 0 && o.vy < 0) {
        const th = Math.atan2(o.x, o.z), r = Math.hypot(o.x, o.z);
        for (const q of this.orns) if (!q.s && !q.carried && Math.abs(q.y - o.y) < 0.72 && (o.type==='gold'||this.maximum || r - this.R(o.y) < 2.8) && Math.abs(wrap(q.th - th)) * this.R(q.y) < (o.type==='gold'||this.maximum?2.7:.98) && q.type !== 'pickle' && q.type !== 'catnip') { o.chain--; this.knock(q, (this.rnd() - 0.5) * 3, 1, 0,true); break; }
      }
      if (o.y < 0.25) { o.y = 0.25; o.s = 2; this.emit('smash', { type: o.type, x: o.x, z: o.z, o }); }
    }
    const st = this.star;
    if (st.s === 1) { st.vy -= 9 * dt; st.x += st.vx * dt; st.y += st.vy * dt; st.z += st.vz * dt; if (st.y < 0.6) { st.y = 0.6; st.s = 2; this.damage+=1200; this.emit('starcrash', { x: st.x, z: st.z }); } }
  }

  // ---------- hairballs
  spit(x, y, z, dx, dy, dz) { const v = 32; this.spat++; this.balls.push({ x, y, z, vx: dx * v, vy: dy * v, vz: dz * v, t: 0 }); if (this.balls.length > 14) this.balls.shift(); }
  // Rendering and hairball collisions follow the same arc from the thrower's hand.
  lobAt(l) {
    const q=clamp((l.t/l.d-.35)/.65,0,1), r=this.R(clamp(l.y,0,this.H))+PHY.off-(l.in||0);
    const a=lerp(l.startTh,l.th,q), d=lerp(l.startR,r,q);
    return [Math.sin(a)*d,lerp(l.startY,l.y,q)+Math.sin(q*Math.PI)*3.2,Math.cos(a)*d,q];
  }
  *marks() { // everything worth coughing at: x, y, z, radius, kind, thing, and which way it is going
    for (const o of this.orns) if (!o.s && !o.carried) yield [o.x, o.y, o.z, 0.55, 'orn', o];
    for (const h of this.haz) if (!h.dead) { const r = this.R(clamp(h.y, 0, this.H)) + PHY.off, s = Math.sin(h.th), c = Math.cos(h.th), v = h.kind === 'bird' ? h.spd * 7 : 0; yield [s * r, h.y + (h.kind === 'nut' ? 0.95 : h.kind === 'icicle' ? 0.1 : 0.1), c * r, h.kind === 'nut' ? 0.85 : 0.7, h.kind, h, c * v, -s * v]; }
    if (this.mouse && this.mouse.out > 0.5) { const m = this.mouse, r = this.R(m.y) + PHY.off - (m.p.in || 0); yield [Math.sin(m.th) * r, m.y + 0.25, Math.cos(m.th) * r, 0.6, 'mouse', m]; }
    if (this.lob) { const [x, y, z, q] = this.lobAt(this.lob); if (q > 0) yield [x, y, z, 1.1, 'lob', this.lob]; }
    if (!this.star.s) yield [0, this.H + 2.7, 0, 1, 'star', this.star];
  }
  clear(ax, ay, az, bx, by, bz) { for (let i = 1; i < 9; i++) { const k = i / 9.5, x = lerp(ax, bx, k), y = lerp(ay, by, k), z = lerp(az, bz, k); if (y < this.H + 0.8 && Math.hypot(x, z) < this.R(clamp(y, 0, this.H)) - 0.35 - nook(this.R(clamp(y, 0, this.H)))) return false; } return true; }
  sight(o, d, cone, near = 0.5, far = 22, from = o) { // what is under the crosshair, being generous
    let best = null, bs = 1e9; for (const m of this.marks()) { const x = m[0] - o.x, y = m[1] - o.y, z = m[2] - o.z, q = x * d.x + y * d.y + z * d.z; if (q < near || q > far) continue; const off = Math.sqrt(Math.max(0, x * x + y * y + z * z - q * q)), a = Math.max(0, off - m[3] * 0.6) / q; if (a > cone) continue; const s = a * 30 + (q - near) * 0.12; if (s < bs && this.clear(from.x, from.y, from.z, m[0], m[1], m[2])) { bs = s; best = { x: m[0], y: m[1], z: m[2], kind: m[4], it: m[5], vx: m[6], vz: m[7], d: q }; } } return best;
  }
  shots(dt) {
    for (const b of this.balls) {
      b.t += dt; b.vy -= 9 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const r = Math.hypot(b.x, b.z);
      for (const [x, y, z, rad, kind, it] of this.marks()) { const X = x - b.x, Y = y - b.y, Z = z - b.z; if (X * X + Y * Y + Z * Z < rad * rad) { b.done = true; this.splat(b, kind, it, x, y, z); break; } }
      if (b.done) continue;
      if (b.y < 0.1 || b.t > 2.6) { b.done = true; this.emit('plop', { x: b.x, y: Math.max(0.2, b.y), z: b.z, far: r }); }
      else if (b.t > 0.05 && b.y < this.H + 0.9 && r < this.R(clamp(b.y, 0, this.H)) - 0.3 - nook(this.R(clamp(b.y, 0, this.H)))) { b.done = true; this.emit('needles', { x: b.x, y: b.y, z: b.z }); }
    }
    this.balls = this.balls.filter(b => !b.done);
  }
  splat(b, kind, it, x, y, z) {
    const far = b.t * 32, th = Math.atan2(x, z); this.hits++; this.emit('hit', { kind, x, y, z });
    if (kind === 'orn') { this.knock(it, clamp(b.vx * Math.cos(th) - b.vz * Math.sin(th), -9, 9) * 0.7, 3 + Math.max(0, b.vy) * 0.12, 2); if (far > 9) this.gain(25, th, y + 0.5, 'long'); }
    else if (kind === 'bird') { it.dead = 1; it.vy = 4; this.emit('birdhit', { th: it.th, y: it.y }); this.gain(80, it.th, it.y, 'bird'); }
    else if (kind === 'nut') { const gulp = it.open > 0.3; if (gulp) this.blast(it.th,it.y+1,5,10); it.dead = 1; it.vy = 7; this.emit('nuthit', { th: it.th, y: it.y, gulp }); this.gain(gulp ? 220 : 120, it.th, it.y + 1, gulp ? 'gulp' : 'nut'); }
    else if (kind === 'icicle') { it.dead = 1; this.emit('icebreak', { th: it.th, y: it.y }); this.gain(40, it.th, it.y, 'ice'); }
    else if (kind === 'mouse') { this.mice++; this.mouse = null; this.mouseT = 9 + this.rnd() * 7; this.emit('caught', { th: it.th, y: it.y }); this.gain(200, it.th, it.y + 0.6, 'mouse'); }
    else if (kind === 'lob') { const L = this.def.haz.lob; this.lob = null; this.lobT = L.every * (0.9 + this.rnd() * 0.5); this.gain(150, th, y, 'shot'); }
    else if (kind === 'star') this.emit('clink', { x, y, z });
  }
  // a kind hand on the scruff: in the air, lean towards the branch she is obviously trying to land on
  assist(x) {
    const c = this.cat, easy = this.easy, push = Math.abs(x) >= 0.25; if (c.hang || c.state !== 'play' || c.stun > 0) return x;
    if (c.pad) { // thumbs run off branches by accident, so she stops at the tip: jump or slip to leave
      if (easy && !c.pad.ring && x) { const left = c.pad.w - 0.12 + Math.sign(x) * this.dx(c.pad.th, c.pad.y); return Math.sign(x) * Math.min(Math.abs(x), Math.max(0, left * 2.4)); }
      return x;
    }
    let b = null, bd = 9; const low = easy && push && c.y > c.safeY - 0.4; // while she is going up, nothing below holds her back
    for (const p of this.pads) { if (p.ring || p.gone || p === c.skip || (p === c.last && c.vy > 2) || (low && p.y < c.safeY + 0.2) || p.y < c.y - 5 || p.y > c.y + (c.vy > 0 ? c.vy * c.vy / 62 + 0.5 : 0.3)) continue; const d = this.dx(p.th, p.y), e = Math.max(0, Math.abs(d) - p.w * 0.6), s = e + Math.max(0, c.y - p.y) * 0.45 - (p.main && p.y > c.safeY ? 0.7 : 0) + (x * d < -0.3 ? 3 : 0); if (e < 2.2 && s < bd) { bd = s; b = d - Math.sign(d) * Math.min(Math.abs(d), p.w * 0.6); } }
    if (b === null) return x;
    const lean = clamp(b * 1.5 - c.vx * 0.13, -1, 1) * 0.9;
    if (!push) return lean;
    // Her own idea wins, but a thumb that already points at a branch gets help stopping on it.
    return easy && (Math.abs(b) < 0.3 || x * b > 0) ? lerp(x, lean, 0.7) : x;
  }

  hurt(dir, why) {
    const c = this.cat; if (c.inv > 0 || c.state !== 'play') return false; if (c.box) { c.inv = 1.4; this.emit('boxsafe'); return false; } // cardboard: the finest armour there is
    this.shortcut=null; c.reverse=0; c.hang = null; c.inv = 1.4; c.stun = 0.34; c.vx = dir * 6.5; c.vy = 6.5; c.pad = null; c.coy = 0; c.free = true; this.combo = 0; this.comboT = 0; this.emit('hurt', { why }); return true;
  }
  trouble(dt) {
    const c = this.cat, cy = c.y + 0.5, sw = c.swatT > 0;
    for (const h of this.haz) {
      h.t += dt;
      if (h.kind === 'bird') {
        if (h.dead) { h.vy = (h.vy || 0) - 20 * dt; h.y += h.vy * dt; continue; }
        h.th += h.spd * dt * 7 / this.R(h.y); h.y = h.y0 + Math.sin(h.t * 1.7) * 0.7;
        const dx = this.dx(h.th, h.y), dy = h.y - cy;
        if ((sw && Math.abs(dy) < 1.4 && dx * c.face > -0.4 && dx * c.face < 2.1) || (c.vy < -2 && dy < -0.25 && Math.abs(dx) < 0.95 && dy > -1.1)) { h.dead = 1; h.vy = 4; if (!sw) { c.vy = 12; c.free = true; c.jumps = 1; } this.emit('birdhit', { th: h.th, y: h.y }); this.gain(80, h.th, h.y, 'bird'); }
        else if (dx * dx + dy * dy < 0.72) this.hurt(Math.sign(-dx) || 1, 'bird');
      } else if (h.kind === 'nut') {
        if (h.dead) { h.vy = (h.vy || 0) - 24 * dt; h.y += h.vy * dt; continue; }
        const T = h.t % 2.5; h.open = T > 1.35 && T < 1.95 ? (T - 1.35) / 0.6 : 0; const chomp = T >= 1.95 && T < 2.25;
        if (chomp && !h.ch) { h.ch = 1; if (Math.abs(this.dx(h.th, h.y)) < 7 && Math.abs(h.y - c.y) < 4) this.emit('chomp', { th: h.th, y: h.y }); } if (!chomp) h.ch = 0;
        const dx = this.dx(h.th, h.y), dy = c.y - h.y;
        if ((sw && dx * c.face > -0.3 && dx * c.face < 1.9 && dy > -1 && dy < 2 && !chomp) || (c.vy < -1 && dy > 1.0 && dy < 1.9 && Math.abs(dx) < 0.8)) { h.dead = 1; h.vy = 7; if (dy > 1) { c.vy = 12; c.free = true; c.jumps = 1; } this.emit('nuthit', { th: h.th, y: h.y }); this.gain(120, h.th, h.y + 1, 'nut'); }
        else if (chomp && Math.abs(dx) < 1.15 && dy > -0.4 && dy < 1.5) this.hurt(Math.sign(-dx) || 1, 'nut');
      } else if (h.kind === 'icicle' && !h.dead) {
        const dx = this.dx(h.th, h.y);
        if (h.st === 0) { if (Math.abs(dx) < 1.3 && h.y - c.y > 0.5 && h.y - c.y < 6) { h.st = 1; h.t = 0; this.emit('crackle', {}); } }
        else if (h.st === 1) { if (h.t > 0.55) h.st = 2; }
        else { h.vy -= 30 * dt; h.y += h.vy * dt; if (Math.abs(dx) < 0.62 && Math.abs(h.y - cy) < 0.7) { h.dead = 1; this.hurt(Math.sign(-dx) || 1, 'icicle'); this.emit('icebreak', { th: h.th, y: h.y }); } else if (h.y < h.floor + 0.2) { h.dead = 1; this.emit('icebreak', { th: h.th, y: h.y }); } }
      }
    }
    const L = this.def.haz?.lob;
    if (L) {
      if (this.lob) {
        const l = this.lob; l.t += dt;
        if (l.t >= l.d) { this.lob = null; this.lobT = L.every * (0.8 + this.rnd() * 0.5); const dx = this.dx(l.th, l.y), dy = l.y - cy; this.emit('splat', { th: l.th, y: l.y, skin: L.skin }); if (dx * dx + dy * dy < 1.25) this.hurt(Math.sign(-dx) || 1, L.skin); }
      } else if (c.y > (L.from || 4) && (this.lobT -= dt) <= 0) {
        const p=this.pursuer, th=c.th+c.vx*.45/this.R(c.y);
        this.lob={ th,y:cy+.1,in:c.in,t:0,d:1.25,startTh:th+wrap(p.th-th),
          startY:p.y+(this.def.id==='northpole'?3.6:5), startR:this.R(p.y)+(this.def.id==='northpole'?6.2:4) };
        this.emit('aim',{skin:L.skin});
      }
    }
  }

  // a real, live, extremely alarmed mouse: peeks out, scurries, bolts when Emmy lands beside it
  scurry(dt) {
    const c = this.cat; let m = this.mouse;
    if (!m) {
      if ((this.mouseT -= dt) > 0) return;
      const near = this.pads.filter(p => !p.ring && !p.mv && !p.gone && p !== c.pad && (p.kind === 'branch' || p.kind === 'stout' || p.kind === 'ice' || p.kind === 'nap') && p.y > c.y - 1 && p.y < c.y + 5 && Math.abs(this.dx(p.th, p.y)) < 10 && !this.haz.some(h => h.pad === p));
      if (!near.length) { this.mouseT = 1; return; }
      const p = near[Math.floor(this.rnd() * near.length)];
      this.mouse = { p, off: 0, dir: this.rnd() < 0.5 ? -1 : 1, t: 0, life: 9, wait: 0.7, scared: false, out: 0, th: p.th, y: p.y };
      this.emit('mouse', { th: p.th, y: p.y }); return;
    }
    m.t += dt; m.life -= dt; const p = m.p, edge = p.w - 0.3;
    if (!m.scared && (c.pad === p || Math.hypot(this.dx(m.th, m.y), c.y - m.y) < 2)) { m.scared = true; m.life = Math.min(m.life, 1.9); m.wait = 0.12; m.dir = this.dx(m.th, m.y) >= 0 ? 1 : -1; this.emit('squeak', {}); }
    if (m.wait > 0) m.wait -= dt;
    else {
      m.off += m.dir * (m.scared ? 5.2 : 2.1) * dt;
      if (Math.abs(m.off) > edge) { m.off = Math.sign(m.off) * edge; m.dir = -m.dir; m.wait = m.scared ? 0.28 : 0.5 + this.rnd() * 0.6; }
    }
    m.out = m.life < 0.3 ? Math.max(0, m.life / 0.3) : Math.min(1, m.t / 0.3); // 0 tucked in the needles, 1 out on the branch
    m.th = p.th + m.off / this.R(p.y); m.y = p.y + bough(p, m.off);
    const dx = this.dx(m.th, m.y), dy = c.y - m.y;
    if (m.out > 0.5 && ((c.swatT > 0 && dx * c.face > -0.4 && dx * c.face < 2.0 && Math.abs(dy) < 1.2) || (Math.abs(dx) < 0.62 && dy > -0.3 && dy < 0.7))) {
      this.mice++; this.mouse = null; this.mouseT = 9 + this.rnd() * 7; this.emit('caught', { th: m.th, y: m.y }); this.gain(200, m.th, m.y + 0.6, 'mouse');
    } else if (m.life <= 0) { this.mouse = null; this.mouseT = 7 + this.rnd() * 7; }
  }

  tumble(dt) {
    const c = this.cat; c.vy = Math.max(c.vy - 34 * dt, -24); c.y += c.vy * dt; c.th += c.vx * 0.2 * dt / 6;
    c.r = Math.max(c.r + dt * 2.2, this.R(Math.max(0, c.y)) + 0.7);
    if (!c.hit && (c.y <= 0 || c.t > 1.3)) { c.hit = c.t; this.emit('splatcat', { th: c.th, r: c.r }); } if (c.y < 0) { c.y = 0; c.vy = 0; }
    if (c.hit && c.t > c.hit + 0.6) { // long enough for the curtain to close
      c.hit = 0; this.tries--;
      if (this.tries <= 0) { c.state = 'over'; this.emit('over'); return; }
      for (const p of this.pads) if (p.kind === 'twig') { p.gone = false; p.t = 0; }
      Object.assign(c, { state: 'play', th: this.cpTh, y: this.cp.y, vx: 0, vy: 0, pad: this.cp, jumps: 1, stun: 0.15, inv: 2.2, in: 0, safeY: this.cp.y, r: this.R(this.cp.y) + PHY.off, zoom: 0, t: 0, buf: 0, box: null, landed: false }); letGo(this);
      this.shortcut=null; this.prog=this.main.indexOf(this.cp);
      Object.assign(c,{charge:0,reverse:0,last:null,skip:null,coy:0});
      this.emit('respawn');
    }
  }
  goStar() { const c = this.cat; this.shortcut=null; c.state = 'star'; c.t = 0; c.y0 = c.y; c.r0 = c.r; c.gliding = false; c.flip = 0; this.lob = null; this.wind = 0; this.emit('pounce'); }
  pounce(dt) {
    const c = this.cat, k = clamp(c.t / 0.55, 0, 1);
    c.r = lerp(c.r0, 0.02, k); c.y = lerp(c.y0, this.H + 2.0, k) + Math.sin(k * Math.PI) * 1.1;
    if (k >= 1 && this.star.s === 0) { const s = this.star, a = c.th + 0.5; s.s = 1; s.vx = Math.sin(a) * 4.2; s.vz = Math.cos(a) * 4.2; s.vy = 5; s.spin = 7; this.score += 1000; this.emit('starhit'); }
    if (this.star.s === 2 && !c.won) { c.won = true; c.wt = c.t; }
    if (c.won && c.t > c.wt + 1.6 && c.state === 'star') { c.state = 'win'; this.emit('win'); }
  }
  // Navigation is local. A high-water mark is useful for scoring, never for recovery.
  get next() {
    const c=this.cat, base=c.hang?.p||c.pad;
    const y=base?.y ?? (c.vy<0 ? Math.min(c.y,c.safeY) : c.safeY);
    const candidates=this.main.filter(p=>p.y>y+.38 && !p.gone);
    const target=candidates[0] || this.crown;
    if (target.ring || Math.abs(this.dx(target.th,target.y))<=target.w+5.2) return target;
    const near=this.pads.filter(p=>!p.ring && !p.gone && p!==base && p.y>y+.35 &&
      p.y<=y+3.8 && Math.abs(this.dx(p.th,p.y))<=p.w+4.7);
    return near.sort((a,b)=>Math.abs(this.dx(a.th))-Math.abs(this.dx(b.th)))[0] || target;
  }
  // Predict the descending crossing of a branch, without mutating the simulation.
  landing() {
    const c=this.cat;
    if (this.roaming || c.pad || c.hang || this.shortcut || c.state!=='play') return null;
    let y=c.y, th=c.th, vy=c.vy, glide=c.glide;
    for(let n=1;n<=48;n++){
      const old=y;
      vy=Math.max(-PHY.term,vy-(vy>0?PHY.gUp:PHY.gDown)/30);
      if(c.held && glide>0 && vy < -PHY.glideV) { vy=-PHY.glideV; glide-=1/30; }
      y+=vy/30; th+=(c.vx+this.wind)/this.R(y)/30;
      if(vy>=0) continue;
      for(const p of this.pads){
        if(p.gone||p===c.skip||Math.abs(p.y-y)>1.3) continue;
        const py=this.top(p,th);
        if(py<=old+.05 && py>=y && (p.ring||Math.abs(wrap(th-p.th))*this.R(p.y)<=p.w+.28)) return {th,y:py,in:p.in||0};
      }
    }
    return null;
  }
  get percent() { return Math.round(this.knocked / this.orns.length * 100); }
}
