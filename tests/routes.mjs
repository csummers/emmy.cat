import {climber} from './climb.mjs';
import {Sim} from '../js/sim.js';
import {LEVELS} from '../js/levels.js';
for (const def of LEVELS) {
  const s=new Sim(def), drive=climber(), input={}, route=[];
  for(let i=0;i<120*65 && !['win','over'].includes(s.cat.state);i++) {
    drive(s,input);s.step(1/120,input);
    for(const e of s.ev)if(['land','grab','fall','nap','iceboost','wreath','hurt','respawn','spring','starhit'].includes(e.t))route.push(e.p?.id??e.t);
    s.ev.length=0;
  }
  console.log(def.id,s.cat.state,s.time.toFixed(1),s.percent,s.cp.id,route.slice(0,38).join(','));
  if(s.cat.state!=='win')process.exitCode=1;
}
