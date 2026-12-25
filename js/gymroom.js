// What practice looks like: the kit on the floor, a marker over the next goal, a dotted
// line behind every jump and a chart on the wall that remembers the highest one.
import {T,Geo,mesh,glow,sign,canvasTex} from './gfx.js';
import {FEET} from './gym.js';
import {floorMaterial} from './floorplay.js';

const GOLD='#ffd24a', DOTS=90;

export function makeGym(room,sim,coach) {
  const arena=sim.arena;
  const g=new Geo();
  // a yoga mat, her size, with one end still rolled
  g.box(-8,0,16.6,5.2,.05,2.2,'#12a594').box(-8,.05,17.6,5.2,.008,.09,GOLD).box(-8,.05,15.6,5.2,.008,.09,GOLD);
  g.cyl(-10.8,-.9,16.6,.26,.26,2.2,['#0d7f72','#1cc4b0'],14,Math.PI/2);
  for(const [x,z,r] of [[-7.900,16.6,.24],[-7.560,16.260,.1],[-7.450,16.520,.1],[-7.460,16.790,.1],[-7.580,17.030,.1]]) g.cyl(x,.05,z,r,r,.012,'#fff6ea',14);
  // kitten dumbbells
  for(const [x,z,a,c] of [[-7.6,18.6,.4,'#e0364a'],[-9.3,18.8,-.2,'#2f6fd0']]) g.at(x,0,z,a,1,()=>{
    g.cyl(0,-.2,0,.055,.055,.9,'#c9ced8',8,0,0,Math.PI/2);
    for(const s of [-1,1]) g.ball(s*.42,.26,0,.26,c,12,.72,1,1);
  });
  // the boombox: every training montage has one
  g.at(-4.6,0,19.5,Math.PI+.35,1,()=>{
    g.box(0,0,0,2.7,1.45,.7,['#23262d','#454b58']).box(0,1.45,0,2.2,.12,.12,'#c9ced8').box(-1.05,1.3,0,.12,.25,.12,'#c9ced8').box(1.05,1.3,0,.12,.25,.12,'#c9ced8');
    for(const s of [-1,1]) g.cyl(s*.85,.26,.33,.42,.42,.08,'#c9ced8',20,Math.PI/2).cyl(s*.85,.32,.37,.33,.33,.08,'#15171c',20,Math.PI/2).ball(s*.85,.68,.43,.12,'#c9ced8',10);
    g.box(0,.5,.36,.72,.42,.05,'#8fb4a0').box(0,1.02,.36,.9,.14,.05,'#e0364a');
    for(let i=0;i<4;i++) g.box(-.3+i*.2,.24,.37,.13,.12,.06,GOLD);
  });
  // height chart up the wall beside the top shelf: one mark per foot
  const top=29.4, X=-26.55, Z=-22.6;
  g.box(X,0,Z,.12,top,1.5,'#fff6ea').box(X+.03,0,Z-.82,.14,top,.14,'#a8152b').box(X+.03,0,Z+.82,.14,top,.14,'#a8152b');
  for(let i=1;i*.5/FEET<top;i++) g.box(X+.08,i*.5/FEET-.04,Z+(i%2?-.52:-.35),.05,.08,i%2?.36:.7,'#33151a');
  const kit=mesh(g,floorMaterial);kit.frustumCulled=false;room.add(kit);
  const put=(m,x,y,z,ry)=>{m.position.set(x,y,z);m.rotation.y=ry;room.add(m);return m;};
  for(let i=1;i<=10;i++) put(sign(String(i),.8,.8,{bg:null,fg:'#a8152b',font:'600 90px Fredoka, sans-serif'}),X+.13,i/FEET+.02,Z+.4,Math.PI/2);
  put(sign('NO PAIN, NO TUNA',10,1.9,{bg:'#1b5a43',edge:GOLD}),26.7,11.6,16.8,-Math.PI/2);

  const best=mesh(new Geo().box(0,-.07,0,.1,.14,1.9,GOLD).cone(.05,-.3,-1.2,.3,.6,GOLD,4,Math.PI/2),glow);
  room.add(best);

  // the next goal: a ring on the furniture and an arrow bouncing over it, never hidden by the tree
  const halo=new T.Mesh(new T.RingGeometry(.78,1,48),new T.MeshBasicMaterial({color:GOLD,side:T.DoubleSide,transparent:true,depthWrite:false}));
  halo.rotation.x=-Math.PI/2;
  const arrow=new T.Mesh(new Geo().cone(0,0,0,.62,.85,[GOLD,'#ff9d1f'],20,Math.PI).cyl(0,.85,0,.24,.24,.6,[GOLD,'#fff0b0'],16).build(),new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthTest:false,opacity:.9}));
  arrow.renderOrder=5;
  room.add(halo,arrow);

  // chalk dots: where this jump has been
  const pos=new T.BufferAttribute(new Float32Array(DOTS*3),3);
  const trail=new T.Points(new T.BufferGeometry().setAttribute('position',pos),new T.PointsMaterial({color:'#ffffff',size:.17,transparent:true,depthWrite:false,map:canvasTex(32,32,c=>{c.fillStyle='#fff';c.beginPath();c.arc(16,16,14,0,7);c.fill();})}));
  // dots right in front of the camera would only be in the way
  trail.material.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\n gl_PointSize*=smoothstep(8.2,10.5,-mvPosition.z);');};
  trail.frustumCulled=false;room.add(trail);
  let n=0, gap=0, rest=9;
  return {
    landed(r) {
      rest=0;
      trail.material.color.set(r.news.length?GOLD:r.counts?'#ffffff':'#c9ced8');
    },
    update(t,dt,playing,camera) {
      const p=playing&&coach.target;
      halo.visible=arrow.visible=!!p;
      if(p) {
        const w=Math.min(p.w,p.d);
        halo.position.set(p.x,p.y+.07,p.z);halo.scale.setScalar(Math.max(.7,w)*(.9+.08*Math.sin(t*4)));
        halo.material.opacity=.55+.3*Math.sin(t*4);
        const far=camera.position.distanceTo(halo.position);
        arrow.position.set(p.x,p.y+2.1+.25*Math.sin(t*4),p.z);arrow.rotation.y=t*1.6;
        arrow.scale.setScalar(Math.min(1.7,.55+far*.032));
        arrow.material.opacity=Math.min(.9,Math.max(0,(far-3.5)*.4));
      }
      best.visible=coach.best.high>0;
      best.position.set(X+.12,coach.best.high,Z);
      const f=arena.from;
      if(f?.jumped) {
        if(rest>0) {n=0;rest=0;trail.material.color.set('#ffffff');gap=0;}
        gap-=dt;
        if(gap<=0 && n<DOTS) {gap=.045;pos.setXYZ(n++,arena.x,sim.cat.y+.55,arena.z);pos.needsUpdate=true;}
      } else rest+=dt;
      trail.geometry.setDrawRange(0,n);
      trail.material.opacity=.85*Math.max(0,1-Math.max(0,rest-1.4)/.9);
      trail.visible=trail.material.opacity>0&&n>1;
    },
  };
}
