// Gravy (the fat cat) and Biscuit (the dog): in the way, never in earnest.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Sim} from '../js/sim.js';
import {LEVELS} from '../js/levels.js';
import {GRAVY} from '../js/friends.js';

const still = {x:0,jump:false,jumpP:false,downP:false,swatP:false};
const run = (s,secs,inp=still,seen=[]) => {
  for(let i=0;i<secs*120;i++) {
    s.step(1/120,typeof inp==='function'?inp(s):{...inp});
    seen.push(...s.ev.splice(0).map(e=>e.t));
  }
  return seen;
};
const beside = (s,g,side) => {
  s.loaf=s.loafs.indexOf(g);
  Object.assign(s.cat,{th:g.p.th+(g.x+side*(GRAVY.w+.3))/s.R(g.p.y),y:g.p.y,pad:g.p,vx:0,vy:0,safeY:g.p.y,inv:99});
};
const nearDog = (s,far) => {
  s.explore();
  const d=s.dog, k=1+far/Math.hypot(d.x,d.z);
  s.arena.stand(s,d.x*k,d.z*k,s.arena.floor,0);
};

for(const def of LEVELS) {
  test(`${def.id}: Gravy lies on ordinary boughs with a short way on`,()=>{
    const s=new Sim(def);
    assert.ok(s.loafs.length>=1);
    for(const g of s.loafs) {
      assert.ok(!g.p.ring && !g.p.mv && g.p.main);
      assert.ok(!s.haz.some(h=>h.pad===g.p));
    }
  });
  test(`${def.id}: Gravy gives way when pushed, from either side`,()=>{
    for(const side of [-1,1]) {
      const s=new Sim(def), g=s.loafs[0]; s.wind=0; s.windT=99; s.lobT=99;
      beside(s,g,side);
      const seen=run(s,1.2,()=>({...still,x:-side*.8}));
      assert.ok(seen.includes('shove') || seen.includes('belly'),seen.join());
    }
  });
  test(`${def.id}: Biscuit has a free spot inside the room and away from the start`,()=>{
    const s=new Sim(def), d=s.dog, c=s.cat;
    assert.ok(d.r>d.trunk && d.r<s.arena.limit);
    assert.ok(Math.hypot(d.x-Math.sin(c.th)*c.r,d.z-Math.cos(c.th)*c.r)>4);
    assert.deepEqual(run(s,4).filter(t=>['bark','chase'].includes(t)),[]);
  });
}
test('landing on Gravy bounces her, scores once and saves her place',()=>{
  const s=new Sim(LEVELS[3]), g=s.loafs[0], c=s.cat;
  s.loaf=0;
  Object.assign(c,{th:g.p.th+g.x/s.R(g.p.y),y:g.p.y+.85,pad:null,vy:-2,safeY:g.p.y,coy:0,hangCd:9});
  const seen=run(s,.1);
  assert.ok(seen.includes('belly'));
  assert.ok(c.vy>8);
  assert.equal(s.cp,g.p);
  assert.equal(s.tries,3);
});
test('Biscuit puts up with her at a distance',()=>{
  const s=new Sim(LEVELS[0]); nearDog(s,5.5);
  assert.deepEqual(run(s,4).filter(t=>['bark','chase'].includes(t)),[]);
});
test('too close: he barks first, then chases, and catching her costs nothing',()=>{
  const s=new Sim(LEVELS[0]); nearDog(s,2.4);
  const seen=run(s,4);
  assert.ok(seen.indexOf('bark')>=0 && seen.indexOf('bark')<seen.indexOf('chase'));
  assert.ok(seen.includes('lick'));
  assert.equal(s.tries,3); assert.equal(s.cat.state,'play'); assert.equal(s.falls,0);
});
test('backing off after the first bark settles it',()=>{
  const s=new Sim(LEVELS[0]); nearDog(s,2.4);
  assert.ok(run(s,.3).includes('bark'));
  const a=s.arena, k=1+7/Math.hypot(s.dog.x,s.dog.z);
  a.stand(s,s.dog.x*k,s.dog.z*k,a.floor,0);
  assert.ok(!run(s,3).includes('chase'));
});
test('she can always outrun him, and getting up on something ends it',()=>{
  const s=new Sim(LEVELS[0]); nearDog(s,2.4);
  assert.ok(run(s,1.4).includes('chase'));
  const p=s.arena.pads.find(q=>q.name==='Sofa'); s.arena.stand(s,p.x,p.z,p,0);
  const seen=run(s,5);
  assert.ok(seen.includes('phew')); assert.ok(!seen.includes('lick'));
  assert.ok(['home','sit','foiled'].includes(s.dog.st));
});
test('no dog at jumping practice',()=>assert.equal(new Sim({...LEVELS[0],gym:true}).dog,null));
