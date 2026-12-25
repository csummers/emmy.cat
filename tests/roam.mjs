// node --experimental-default-type=module --test tests/roam.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Sim} from '../js/sim.js';
import {LEVELS} from '../js/levels.js';

const dt=1/120;
function game(def=LEVELS[0]) {
  const s=new Sim(def);
  s.explore();
  return s;
}
function advance(s,n,input={}) {
  for(let i=0;i<n;i++) s.step(dt,input);
}
function startAt(s,x,z) {
  const a=s.arena,c=s.cat;
  Object.assign(a,{x,z,vx:0,vz:0,support:a.floor});
  Object.assign(c,{r:Math.hypot(x,z),th:Math.atan2(x,z),y:0,vy:0,pad:a.floor,jumps:1});
}
// Aim for a perch from a nearby takeoff point. Physics controls the entire
// jump and landing. A second leap is needed to reach taller furniture.
function hop(s,p) {
  const a=s.arena,c=s.cat;
  for(let i=0;i<280;i++) {
    const dx=p.x-a.x,dz=p.z-a.z;
    s.step(dt,{wx:dx*.4,wz:dz*.4,jumpP:i===0 || i===57 && p.y>c.y-.3});
    assert.ok(Number.isFinite(c.r+c.y+c.vx+c.vy));
    if(i>65 && c.pad && Math.hypot(dx,dz)<.95 && Math.abs(c.y-p.y)<.1) return;
  }
  assert.fail('Missed '+p.name+' at '+p.y+', landed on '+c.pad?.name+' at '+c.y);
}

for(const def of LEVELS) test(def.id+' perches, treats and tree return',()=>{
  const s=game(def),a=s.arena;
  assert.equal(a.treats.length,3);
  for(const {p} of a.treats) {
    if(p.name==='Top perch') {
      startAt(s,-17.6,17);
      hop(s,a.pads.find(v=>v.name==='Cat perch'));
    } else if(p.name==='Observation deck') {
      startAt(s,p.x-3,p.z+3);
      hop(s,a.pads.find(v=>v.name==='Eiffel Tower'));
    } else {
      const r=Math.hypot(p.x,p.z);
      startAt(s,p.x*(1-4/r),p.z*(1-4/r));
    }
    hop(s,p);
  }
  assert.equal(a.found,3);
  const score=s.score;
  assert.ok(score>=450);
  s.explore();
  assert.equal(s.roaming,false);
  assert.equal(s.cat.pad,s.pads[0]);
  s.step(dt,{jumpP:true,jump:true,x:1});
  assert.ok(s.cat.vy>0);
  assert.equal(s.score,score);
  assert.equal(s.tries,3);
});

test('stepping off a footstool lands safely',()=>{
  const s=game(),a=s.arena;
  startAt(s,0,12);
  hop(s,a.pads.find(p=>p.name==='Footstool'));
  advance(s,110,{wx:1});
  assert.equal(s.cat.pad,a.floor);
  assert.equal(s.falls,0);
});
test('ice keeps momentum, brakes, and rebounds at the boards',()=>{
  const s=game(LEVELS[1]),a=s.arena;
  advance(s,90,{wx:1});
  const x=a.x;
  advance(s,45);
  assert.ok(a.skid && a.x>x+3);
  s.step(dt,{downP:true});
  advance(s,42);
  assert.equal(s.cat.vx,0);
  startAt(s,24,0);
  a.vx=10;
  advance(s,6);
  assert.ok(a.vx<0 && s.cat.r<=a.limit);
});
test('a moving perch carries Emmy and releases her when jumping',()=>{
  const s=game(),a=s.arena;
  const p=a.ride('Robot vacuum',13.4,.22,2,.65,2.1,2.1);
  startAt(s,p.x,p.z);
  Object.assign(s.cat,{pad:p,y:p.y});
  a.support=p;
  advance(s,240);
  assert.ok(Math.hypot(a.x-p.x,a.z-p.z)<.01);
  s.step(dt,{jumpP:true});
  assert.equal(a.support,null);
});
test('inward jump near tree resumes climb without resetting the run',()=>{
  const s=game();
  s.score=55;
  s.step(dt,{wz:-1,jumpP:true,jump:true});
  assert.ok(!s.roaming && s.cat.vy>0);
  assert.equal(s.score,55);
});
