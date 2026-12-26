// Authored encounters use relative heights so the route can still be regenerated.
export const stories = {
  home: ['Swat a candy cane to swing. Watch for the human with the spray bottle.', 'The sofa broke its fall. The human broke the silence.', 'Sofa flattened'],
  mall: ['Slide under the guard’s snowballs. Break a snowflake to leave a spring.', 'The rink is now a snow globe. Security is on thin ice.', 'Rink buried'],
  whitehouse: ['Catch the laser dot. Jump when the searchlight sweeps past.', 'The entire lawn is lit up. The suspect has vanished.', 'Cover blown'],
  rockefeller: ['Ring a bell to light up the plaza. Pigeons travel in packs.', 'One kitten just switched on every light in Manhattan.', 'Grid overloaded'],
  london: ['Ride the red buses. The umbrellas show which way the gust will blow.', 'An umbrella has been sighted over Westminster.', 'Umbrellas airborne'],
  market: ['Ride the train. Aim for a nutcracker’s open mouth to set off a cascade.', 'The express is now delivering gingerbread by air.', 'Express derailed'],
  paris: ['Jump through glowing wreaths to reverse gravity for a moment. Steer as you rise.', 'Gravity has resigned. The decorations are heading for the roof.', 'Gravity dismissed'],
  rio: ['Follow the swing of the boat. Jump against the lean to stay on course.', 'The lagoon has a new wave pool. The swans are furious.', 'Lagoon flooded'],
  sydney: ['Gulls steal ornaments, even catnip. Swat a thief to recover its prize.', 'An entire flock has left for New Zealand.', 'Beach evacuated'],
  northpole: ['Santa rehangs broken ornaments. Knock them down again for a bonus.', 'Santa surrendered. The sleigh is raining presents.', 'Workshop closed'],
};

export function stage(s) {
  const id = s.def.id;
  const route = s.main.filter(p => !p.ring && !p.mv && p.kind !== 'nap');
  const at = f => route.reduce((a,b) => Math.abs(b.y-f*s.H) < Math.abs(a.y-f*s.H) ? b : a);
  // Preserve ornament budgets and never move a collectible or a power-up.
  const used = new Set();
  function feature(f, type, side) {
    const p = at(f), th = p.th + side * (p.w + .15) / s.R(p.y), y = p.y + 1;
    const dist = o => Math.hypot(o.y-y, 2*Math.sin((o.th-th)/2)*s.R(y));
    const nearest = s.orns.filter(o => !used.has(o) && !['pickle','catnip','special'].includes(o.type))
      .sort((a,b) => dist(a)-dist(b))[0];
    if (!nearest) return;
    if (!s.orns.some(o => o !== nearest && dist(o)<.88)) Object.assign(nearest,{th,y});
    nearest.type = type;
    used.add(nearest);
  }
  feature(.12, id === 'mall' ? 'flake' : 'bell', 1);
  feature(.38, 'cane', -1);
  feature(.65, id === 'rockefeller' ? 'bell' : 'flake', 1);
  feature(.86, 'gold', -1);
  if (id === 'paris') for (const f of [.23,.51,.78]) {
    const p = at(f);
    if (!s.wreaths.some(w => Math.abs(w.y-p.y)<2)) s.wreaths.push({th:p.th, y:p.y+1.6,t:0});
  }
  if (id === 'london') for (const f of [.24,.77]) {
    const p = at(f);
    Object.assign(p,{kind:'mover',mv:'osc',amp:1.1/s.R(p.y),spd:1.25,ph:0});
  }
  if (id === 'rockefeller') {
    const birds = s.haz.filter(h => h.kind==='bird');
    for (const h of birds.slice(1,3)) for (const side of [-1,1])
      s.haz.push({...h,th:h.th+side*.47,y0:h.y0+side*.7});
  }
  s.strands = [.21,.48,.74].map(f => {
    const p = at(f);
    return {th:p.th,y:p.y+.65,trail:[],length:0,paid:0,done:false}; // the loose end of a string of lights
  });
  s.pursuer = ['home','mall','northpole'].includes(id) ? {th:-1.6, y:0} : null;
  s.search = id==='whitehouse' ? {th:Math.PI, cooldown:0} : null;
  s.repairTime = 7;
  s.carryTime = 2;
  s.drift = 0;
}

// A gull physically carries its prize. It drops the same collectible on defeat or timeout.
export function release(s,h,caught) {
  const o = h.carry;
  if (!o) return;
  h.carry = null;
  o.carried = false;
  if (caught) s.knock(o,2,4,2);
  else { o.th=o.homeTh; o.y=o.homeY; s.place(o); o.restore=true; }
}

export function encounter(s,dt) {
  const c=s.cat, id=s.def.id;
  if (s.pursuer) {
    const p=s.pursuer;
    p.th += Math.sign(s.dx(p.th)) * -Math.min(Math.abs(s.dx(p.th)),dt*5.4)/s.R(c.y);
    p.y = id==='northpole' ? Math.max(0,c.y-3) : 0;
  }
  if (s.search) {
    const a=s.search;
    a.th+=dt*.62; a.cooldown-=dt;
    if (c.y>3 && c.pad && Math.abs(s.dx(a.th))<.62 && a.cooldown<=0) {
      a.cooldown=3;
      s.hurt(1,'beam');
    }
  }
  if (id==='northpole' && (s.repairTime-=dt)<=0) {
    s.repairTime=5;
    const o=s.orns.filter(o => o.s===2 && !o.repaired && ['bauble','stripe','ginger'].includes(o.type))
      .sort((a,b)=>Math.abs(a.homeY-c.y)-Math.abs(b.homeY-c.y))[0];
    if (o) {
      Object.assign(o,{s:0,done:false,th:o.homeTh,y:o.homeY,repaired:true,restore:true});
      s.place(o); s.emit('repair',{o});
    }
  }
  if (id==='sydney') {
    s.carryTime-=dt;
    for (const h of s.haz) if (h.kind==='bird') {
      if (h.carry) {
        h.carry.th=h.th; h.carry.y=h.y-.35; s.place(h.carry);
        if (h.dead || (h.drop-=dt)<0) release(s,h,!!h.dead);
      } else if (!h.dead && s.carryTime<=0 && Math.abs(c.y-h.y)<8) {
        const prey=s.orns.filter(o=>!o.s && !o.carried && !['special','pickle'].includes(o.type) &&
          Math.abs(h.y-o.y)<2.3 && Math.abs(Math.sin((h.th-o.th)/2))*2*s.R(h.y)<2)
          .sort((a,b)=>Number(b.type==='catnip')-Number(a.type==='catnip'))[0];
        if (prey) {h.carry=prey; h.drop=5; prey.carried=true;s.carryTime=3;s.emit('theft',{o:prey});}
      }
    }
  }
  for (const w of s.strands) {
    if (!w.trail.length && Math.hypot(s.dx(w.th),w.y-c.y-.5)<1.25) {
      w.trail.push([w.th,w.y,0]); s.gain(45,w.th,w.y,'lights'); s.emit('snag',{w});
    }
    if (!w.trail.length || w.done) continue;
    const [th,y]=w.trail[w.trail.length-1], d=Math.hypot(s.dx(th),y-c.y-.5);
    if (d>5) {w.done=true; continue;}
    if (d<.7) continue;
    w.length+=d; w.trail.push([c.th,c.y+.5,c.in]);
    const n=Math.floor(w.length/LIGHTS.every);
    if (n>w.paid) {w.paid=n; s.gain(20+n*5,c.th,c.y+1,'lights'); s.emit('unwind',{w});}
    if (w.length>=LIGHTS.long) {w.done=true; s.gain(250,c.th,c.y+1,'lights'); s.emit('unravelled',{w});}
  }
}
// How far a string unwinds behind her, and how often it pays.
export const LIGHTS={long:50, every:10};
export function letGo(s) { for (const w of s.strands) if (w.trail.length) w.done=true; }
