// Run with node --experimental-default-type=module --test tests/mechanics.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Sim, PHY } from '../js/sim.js';
import { encounter, release } from '../js/mischief.js';
import { result, nineLives } from '../js/collection.js';
import { LEVELS } from '../js/levels.js';

const dt = 1 / 120;
const game = (id = 'home') => new Sim(LEVELS.find(l => l.id === id));
const save = () => ({ best: {}, items: {}, arcade: {} });

test('holding the pounce charges it, releasing launches once', () => {
  const s = game();
  for (let i = 0; i < 90; i++) s.step(dt, { x: 0, charge: true });
  assert.equal(s.cat.charge, 1);
  assert.equal(s.cat.y, 0);
  s.step(dt, { x: 0 });
  assert.ok(s.cat.vy > PHY.jump);
  assert.equal(s.cat.charge, 0);
  s.step(dt, { x: 0 });
  assert.equal(s.ev.filter(e => e.t === 'charged').length, 1);
});

test('passing a checkpoint saves it and a fall resets route guidance', () => {
  const s = game(), c = s.cat;
  const p = s.main.find(p => p.kind === 'nap');
  Object.assign(c, { pad: null, th: p.th, y: p.y - .01, vy: 12, free: true });
  s.step(dt, { x: 0 });
  assert.equal(s.cp, p);
  s.prog = s.main.length - 1;
  Object.assign(c, { state: 'tumble', t: 0, y: 0, vy: 0 });
  for (let i = 0; i < 120 && c.state === 'tumble'; i++) s.step(dt, { x: 0 });
  assert.equal(s.tries, 2);
  assert.equal(c.pad, p);
  assert.equal(s.prog, s.main.indexOf(p));
  assert.ok(s.next.y > p.y);
});

test('a hairball rings a bell without collecting nearby power-ups', () => {
  const s = game();
  const bell = s.orns.find(o => o.type === 'bell');
  const nearby = ['bauble', 'pickle', 'special', 'catnip'].map(type => {
    const o = s.orns.find(o => o.type === type);
    Object.assign(o, { th: bell.th, y: bell.y });
    s.place(o);
    return o;
  });
  s.orns = [bell, ...nearby];
  s.splat({ t: .4, vx: 1, vy: 0, vz: 1 }, 'orn', bell, bell.x, bell.y, bell.z);
  assert.equal(s.cascade, 1);
  assert.equal(s.knocked, 2);
  assert.ok(s.wave > 0);
  assert.deepEqual(nearby.map(o => o.s), [1, 0, 0, 0]);
});

test('snowflakes leave springs and swatting a cane starts a swing', () => {
  const s = game('mall');
  s.knock(s.orns.find(o => o.type === 'flake'), 1, 2, 2);
  assert.equal(s.springs.length, 1);
  const cane = s.orns.find(o => o.type === 'cane');
  Object.assign(cane, { th: 0, y: .6 });
  s.place(cane);
  s.touch({ swatP: true }, dt);
  assert.ok(s.shortcut);
  for (let i = 0; i < 63; i++) s.play(dt, { x: 0 });
  assert.equal(s.shortcut, null);
  assert.ok(s.cat.y > 2);
});

test('a gull restores its prize on timeout and drops it on defeat', () => {
  const s = game('sydney'), h = s.haz.find(h => h.kind === 'bird');
  const o = s.orns.find(o => o.type === 'bauble');
  const start = [o.x, o.y, o.z];
  h.carry = o;
  Object.assign(o, { carried: true, th: 1, y: 10 });
  s.place(o);
  release(s, h, false);
  assert.deepEqual([o.x, o.y, o.z], start);
  assert.equal(o.restore, true);
  assert.equal(s.knocked, 0);
  h.carry = o;
  o.carried = true;
  release(s, h, true);
  assert.equal(h.carry, null);
  assert.equal(s.knocked, 1);
});

test('Santa repairs an ornament once and smashing it twice gives one completion credit', () => {
  const s = game('northpole'), o = s.orns.find(o => o.type === 'bauble');
  s.knock(o, 1, 1, 1);
  o.s = 2;
  s.repairTime = 0;
  encounter(s, dt);
  assert.ok(o.repaired && o.restore);
  assert.equal(o.s, 0);
  const score = s.score;
  s.knock(o, 1, 1, 1);
  assert.ok(s.score > score);
  assert.equal(s.knocked, 1);
  o.s = 2;
  s.repairTime = 0;
  encounter(s, dt);
  assert.equal(o.s, 2);
});

test('souvenirs persist on a loss, normal and Maximum Mayhem records stay separate', () => {
  const records = save(), s = game();
  s.knock(s.orns.find(o => o.type === 'special'), 1, 1, 1);
  result(s, records, 100, false);
  assert.ok(records.items.home);
  assert.equal(records.best.home, undefined);
  for (const def of LEVELS) {
    const run = new Sim(def);
    if (def.id === 'home') run.falls = 1;
    result(run, records, 200, true);
  }
  assert.equal(nineLives(records), false);
  result(new Sim(s.def, true), records, 400, true);
  assert.equal(records.arcade.home, 400);
  assert.equal(nineLives(records), false);
  assert.match(result(s, records, 150, true), /Nine Lives/);
  assert.equal(records.best.home.score, 200);
  assert.ok(nineLives(records));
});

test('with thumbs a quick tap is a whole, higher jump', () => {
  const top = (easy, held) => { const s = game(); s.easy = easy; let y = 0;
    for (let i = 0; i < 120; i++) { s.step(dt, { x: 0, jumpP: !i, jump: i < held }); y = Math.max(y, s.cat.y); } return y; };
  assert.ok(top(true, 6) > 3);
  assert.ok(Math.abs(top(true, 6) - top(true, 120)) < .02);
  assert.ok(top(false, 6) < top(false, 120) - .5); // on keys, a short press is still a short hop
});

test('with thumbs she stops at the tip of a branch, and can still jump or slip off', () => {
  const s = game(), c = s.cat, p = s.main.find(p => p.kind === 'branch' && !p.mv);
  s.easy = true; s.haz = []; Object.assign(c, { pad: p, th: p.th, y: s.top(p, p.th), safeY: p.y });
  const walk = (n, inp) => { for (let i = 0; i < n; i++) s.step(dt, { ...inp, x: s.assist(1), downP: inp.downP && !i }); };
  walk(180, {}); assert.equal(c.pad, p); assert.ok(-s.dx(p.th, p.y) > p.w * .8);
  walk(4, { downP: true }); assert.notEqual(c.pad, p);
});
