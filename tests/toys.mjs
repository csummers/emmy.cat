// The laser dot, the boxes, the loose lights, the robot vacuum and the sleeping human: optional, and free of charge.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Sim} from '../js/sim.js';
import {LEVELS} from '../js/levels.js';
import {LIGHTS} from '../js/mischief.js';

const DT=1/120, still={x:0,jump:false,jumpP:false,downP:false,swatP:false};
const run=(s,secs,inp=still,seen=[])=>{
  for(let i=0;i<secs*120;i++) {
    s.step(DT,typeof inp==='function'?inp(s,i):{...inp});
    seen.push(...s.ev.splice(0).map(e=>e.t));
  }
  return seen;
};
const calm=def=>{const s=new Sim(def);s.haz=[];s.lobT=s.windT=1e9;return s;};
const put=(s,p,th=p.th)=>Object.assign(s.cat,{th,y:p.y,pad:p,vx:0,vy:0,safeY:p.y,in:p.in||0});
const inside=(p,x,z,m=0)=>{const dx=x-p.x,dz=z-p.z;return Math.abs(dx*p.cos-dz*p.sin)<p.w+m&&Math.abs(dx*p.sin+dz*p.cos)<p.d+m;};
const go=(s,x,z,k=1)=>{const a=s.arena,dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,dz)||1;return {...still,wx:dx/d*k,wz:dz/d*k};};
const mount=s=>{
  if(!s.roaming) s.explore();
  const v=s.vac,k=1+3/Math.hypot(v.x,v.z);s.arena.stand(s,v.x*k,v.z*k,s.arena.floor,0);
  let i=0;while(!v.riding(s)&&i++<600) s.step(DT,go(s,v.x,v.z));
  s.ev.length=0;
  return v.riding(s);
};

for(const def of LEVELS) {
  test(`${def.id}: boxes sit on plain boughs, away from trouble`,()=>{
    const s=new Sim(def);
    assert.ok(s.boxes.length>=1);
    for(const b of s.boxes) {
      assert.ok(['branch','stout','ice'].includes(b.p.kind)&&!b.p.mv&&!b.p.ring);
      assert.ok(!s.haz.some(h=>h.pad===b.p)&&!s.loafs.some(g=>g.p===b.p));
    }
  });
  test(`${def.id}: the red dot leads her up the tree, then the battery dies`,()=>{
    const s=calm(def);s.boxes=[];s.dotT=0;put(s,s.main[1]);const seen=[],from=s.cat.y;let last=0;
    for(let k=0;k<40&&!seen.includes('battery');k++) {
      run(s,.4,still,seen);
      if(!s.dot) {const i=s.main.indexOf(s.cat.pad);put(s,s.main[Math.max(1,i+1)]);continue;}
      const p=s.main[s.dot.i];assert.ok(p.y>=last);last=p.y;put(s,p,s.dot.th);
    }
    assert.ok(seen.includes('battery'));assert.equal(seen.filter(e=>e==='dot').length,5);
    assert.ok(s.cat.y>from+5);assert.equal(s.tries,3);
  });
  test(`${def.id}: the vacuum cleans the floor without climbing the furniture`,()=>{
    const s=new Sim(def),v=s.vac;let far=0,x=v.x,z=v.z;
    for(let i=0;i<60*120;i++) {
      v.step(s,DT);s.ev.length=0;
      if(i%120===0) {far+=Math.hypot(v.x-x,v.z-z);x=v.x;z=v.z;}
      assert.ok(Math.hypot(v.x,v.z)>s.R(0)+1.5);
      for(const p of s.arena.pads) if(p!==v.pad&&p.solid&&p.y>.2) assert.ok(!inside(p,v.x,v.z,.6),`inside ${p.name}`);
    }
    assert.ok(far>60,`went ${far.toFixed(0)}`);
  });
  test(`${def.id}: she can drive it, and one jump gets her off it`,()=>{
    for(const stick of [0,1]) {
      const s=calm(def),v=s.vac;assert.ok(mount(s),'on board');
      const seen=run(s,5,()=>{const b=Math.atan2(v.x,v.z)+.3,x=Math.sin(b)*v.orbit-v.x,z=Math.cos(b)*v.orbit-v.z,q=Math.hypot(x,z);return {...still,wx:x/q,wz:z/q};});
      assert.ok(v.riding(s));assert.ok(v.far>20,`far ${v.far}`);assert.ok(!seen.includes('jump'));
      const a=v.yaw+.8;
      const off={...still,wx:stick*Math.sin(a),wz:stick*Math.cos(a)};
      s.step(DT,{...off,jumpP:true,jump:true});run(s,1.3,stick?(q,i)=>i<60?off:still:still);
      assert.ok(!v.riding(s),'landed back on it');assert.equal(s.tries,3);
    }
  });
  test(`${def.id}: Biscuit runs from the vacuum`,()=>{
    const s=calm(def),v=s.vac,d=s.dog;assert.ok(mount(s));let near=99;const seen=[];
    for(let i=0;i<30*120&&!seen.includes('flee');i++) { // round the tree, not through it
      const a=Math.atan2(v.x,v.z),t=Math.atan2(d.x,d.z),w=Math.atan2(Math.sin(t-a),Math.cos(t-a)),b=a+Math.sign(w)*Math.min(.5,Math.abs(w)),r=Math.max(v.orbit,Math.hypot(d.x,d.z));
      const x=Math.sin(b)*r-v.x,z=Math.cos(b)*r-v.z,q=Math.hypot(x,z)||1;run(s,DT,{...still,wx:x/q,wz:z/q},seen);
    }
    assert.ok(seen.includes('flee'));assert.ok(!seen.includes('caught'));
    s.step(DT,{...still,jumpP:true});run(s,14);assert.notEqual(d.st,'flee');assert.equal(s.tries,3);
  });
  test(`${def.id}: the sleeper can be robbed by anyone who waits for the snoring`,()=>{
    const s=calm(def),z=s.sleeper,a=s.arena;s.explore();
    if(z.home) {const c=a.pads.find(p=>p.name==='Cushion');a.stand(s,c.x,c.z,c,0);}
    else {
      for(const p of a.pads) if(p.solid&&p!==s.vac.pad) assert.ok(!inside(p,z.px,z.pz,.3),`plate under ${p.name}`);
      const r=Math.hypot(z.px,z.pz),k=1-3.4/r;a.stand(s,z.px*k,z.pz*k,a.floor,0);
    }
    const seen=[];
    for(let i=0;i<60*120&&!z.got;i++) {
      const move=z.st==='deep'&&z.near, far=Math.hypot(z.px-a.x,z.pz-a.z);
      run(s,DT,move||!z.near?{...go(s,z.px,z.pz,.8),jumpP:z.home&&s.cat.pad&&s.cat.y<z.py-.3&&far<5,jump:true}:still,seen);
    }
    assert.ok(z.got);assert.ok(seen.includes('cookies'));assert.ok(!seen.includes('scold'));assert.equal(s.tries,3);
  });
}

test('a box is armour, a nap spot and a springboard',()=>{
  const s=calm(LEVELS[3]),b=s.boxes[0],c=s.cat;put(s,b.p);Object.assign(c,{pad:null,y:c.y+.8,vy:-1,hangCd:9});const seen=run(s,1.4);
  assert.equal(c.box,b);assert.ok(seen.includes('boxed')&&seen.includes('sits'));assert.equal(s.cp,b.p);
  c.inv=0;assert.equal(s.hurt(1,'test'),false);assert.equal(s.tries,3);assert.equal(c.box,b);
  s.step(DT,{...still,jumpP:true,jump:true});assert.equal(c.box,null);assert.ok(c.vy>s.phy.jump);
});
test('a box she has seen before lets her walk past',()=>{
  const s=calm(LEVELS[3]),b=s.boxes[0],c=s.cat;b.hits=1;put(s,b.p,b.p.th-1/s.R(b.p.y));
  run(s,.5,{...still,x:.5});assert.equal(c.box,null);
});
test('a string of lights unwinds behind her, pays as it goes, and comes to an end',()=>{
  const s=calm(LEVELS[3]),w=s.strands[0],c=s.cat;s.boxes=[];s.fly=()=>{};c.th=w.th;c.y=w.y-.5;const seen=[];c.pad=null;
  for(let i=0;i<80*120&&!w.done;i++) {Object.assign(c,{th:w.th+Math.sin(i/120)*.9,y:w.y-.5,vy:0,pad:null});s.env?.(0);seen.push(...s.ev.splice(0).map(e=>e.t));s.step(DT,{...still});}
  assert.ok(w.done);assert.ok(w.length>=LIGHTS.long);assert.ok(seen.filter(e=>e==='unwind').length>=4);assert.ok(w.trail.length<=74);
});
test('moving when the snoring stops only gets her put down',()=>{
  const s=calm(LEVELS[3]),z=s.sleeper,a=s.arena;s.explore();const r=Math.hypot(z.px,z.pz),k=1-3.4/r;a.stand(s,z.px*k,z.pz*k,a.floor,0);
  let i=0;while(z.st!=='peek'&&i++<3000) s.step(DT,{...still});assert.equal(z.st,'peek');
  const before=s.score,seen=run(s,.6,{...still,wx:1,wz:0});
  assert.ok(seen.includes('scold'));assert.equal(s.tries,3);assert.ok(s.score>=before);assert.ok(!z.got);
});
test('holding still while he looks earns a little something',()=>{
  const s=calm(LEVELS[3]),z=s.sleeper,a=s.arena;s.explore();const r=Math.hypot(z.px,z.pz),k=1-3.4/r;a.stand(s,z.px*k,z.pz*k,a.floor,0);
  assert.ok(run(s,8).includes('statue'));assert.ok(s.score>0);
});
test('the toys stay out of jumping practice',()=>{
  const s=new Sim({...LEVELS[0],gym:true});assert.equal(s.vac,null);assert.equal(s.boxes.length,0);assert.equal(s.dog,null);run(s,1);assert.equal(s.dot,null);
});
