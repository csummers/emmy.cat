import { T, Geo, mesh, glow, dots, thin, lit2, rgb } from './gfx.js';

// These platforms share their footprints and elevation with the physics.
export function furnish(A) {
  const {arena,g}=A;
  if(arena.id==='rio') {
    g.cyl(0,-.69,0,18.6,18.6,.64,'#7d4829',72);
    for(let i=0;i<72;i++) {
      const a=i*Math.PI/36;
      g.at(0,0,0,a,1,()=>{
        for(let j=0;j<7;j++) g.box(0,-.06,11.6+j,1.01+j*.086,.07,.965,
          (i+j)%3?'#c28b54':'#d29d67');
        g.box(0,0,18.38,1.63,.3,.42,i%2?'#e54436':'#fff6df');
      });
    }
  }
  for(const p of arena.pads) {
    const h=p.y,w=p.w*2,d=p.d*2;
    g.at(p.x,0,p.z,Math.atan2(p.sin,p.cos),1,()=>{
      switch(p.name) {
        case 'Podium':
          g.box(0,0,0,w,h,d,['#2761a8','#86cdff']).box(0,h-.22,0,w+.04,.22,d+.04,'#f3fcff');
          for(const s of [-1,1]) g.box(0,h*.3,s*p.d,w,.15,.04,'#fff4cf');
          break;
        case 'Park bench':
          for(let i=0;i<5;i++) g.box(0,h-.21,i*.4-.8,w,.21,.37,'#b97749');
          for(const x of [-1.8,1.8]) g.box(x,0,0,.25,h-.21,1.65,'#204035');
          g.box(0,h,.94,w,.92,.18,'#8c472b');
          break;
        case 'Cargo crate':
          g.box(0,0,0,w,h,d,['#8c4526','#c98b4e']);
          for(const s of [-1,1]) g.box(s*1.06,0,0,.24,h+.03,d+.05,'#514239');
          for(const y of [.12,h-.28]) g.box(0,y,0,w+.06,.16,d+.06,'#f2bd77');
          break;
        case 'Giant present':
          g.box(0,0,0,w,h,d,h===3?'#17654d':'#bb1e38').box(0,h-.36,0,w+.12,.36,d+.12,h===3?'#2d9774':'#eb3547');
          g.box(0,0,0,.56,h+.04,d+.16,'#ffca4e').box(0,0,0,w+.16,h+.04,.56,'#ffca4e');
          break;
        case 'Wall shelf':
          g.box(0,h-.27,0,w,.27,d,'#995635').box(0,h-.1,0,w,.1,d,'#e7ba89');
          break;
        case 'Curtain rail':
          g.box(0,h-.34,0,w,.34,d,['#6b4020','#a86a38']).box(0,h-1.5,0,w*.55,1.2,d-.4,'#8e1220');
          for(const z of [-d/2,d/2]) g.ball(0,h-.2,z,.5,'#f2c14e',12);
          break;
        case 'Top shelf':
          g.box(0,h-.4,0,w,.27,d,'#b07a18').box(0,h-.13,0,w+.12,.13,d+.12,'#ffd24a');
          for(const z of [-d*.3,d*.3]) g.box(-.5,h-1.6,z,w-1,1.3,.2,'#8f5a30');
          break;
        case 'Crash mat':
          g.box(0,0,0,w,h,d,['#1d4fa0','#2f6fd0']).box(0,h-.02,0,w-.9,.05,d-.9,'#3f86e8').box(0,h+.025,0,w-.9,.02,.5,'#fff6ea').box(0,h+.025,0,.5,.02,d-.9,'#fff6ea');
          break;
        case 'Window seat':
          g.box(0,0,0,w,h-.4,d,'#a26b44').box(0,h-.4,0,w,.4,d,'#b02439');
          break;
        case 'Footstool':
          g.box(0,.35,0,w,h-.6,d,'#669181').box(0,h-.5,0,w+.06,.5,d+.06,'#8fb4a0');
          for(const x of [-w*.4,w*.4]) for(const z of [-d*.38,d*.38]) g.box(x,0,z,.3,.36,.3,'#764627');
          break;
      }
    });
  }
}

// Twin tracks, sampled by distance, fade from the back of a small fixed buffer.
function tracks(parent) {
  const count=96, points=[], geo=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(count*12),3);
  const indices=[];
  for(let i=1;i<count;i++) for(const k of [0,2]) {
    const j=i*4+k;
    indices.push(j-4,j-3,j,j-3,j,j+1);
  }
  geo.setAttribute('position',pos); geo.setIndex(indices);
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:'#5092ce',side:T.DoubleSide,transparent:true,opacity:.55,depthWrite:false}));
  m.frustumCulled=false;parent.add(m);
  return a=>{
    if(!a) points.length=0;
    const last=points[0];
    if(a?.skid && (!last || Math.hypot(a.x-last.x,a.z-last.z)>.16)) {
      if(last && a.clock-last.t>.16) points.length=0;
      points.unshift({x:a.x,z:a.z,t:a.clock,cos:Math.cos(a.yaw),sin:Math.sin(a.yaw)});
      if(points.length>count) points.pop();
    }
    while(points.length && a.clock-points.at(-1).t>1.6) points.pop();
    let n=0;
    for(const p of points){
      const w=.035*(1-(a.clock-p.t)/1.6);
      for(const off of [-.18-w,-.18+w,.18-w,.18+w]) pos.setXYZ(n++,p.x+p.cos*off,.045,p.z-p.sin*off);
    }
    geo.setDrawRange(0,12*Math.max(0,points.length-1));
    pos.needsUpdate=true;
    m.visible=n>4;
  };
}

export function floorPlay(room,s) {
  const a=s.arena;
  const trail=a.ice && tracks(room);
  const fish=new Geo().ball(0,0,0,.3,'#ffbf28',12,1.52,1,.56)
    .tri([-.34,0,0],[-.72,.31,0],[-.72,-.31,0],rgb('#ff9f17'))
    .tri([-.08,.19,0],[.1,.18,0],[-.15,.41,0],rgb('#ffda5b'));
  for(const k of [-1,1]) fish.ball(.23,.05,k*.132,.05,'#532915',7);
  const treats=a.treats.map(t=>{
    const m=mesh(fish,glow);
    const halo=dots([[0,0,0,'#ffdb4f',2],[-.6,.45,0,'#fffbe4',.38],[.55,-.34,0,'#fffbe4',.32]]);
    m.add(halo);room.add(m);
    return {t,m};
  });
  return (time,studio,camera)=>{
    if(trail) trail(s.roaming?a:null);
    for(const {t,m} of treats) {
      const {p}=t;
      m.visible=s.roaming && !t.taken && !studio;
      m.position.set(p.x,p.y+1.25+Math.sin(time*3)*.16,p.z);
      m.rotation.y=time*1.8;
      const d=camera.position.distanceTo(m.position);
      m.scale.setScalar(Math.min(1,Math.max(0,(d-3)*.47)));
      if(d<=3) m.visible=false;
    }
  };
}

// Fade foreground furniture only along the sight line. The tree's full
// cutaway must never remove the floor beneath Emmy.
export const floorMaterial=lit2.clone();
floorMaterial.onBeforeCompile=s=>thin(s,false);
floorMaterial.customProgramCacheKey=()=> 'floor-fade';
