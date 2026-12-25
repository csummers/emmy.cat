// A clumsy thumb plays every tree through the real camera and steering code: short taps,
// late reactions and a wandering stick. Usage: node tests/thumbs.mjs [touch|keys] [runs] [level ids...]
import {Sim, rng, clamp} from '../js/sim.js';
import {makePov} from '../js/pov.js';
import {LEVELS} from '../js/levels.js';
const [how='touch', runs='10', ...ids]=process.argv.slice(2), dt=1/60;
const quiet=new Proxy({}, {get:()=>()=>{}});
export function thumb(sim, pov, seed) {
  const r=rng(seed), seen=[], inp={}; let tapEnd=0, nextTap=0, stood=0, wobble=0, wobbleT=0, f=0, st=0;
  return t => {
    const c=sim.cat, n=sim.next;
    // What the player sees is a good third of a second old by the time the thumb moves.
    seen.push({t, d:n.ring?0:sim.dx(n.th,n.y), up:n.y-c.y, w:n.ring?9:n.w, pad:!!c.pad, vy:c.vy, yaw:pov.look.yaw});
    while(seen.length>1 && seen[1].t<=t-.36) seen.shift();
    const v=seen[0];
    if((wobbleT-=dt)<0){ wobbleT=.25+r()*.4; wobble=(r()-.5)*2; }
    const go=Math.abs(v.d)>v.w*.55 ? Math.sign(v.d) : 0;
    const a=Math.atan2(-Math.cos(v.yaw)*go, Math.sin(v.yaw)*go)+wobble;
    f=go?clamp(Math.cos(a)*1.2,-1,1):0; st=go?clamp(Math.sin(a)*1.2,-1,1):0;
    if(Math.abs(f)<.2) f=0; if(Math.abs(st)<.2) st=0;
    inp.jumpP=false;
    // Jump when standing within reach, and again when the first jump starts to sink.
    stood=c.pad?stood+dt:0;
    const near=Math.abs(v.d)<v.w+3.4 || stood>1.2;
    if(t>nextTap && ((v.pad && near) || (!v.pad && v.vy<1 && v.up>-.2))) {
      nextTap=t+.42+r()*.35;
      if(r()>.12){ inp.jumpP=true; tapEnd=t+.07+r()*.09; } // sometimes the thumb misses the button
    }
    inp.jump=t<tapEnd;
    pov.drift(dt,sim,!!(f||st),f<0&&!st);
    inp.x=sim.assist(pov.steer(f,st,sim)); inp.nudged=!f&&!st;
    return inp;
  };
}
let bad=0; const sum={win:0,falls:0,slips:0,n:0};
for(const def of LEVELS) if(!ids.length||ids.includes(def.id)) {
  const o={win:0,falls:0,slips:0,time:0,far:0};
  for(let k=0;k<+runs;k++){
    const sim=new Sim(def); sim.easy=how==='touch';
    const pov=makePov({canvas:{},$:()=>({}),audio:quiet,world:{add(){}},touchy:()=>true}); pov.fresh(sim);
    const play=thumb(sim,pov,900+k*77); let t=0,best=0;
    for(;t<240 && !['win','over'].includes(sim.cat.state);t+=dt){
      const inp=play(t); sim.step(dt/2,inp); inp.jumpP=false; sim.step(dt/2,inp);
      for(const e of sim.ev) if(e.t==='slip') o.slips++; sim.ev.length=0; best=Math.max(best,sim.cat.y/sim.H);
    }
    const won=sim.cat.state==='win'; o.win+=won; o.falls+=sim.falls; o.time+=t; o.far+=Math.min(1,best);
  }
  const n=+runs; sum.win+=o.win; sum.falls+=o.falls; sum.slips+=o.slips; sum.n+=n; if(o.win<n*.8) bad++;
  console.log(def.id.padEnd(12),`won ${o.win}/${n}`,`falls ${(o.falls/n).toFixed(1)}`,`slips ${(o.slips/n).toFixed(1)}`,`time ${(o.time/n).toFixed(0)}s`,`height ${(o.far/n*100).toFixed(0)}%`);
}
if(how==='touch' && bad) process.exitCode=1;
