// node --experimental-default-type=module --test tests/gym.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Sim,clamp} from '../js/sim.js';
import {LEVELS} from '../js/levels.js';
import {Practice,DRILLS,FEET} from '../js/gym.js';

const dt=1/120;
function gym(easy=false) {
  const s=new Sim({...LEVELS[0],gym:true});
  s.easy=easy;
  s.arena.enter(s);
  return {s,a:s.arena,coach:new Practice(s.arena)};
}
const inside=(p,x,z,rim)=>{ // the spot on perch p nearest to x,z
  const dx=x-p.x,dz=z-p.z;
  const u=clamp(dx*p.cos-dz*p.sin,rim-p.w,p.w-rim), v=clamp(dx*p.sin+dz*p.cos,rim-p.d,p.d-rim);
  return [p.x+u*p.cos+v*p.sin,p.z-u*p.sin+v*p.cos];
};
// Run to the near edge, jump, jump again on the way, hold to glide. Only ever uses the controls.
function leapTo(g,p,second=.45,pounce=false) {
  const {s,a,coach}=g, c=s.cat, rim=Math.min(.35,p.w*.5);
  const out=[];
  let phase=pounce?'charge':'run', t=0, air=0, twice=false;
  for(;t<9;t+=dt) {
    const goal=inside(p,a.x,a.z,rim), edge=a.support===a.floor||!a.support?goal:inside(a.support,...goal,.3);
    const aim=phase==='run'&&a.support!==a.floor?edge:goal;
    const dx=aim[0]-a.x,dz=aim[1]-a.z,d=Math.hypot(dx,dz);
    const full=Math.max(d,phase==='run'?.05:.8), input={wx:dx/full,wz:dz/full,jump:true,jumpP:false,charge:false};
    if(phase==='charge') {input.charge=t<.8;input.wx=input.wz=0;if(t>=.8)phase='air';}
    else if(phase==='run' && (a.support===a.floor?Math.hypot(goal[0]-a.x,goal[1]-a.z)<3.2:d<.45)) {input.jumpP=true;phase='air';}
    else if(phase==='air') {air+=dt;if(!twice&&air>second){input.jumpP=twice=true;}}
    s.step(dt,input);
    for(const e of s.ev.splice(0)) if(e.t==='leap' && e.jumped) {out.push(coach.land(e));if(phase==='air'){assert.equal(e.p.name+e.p.y,p.name+p.y);return out.at(-1);}}
    assert.ok(Number.isFinite(a.x+a.z+c.y));
  }
  assert.fail('never landed on '+p.name);
}
const find=(a,name,y)=>a.pads.find(p=>p.name===name&&(y===undefined||p.y===y));
const LONG=[['Footstool',2.05],['Sofa back'],['Wall shelf',9.1],['Wall shelf',13.1],['Bookshelf'],['Wall shelf',18.6],
  ['Curtain rail'],['Wall shelf',21.6],['Wall shelf',23.3],['Wall shelf',24.5],['Wall shelf',25.4],['Top shelf']];

for(const easy of [false,true]) test((easy?'thumbs':'keys')+': the long way round reaches the top shelf',()=>{
  const g=gym(easy);
  for(const [name,y] of LONG) leapTo(g,find(g.a,name,y));
  assert.equal(g.s.cat.y,26.4);
  assert.equal(g.coach.best.high,26.4);
  assert.equal(g.coach.best.row,LONG.length);
  assert.ok(g.coach.best.done.includes('top'));
});

test('the steep way over the TV ends in a pounce',()=>{
  const g=gym(), at=(n,y)=>find(g.a,n,y);
  g.a.stand(g.s,-17.5,17,g.a.floor,0);
  for(const p of [at('Cat perch'),at('Top perch'),at('Wall shelf',13.4),at('TV'),at('Wall shelf',18.7)]) leapTo(g,p);
  leapTo(g,at('Top shelf'),.5,true);
  assert.equal(g.s.cat.y,26.4);
});

test('one trip to the top and one flying leap finish every drill',()=>{
  const g=gym(), at=(n,y)=>find(g.a,n,y), done=[];
  assert.equal(g.coach.target.name,'Footstool');
  for(const [n,y] of LONG) done.push(...leapTo(g,at(n,y)).drills.map(d=>d.id));
  assert.deepEqual(['stool','sofa','books','row6','top'].filter(id=>!done.includes(id)),[]);
  const long=leapTo(g,at('Crash mat'),1.1); // off the top shelf and all the way down the room
  assert.ok(long.far*FEET>12,'top shelf to crash mat was '+(long.far*FEET).toFixed(1)+' ft');
  done.push(...long.drills.map(d=>d.id));
  assert.equal(new Set(done).size,DRILLS.length);
  assert.ok(g.coach.complete);
  assert.equal(g.coach.target,null);
});

test('the floor ends a streak and sets no record; shuffling on the sofa is not a jump',()=>{
  const {a,coach}=gym(), p=find(a,'TV console'), from={p:a.floor,x:0,z:0,y:0};
  coach.land({p,from,jumped:true,d:4});
  coach.land({p:find(a,'Footstool'),from:{p},jumped:true,d:10});
  assert.deepEqual([coach.row,coach.best.far],[2,10]);
  assert.ok(coach.land({p:a.floor,from:{p},jumped:true,d:40}).floor);
  assert.deepEqual([coach.row,coach.best.row,coach.best.far],[0,2,10]);
  coach.land({p:find(a,'Blanket'),from:{p:find(a,'Sofa')},jumped:true,d:9});
  coach.land({p,from:{p:find(a,'Footstool')},jumped:false,d:30});
  assert.deepEqual([coach.row,coach.best.far],[0,10]);
});

test('practice never turns into the climb, and again goes back to the last jump',()=>{
  const {s,a}=gym(), p=find(a,'Bookshelf');
  a.stand(s,0,7.2,a.floor,Math.PI);
  for(let i=0;i<60;i++) s.step(dt,{wz:-1,jumpP:!i,jump:true});
  assert.ok(s.roaming); s.explore(); assert.ok(s.roaming); assert.equal(a.treats.length,0);
  a.stand(s,p.x,p.z,p,Math.PI);
  for(let i=0;i<400;i++) s.step(dt,{wz:-1,jumpP:i===20,jump:true});
  assert.equal(s.cat.pad,a.floor);
  a.again(s);
  assert.equal(s.cat.pad,p); assert.equal(s.cat.y,17);
  for(let i=0;i<30;i++) s.step(dt,{});
  assert.equal(s.cat.pad,p);
});

test('with thumbs she stops at the edge of the furniture',()=>{
  for(const easy of [true,false]) {
    const {s,a}=gym(easy), p=find(a,'Bookshelf');
    a.stand(s,p.x,p.z,p,0);
    for(let i=0;i<240;i++) s.step(dt,{wx:-1});
    assert.equal(s.cat.pad===p,easy);
  }
});

test('ordinary exploring keeps its perches and its fish',()=>{
  const s=new Sim(LEVELS[0]);
  assert.equal(s.arena.treats.length,3);
  assert.ok(!find(s.arena,'Top shelf'));
  assert.equal(DRILLS.length,8);
});
