// The shooter half: a camera that trots along behind Emmy, a crosshair, and a great many hairballs.
import { T, Geo, mesh, see } from './gfx.js';
import { PHY, clamp, lerp, wrap, nook } from './sim.js';
const HALF = Math.PI / 2, CLIP = 6;

function furball() { const g = new Geo(), c = ['#7d7263', '#5d5347', '#94897a', '#3a322b']; g.ball(0, 0, 0, 0.115, '#6d6254', 8, 1, 0.92, 1.12); for (let i = 0; i < 34; i++) { const a = i * 2.4, y = 1 - (i + 0.5) / 17, r = Math.sqrt(Math.max(0, 1 - y * y)); g.cone(Math.cos(a) * r * 0.1, y * 0.1 - 0.05, Math.sin(a) * r * 0.1, 0.022, 0.13, c[i % 4], 4, Math.acos(y) * Math.sin(a) + 0.4, 0, -Math.acos(y) * Math.cos(a) + 0.3); } g.ball(0.05, 0.06, 0.06, 0.025, '#d3182f', 6); return g; }

export function makePov({ canvas, $, audio, world, touchy }) {
  const balls = Array.from({ length: 14 }, () => { const m = mesh(furball()); m.visible = false; world.add(m); return m; });
  const L = { yaw: HALF, pitch: 0.1, ax: 0, ay: 0, quiet: 9, kick: 0, dip: 0, dipV: 0, roll: 0 }, D = new T.Vector3(), P = new T.Vector3(), O = new T.Vector3(), N = new T.Vector3(), B = new T.Vector3(), E = new T.Euler(0, 0, 0, 'YXZ'), Z = new T.Vector3(0, 0, 1), Qr = new T.Quaternion();
  const F = { th: 0, y: 0, r: 7, d: 3.6, fresh: true }; // what the camera is following, a whisker behind the real thing
  let aimTime = 0, ammo = CLIP, lick = 0, cool = 0, held = false, once = false, tap = null, hot = null, mx = 0, my = 0, locked = false, wobble = 0;

  // ---------- where she is looking. yaw: 0 is straight out of the tree, PI is nose to the trunk, +-90 degrees is along the branch
  const api = {
    look: L, eye: P, dir: D, get ammo() { return ammo; }, get licking() { return lick > 0; }, get hot() { return hot; }, get locked() { return locked; },
    get aiming() { return held || aimTime>0; },
    fresh(sim) { aimTime=0; once=false; tap=null; mx=my=0; ammo = CLIP; lick = 0; cool = 0; held = false; L.quiet = 9; this.face(sim); },
    face(sim) { mx=my=aimTime=L.ax=L.ay=0; L.quiet=9;
      if(sim.roaming) {
        L.yaw=sim.arena.yaw; L.pitch=sim.arena.gym?-.26:-.38; F.lift=0; L.roll=L.dip=L.dipV=0; F.fresh=true;
        return;
      }
      const n = sim.next, s = Math.sign(sim.dx(n.th, n.y)) || 1; L.yaw = s * (HALF + 0.78); L.pitch = .1; L.roll = 0; L.dip = L.dipV = 0; F.fresh = true; },
    turn(dx, dy) { L.yaw = wrap(L.yaw - dx); L.pitch = clamp(L.pitch - dy, -1.05, 1.1); if (Math.abs(dx) + Math.abs(dy) > 0.0004) L.quiet = 0; },
    lock() { if (touchy()) return; try { const p = canvas.requestPointerLock?.(); p?.catch?.(() => {}); } catch { /* then the cursor does the looking */ } },
    free() { if (document.pointerLockElement) document.exitPointerLock(); },
    cursor(x, y) { mx = x; my = y; }, fire(v, at) { if(v) aimTime=1.15; held = v && !at; if (v) { once = true; tap = at || null; } }, groom() { if (ammo < CLIP && lick <= 0) { lick = 0.95; audio.fx('lick'); } },
    // forward and sideways on the keys become left or right round the tree
    steer(f, st, sim) {
      const a = L.yaw; let x = f * Math.sin(a) * 1.9 - st * Math.cos(a) * 1.7; const c = sim.cat;
      if (Math.abs(x) < 0.35 && Math.abs(st) > 0.3) x = -st * (Math.sign(Math.cos(a)) || 1) * 0.6; // strafing always does something
      x = clamp(x, -1, 1) * 0.86;
      if (c.pad && !c.pad.ring) { const o = -sim.dx(c.pad.th, c.pad.y), left = c.pad.w - Math.sign(x || c.vx || 1) * o; if (left < 0.55 && x) x *= 0.62; } // tiptoes where the branch runs out
      return x;
    },
    // looks where she is going when nobody is steering her head
    drift(dt, sim, moving, back) {
      L.quiet += dt; aimTime=Math.max(0,aimTime-dt);
      if (sim.roaming && sim.arena.gym && !locked && L.quiet > .6 && moving) { // practice: fall in behind her, slowest when she runs straight at the camera
        const d = wrap(sim.arena.yaw - L.yaw); L.yaw = wrap(L.yaw + Math.sin(d) * Math.min(1, dt * (touchy() ? 1.7 : 1.1)));
        L.pitch += (-.26 - L.pitch) * (1 - Math.exp(-dt * .8)); return;
      }
      if (sim.roaming && moving && !locked && L.quiet > .6 && sim.vac?.riding(sim)) { // driving: the camera swings in behind the vacuum
        const d = wrap(sim.arena.yaw - L.yaw); L.yaw = wrap(L.yaw + Math.sin(d) * Math.min(1, dt * 1.6)); L.pitch += (-.34 - L.pitch) * (1 - Math.exp(-dt)); return;
      }
      if (locked || sim.roaming || this.aiming || L.quiet < .7) return; /* a captured mouse is the player's to aim */ const c = sim.cat, n = sim.next;
      const up = n === sim.crown && c.pad === n ? sim.H + 2.7 - c.y - 1 : n.y - c.y - 0.3, d = n.ring ? 2 : Math.abs(sim.dx(n.th, n.y)), s = Math.abs(c.vx) > 1.5 ? Math.sign(c.vx) : Math.sign(Math.sin(L.yaw)) || 1, side = n.ring || d < n.w * 0.7 ? s : Math.sign(sim.dx(n.th, n.y)), k = 1 - Math.exp(-dt * (moving || !c.pad ? 2.4 : 1.1));
      // Never rotate the input axis underneath a held forward/backward key.
      const sign = moving || back || !c.pad ? Math.sign(Math.sin(L.yaw))||1 : side;
      const ahead = sim.main[sim.main.indexOf(n)+1];
      const extra = ahead && !ahead.ring ? clamp(ahead.y-n.y,0,2.6)*.28 : 0;
      const target = sign*(HALF+clamp(.72+d*.035,.74,1.02)); // from outside, looking in: branches and baubles crowd the edge of the tree
      L.yaw=wrap(L.yaw+wrap(target-L.yaw)*k);
      L.pitch += (clamp(Math.atan2(up+extra-.8,d+5),-.14,.38)-L.pitch)*k;
    },
    aimDir(out, x, y, main) { out.set(x, y, 0.5).unproject(main).sub(main.position).normalize(); return out; },
    land(v) { L.dipV -= Math.min(v, 14) * 0.1; }, hurt() { L.roll += (Math.random() < 0.5 ? -1 : 1) * 0.16; }, lost() { once=false; tap=null; held = false; },

    // ---------- pull the trigger, cough. The crosshair belongs to the camera, the hairball belongs to Emmy, so they meet at the target
    shoot(dt, sim, main, inv, mouth) {
      cool -= dt; if (lick > 0 && (lick -= dt) <= 0) { ammo = CLIP; audio.fx('purr'); }
      const x = tap ? tap[0] : L.ax, y = tap ? tap[1] : L.ay, c = sim.cat; O.copy(this.aimDir(D, x, y, main)).applyQuaternion(inv); P.copy(main.position).applyQuaternion(inv); N.copy(mouth).applyQuaternion(inv);
      const past = Math.max(0.5, B.copy(N).sub(P).dot(O)); // how far along the view Emmy is: nothing nearer than that is a target
      hot = c.state === 'play' ? sim.sight(P, O, touchy() ? 0.11 : 0.06, past + 0.25, past + 21, N) : null;
      if (lick > 0 || c.state !== 'play') { once = false; tap = null; return false; } if (!(held || once) || cool > 0 || c.stun > 0) return false; once = false;
      if (ammo <= 0) { this.groom(); return false; }
      if (hot) B.set(hot.x, hot.y, hot.z); else { let q = past + 1; for (; q < past + 18; q += 0.4) { B.copy(O).multiplyScalar(q).add(P); if (B.y < 0.2 || (B.y < sim.H && Math.hypot(B.x, B.z) < sim.R(B.y) - 0.2 - nook(sim.R(B.y)))) break; } }
      B.sub(N); const d = B.length(), t = d / 32; if (hot) { B.x += (hot.vx || 0) * t; B.z += (hot.vz || 0) * t; } B.y += 4.5 * t * t; B.normalize();
      sim.spit(N.x, N.y, N.z, B.x, B.y, B.z); if (!sim.maximum) ammo--; cool = sim.maximum ? .105 : .2; L.kick = 1; L.quiet = Math.min(L.quiet, 0.2); tap = null; audio.fx('ptoo'); if (!ammo) { lick = 1.05; setTimeout(() => audio.fx('lick'), 160); } return true;
    },
    get kick() { return L.kick; },

    // ---------- the camera: on a stick behind a kitten. Orbits with the look, so her whole self stays in the picture
    view(dt, t, sim, th, y, r, main, sag, tall) {
      const c = sim.cat, s = c.state, on = !!c.pad; if (!locked && !touchy() && s === 'play') { const n = Math.abs(mx) < 0.34 ? 0 : (mx - Math.sign(mx) * 0.34) / 0.66; if (n) this.turn(n * 2.7 * dt, 0); L.ax = mx; L.ay = my; if (Math.abs(my) > 0.5) this.turn(0, -(my - Math.sign(my) * 0.5) * 2.4 * dt); } else L.ax = L.ay = 0;
      L.dipV += (-L.dip * 170 - L.dipV * 17) * dt; L.dip += L.dipV * dt; L.kick = Math.max(0, L.kick - dt * 5);
      if(sim.roaming) {
        const a=sim.arena, yaw=L.yaw;
        const dist=(this.aiming?4.6:tall?7:6.1)+(a.gym?1.1:0);
        F.y=F.fresh?y:lerp(F.y,y,1-Math.exp(-dt*12)); F.fresh=false;
        const x=Math.sin(th)*r,z=Math.cos(th)*r, h=F.y+1.33+L.dip*.4;
        const lift=a.clearance(x,z,F.y,yaw,dist);
        F.lift=lerp(F.lift||0,lift,1-Math.exp(-dt*(lift>F.lift?17:6)));
        const pitch=clamp(Math.min(L.pitch,-F.lift+Math.max(0,L.pitch)*(1-F.lift)), -1.2,.53);
        let dx=-Math.sin(yaw)*dist*Math.cos(pitch), dz=-Math.cos(yaw)*dist*Math.cos(pitch);
        const limit=a.id==='home'?26.15:a.id==='paris'?36:Infinity;
        const clip=(p,d)=>d===0?1:(limit-Math.sign(d)*p)/Math.abs(d);
        const f=clamp(Math.min(clip(x,dx),clip(z,dz)),.01,1);
        main.position.set(x+dx*f,Math.min(a.gym?29.2:Infinity,Math.max(.65,h-dist*Math.sin(pitch)+(1-f)*4)),z+dz*f);
        main.lookAt(x,h,z);
        main.rotateX(L.kick*.012);
        see.inside=clamp((sim.R(main.position.y)+.7-Math.hypot(main.position.x,main.position.z)),0,1);
        return main;
      }
      const down = s === 'tumble' || s === 'over', want = down ? Math.max(y, 0) : y - (on ? sag : 0), k = v => 1 - Math.exp(-dt * v);
      wobble = down ? Math.min(1, wobble + dt * 2.2) : 0; const w = wobble * wobble * (3 - 2 * wobble);
      if (F.fresh || Math.abs(want - F.y) > 9) { F.th = th; F.y = want; F.r = r; F.fresh = false; } F.th += wrap(th - F.th) * k(20); F.y += (want - F.y) * k(down ? 9 : want < F.y ? 15 : 17); F.r += (r - F.r) * k(8);
      F.d += ((this.aiming ? (tall?3.9:3.1) : (tall?4.6:3.6)) + (c.gliding?.85:c.flip>0?.6:0) + (c.zoom > 0 ? 0.4 : 0) + w * 3.4 - F.d) * k(6);
      let yaw = L.yaw, pitch = L.pitch; if (w) { yaw += wrap(Math.PI - yaw) * w; pitch = lerp(pitch, -0.12, w); } // when she falls, step back and watch
      const a = F.th + yaw, cp = Math.cos(pitch), rx = -Math.cos(a), rz = Math.sin(a), sh = clamp(Math.sin(yaw) * 1.5, -1, 1) * (tall ? 0.3 : 0.5) * (1 - w), up = (tall ? 1.8 : 1.16) + L.dip * 0.5;
      const R = F.r + 0.1, X = Math.sin(F.th) * R + rx * sh - Math.sin(a) * cp * F.d, Y = Math.max(0.4, F.y + up - Math.sin(pitch) * F.d), W = Math.cos(F.th) * R + rz * sh - Math.cos(a) * cp * F.d;
      E.set(pitch + L.kick * 0.012, a + Math.PI, 0); main.quaternion.setFromEuler(E); main.position.set(X, Y, W);
      // the stick leans into the tree? swing round her, at the same distance, to where the air is
      const free = Y < sim.H + 1.5 ? sim.R(clamp(Y, 0, sim.H)) + 1.5 : 0;
      if (Math.hypot(X, W) < free) {
        B.set(0, 0, -F.d).applyQuaternion(main.quaternion).add(main.position); let x = X, z = W; const flat = Math.hypot(X - B.x, W - B.z) || 1;
        for (let i = 0; i < 4; i++) { const away = Math.hypot(x, z) || 1, room = Math.min(free - away, 3.4); if (room <= 0) break; x *= 1 + room * 0.9 / away; z *= 1 + room * 0.9 / away; const f = flat / (Math.hypot(x - B.x, z - B.z) || 1); x = B.x + (x - B.x) * f; z = B.z + (z - B.z) * f; }
        main.position.set(x, Y, z); main.lookAt(B); main.rotateX(L.kick * 0.012);
      }
      const deep = sim.R(clamp(Y, 0, sim.H)) + 0.9 - Math.hypot(main.position.x, main.position.z); see.inside = Y < sim.H + 0.6 ? clamp(deep / 0.9, 0, 1) : 0; // backed into the tree? then the tree politely gets out of the way
      L.roll *= Math.exp(-dt * 6); const roll = clamp(L.roll, -0.3, 0.3) + (c.gliding ? Math.sin(t * 5) * 0.015 : 0) + (c.stun > 0 ? Math.sin(t * 30) * 0.025 : 0);
      main.quaternion.multiply(Qr.setFromAxisAngle(Z, roll)); return main;
    },
    fur(sim, t) { balls.forEach((m, i) => { const b = sim.balls[i]; m.visible = !!b; if (b) { m.position.set(b.x, b.y, b.z); m.rotation.set(t * 9 + i, t * 7, 0); } }); },
    onLock(v) { locked = v; },
  };
  return api;
}
