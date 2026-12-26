// Interactive scenery. The props live in the room, the guides and strings lean with the tree.
import { floorPlay, floorMaterial } from './floorplay.js';
import { T, Geo, mesh as mesh0, glow, lit as lit0, lit2 as lit20, thinned, dots } from './gfx.js';
import { person } from './scenes.js';
import { makeBox } from './tree.js';
import { clamp, lerp, TAU, PHY } from './sim.js';

// anything here can end up between the camera and Emmy, so all of it turns see-through when it does
const lit=thinned(lit0), lit2=thinned(lit20), mesh=(g,m=lit)=>mesh0(g,m);
const gold='#ffca48', red='#d31d32', mint='#8bffca', snow='#fffbed';
function put(m,a,y,r) {
  m.position.set(Math.sin(a)*r,y,Math.cos(a)*r);
  m.rotation.y=a;
}
function umbrella(g,col) {
  g.cone(0,.75,0,1.1,.52,col,10).cyl(0,-.4,0,.04,.04,1.4,gold);
  for(let i=0;i<10;i++) g.ball(Math.sin(i*TAU/10),.76,Math.cos(i*TAU/10),.08,snow,5);
}
function parcel(g,col) {
  g.box(0,0,0,1.3,1,1.3,col).box(0,-.01,0,1.32,1.03,.2,gold).box(0,0,0,.2,1.05,1.32,gold);
  for(const s of [-1,1]) g.ring(.19*s,1.12,0,.18,.046,gold,0,0,0,10);
}
function hoops(color) {
  const m=new T.Mesh(new T.RingGeometry(.77,1,40),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,depthWrite:false}));
  m.rotation.x=-Math.PI/2;
  return m;
}
function cable(parent,n,color) {
  const points = new T.BufferAttribute(new Float32Array(n*3),3);
  const line=new T.Line(new T.BufferGeometry().setAttribute('position',points),new T.LineBasicMaterial({color}));
  line.frustumCulled=false;
  parent.add(line);
  return line;
}

export function makeSpectacle(s,tree,place,low) {
  const id=s.def.id, G=tree.group, room=place.group, H=s.H;
  const local=(g,mat=lit2)=>{const m=mesh(g,mat);G.add(m);return m;};
  const floor=(g,mat=lit2)=>{const m=mesh(g,mat);room.add(m);return m;};
  const explore=floorPlay(room,s);
  const landing=hoops(mint), wave=hoops(gold);
  landing.material.depthTest=false; landing.renderOrder=4;
  G.add(landing,wave); wave.visible=false;
  let pulse=0, radius=0;
  const runner=new T.Group();
  room.add(runner);
  if(s.pursuer){
    const g=new Geo();
    person(g,id==='northpole'?{coat:red,hat:'santa',beard:true,belt:true,up:true}:
      id==='mall'?{coat:'#24436c',hat:'beanie',hc:'#192139',shades:true,up:true}:
      {coat:'#4d98b1',hair:'#784536',up:true});
    if(id==='home')g.cyl(.55,2.15,.1,.17,.12,.48,'#82def9').box(.55,2.63,.2,.16,.12,.48,red);
    if(id==='mall')g.ball(.56,2.34,.08,.23,snow).box(0,1.32,.29,.33,.23,.08,gold);
    if(id==='northpole')g.box(0,-.25,0,1.8,.32,3,red).box(0,-.4,0,2,.15,3.2,gold);
    runner.add(mesh(g)); runner.scale.setScalar(id==='northpole'?1.5:2);
  }
  const beam = s.search && new T.Mesh(new T.CylinderGeometry(.48,1.1,H,16),new T.MeshBasicMaterial({color:'#ffe981',transparent:true,opacity:.36,depthWrite:false}));
  if(beam) G.add(beam);
  const nap=s.sleeper?.pad; // leave him some room
  const roomy=a=>{const r=s.R(0)+4.1+(a%3)*1.55, th=TAU*(a+.42)/18;return !nap || Math.hypot(nap.x-Math.sin(th)*r,nap.z-Math.cos(th)*r)>4.6 && Math.hypot(s.sleeper.px-Math.sin(th)*r,s.sleeper.pz-Math.cos(th)*r)>3.6;};
  const props=Array.from({length:18},(_,i)=>i).filter(roomy).map(i=>{
    const g=new Geo(), kind=i%5===0?'spectator':i%5===2?'stool':'parcel';
    if(kind==='spectator') person(g,{coat:[red,'#1a7967','#3268b3'][i%3],hat:'beanie',hc:gold});
    if(kind==='stool') {
      g.cyl(0,1,0,1,1,.17,'#a9704e').cyl(0,0,0,.16,.16,1,'#583128');
      g.ball(.1,1.46,0,.26,snow);
    }
    if(kind==='parcel') parcel(g,s.def.pal.balls[i%s.def.pal.balls.length]);
    const m=floor(g,floorMaterial);
    const angle=TAU*(i+.42)/18+(id==='home'&&i===2?.28:0); // at home this stool would stand inside the cardboard box
    put(m,angle,0,s.R(0)+4.1+(i%3)*1.55);
    const pad=kind!=='spectator' && s.arena.pad(kind==='stool'?'Stool':'Parcel',
      m.position.x,m.position.z,kind==='stool'?1.17:1,kind==='stool'?1.7:1.3,kind==='stool'?1.7:1.3,angle);
    const spot=[m.position.x,m.position.z]; if(!pad) s.arena.folk.push(spot);
    return {m,kind,pad,spot};
  });
  // Keep empty hooks where an ornament used to hang.
  const hooks=new T.InstancedMesh(new Geo().ring(0,0,0,.07,.014,gold,0,0,0,7,5).box(0,.04,0,.022,.24,.022,gold).build(),lit2,s.orns.length);
  const obj=new T.Object3D();
  s.orns.forEach((o,i)=>{
    put(obj,o.th,o.y+.4,s.R(o.y)+.55); obj.updateMatrix();hooks.setMatrixAt(i,obj.matrix);
  });
  G.add(hooks);
  // A bounded pile of splinters stays on the floor even after the route resets.
  const debris=[];
  let broken=0;
  const CORD=76;
  const cords=s.strands.map(w=>{
    const line=cable(G,CORD,'#487344');
    const bulbs=dots(Array.from({length:CORD},(_,i)=>[0,0,0,s.def.pal.lights[i%s.def.pal.lights.length],.48]),{twinkle:.23});
    G.add(bulbs);
    return {w,line,bulbs};
  });
  const vine=cable(G,2,red);
  const springs=Array.from({length:6},()=>{
    const g=new Geo();
    for(let j=0;j<4;j++)g.ring(0,j*.095,0,.46,.04,j===3?mint:'#bcf63c');
    return local(g,glow);
  });
  const warm=new T.PointLight('#ffc177',0,4.6);
  if(!low)G.add(warm);
  const bulbs=tree.lamp.geometry.attributes.position;
  const box=id==='home'&&makeBox();
  if(box){box.visible=false;room.add(box);box.position.set(9,.18,14);}
  const finale=[];
  const count=id==='london'?9:id==='sydney'?16:id==='northpole'?20:id==='market'?6:0;
  for(let i=0;i<count;i++){
    const g=new Geo();
    if(id==='london') umbrella(g,i%2?red:'#2f7dab');
    if(id==='northpole')parcel(g,i%2?red:'#226839');
    if(id==='sydney'){
      g.ball(0,0,0,.36,snow,9,1,1,1.8).cone(0,.1,.72,.16,.45,gold,6,Math.PI/2);
      for(const k of [-1,1])g.ball(k*.84,.22,0,.24,['#4d6073',snow],8,3.4,.42,1.2,0,0,k*.3);
    }
    if(id==='market') {
      g.box(0,0,0,2.4,1.2,1.4,i%2?red:'#267250').box(0,1.2,0,2.6,.17,1.6,gold);
      for(const dx of [-.7,.7])g.ball(dx,0,.7,.37,'#20212e',10);
    }
    finale.push(floor(g));
  }
  const surge=(id==='rio'||id==='mall')&&hoops(id==='rio'?'#7aeaff':snow);
  if(surge)room.add(surge);
  const showLights=['rockefeller','whitehouse'].includes(id) && dots(Array.from({length:380},(_,i)=>{
    const a=i*2.4, r=10+i%13;
    return [r*Math.sin(a),i%29,r*Math.cos(a),s.def.pal.lights[i%4],2.2];
  }));
  if(showLights)room.add(showLights);
  let lightTime=0;
  function aftershock(t,elapsed) {
    const u=clamp(elapsed/3,0,1);
    if(box) box.visible=elapsed>1.45;
    if(surge) {surge.visible=elapsed>0;surge.position.y=.22+Math.sin(u*Math.PI)*2;surge.scale.setScalar(1+u*30);surge.material.opacity=1-u;}
    if(id==='paris' && elapsed>0) {
      // Float the unbroken decorations out of their hooks without awarding points.
      for (const o of s.orns) if(!o.s) {
        const lift=u*u*(18+o.i%10), m=tree.orn[o.type];
        put(obj,o.th+u*.9,o.y+lift,s.R(o.y)+.57+u*5);
        obj.rotation.z=u*(3+o.i%6);
        obj.updateMatrix();
        m.setMatrixAt(o.i,obj.matrix);
        m.instanceMatrix.needsUpdate=true;
      }
    }
    if(beam && elapsed>0) {
      beam.rotation.y+=elapsed*3;
      beam.rotation.x-=u*.7;
      beam.material.opacity=.3+.22*Math.sin(t*9);
    }
    if(showLights) {
      showLights.visible=elapsed>0||s.wave>0;
      showLights.rotation.y=t*.55;
      showLights.material.uniforms.uA.value=elapsed>0?1.3:s.wave*.38;
    }
    finale.forEach((m,i)=>{
      const a=i*TAU/count, h=(i%5)*2;
      m.visible=elapsed>0||id==='london';
      if(id==='london'){
        put(m,a+t*.25,5+h+u*30,s.R(5+h)+2+u*6);
        m.rotation.z=s.wind*.26+u*8;
      }
      if(id==='market'){put(m,a+u*4,3+Math.sin(u*Math.PI)*(8+h),8+u*9);m.rotation.z=u*9;}
      if(id==='northpole'){put(m,a,Math.max(.1,26+h-45*u*u),6+u*12);m.rotation.z=u*8;}
      if(id==='sydney'){put(m,a,4+h+u*17,7+u*24);m.rotation.z=Math.sin(t*13+i)*.4;}
    });
  }
  return {
    box,
    wave(e){
      pulse=.48;radius=e.radius;
      put(wave,e.th,e.y,s.R(e.y)+.55);wave.rotation.set(0,e.th,0);
    },
    breakTwig(e) {
      if (s.def.ground==='water') return;
      if (debris.length<12) {
        const g=new Geo();
        for (const side of [-1,1]) {
          g.box(side*.57,.08,0,1.12,.15,.15,'#8a5632',0,side*.31);
          g.cone(side*.92,.12,-.13,.27,.85,'#69843a',6,0,0,-side*1.5);
          g.box(side*.19,.11,.21,.36,.06,.1,'#ceab73',0,side*.64);
        }
        debris.push(floor(g));
      }
      put(debris[broken++%12],e.th,.06,e.r);
    },
    impact(e) {
      for(const p of props) {
        const {m,kind}=p;
        if(p.hit || Math.hypot(e.x-m.position.x,e.z-m.position.z)>1.65) continue;
        p.hit=true;
        if(p.pad) p.pad.y=kind==='stool'?.62:.18; s.collateral++; s.damage+=kind==='stool'?175:65;
        return kind;
      }
    },
    update(t,dt,elapsed,play,studio,camera){
      explore(t,studio,camera);
      runner.visible=!studio && !s.roaming;
      for (const p of props) {p.m.visible=!studio;p.m.position.x=p.spot[0];p.m.position.z=p.spot[1];}
      const c=s.cat, hit=play&&s.landing();
      landing.visible=!!hit;
      if(hit) {
        const r=s.R(hit.y)+PHY.off;
        landing.position.set(Math.sin(hit.th)*r,hit.y+.085,Math.cos(hit.th)*r);
        landing.scale.setScalar(.41+.05*Math.cos(t*9)); landing.material.opacity=.78;
      }
      if(s.pursuer) {
        const a=s.pursuer.th;
        put(runner,a,s.pursuer.y+.18+Math.abs(Math.sin(t*8))*.27,s.R(s.pursuer.y)+(s.def.id==='northpole'?6.2:4)); // Santa climbs along behind, clear of the camera
        runner.rotation.y+=Math.PI; runner.rotation.z=Math.sin(t*8)*.12;
      }
      if(beam) {put(beam,s.search.th,H*.5,s.R(H*.5)+.45);beam.rotation.order='YXZ';beam.rotation.x=-Math.atan((s.R(0)-s.R(H))/H);}
      pulse=Math.max(0,pulse-dt); wave.visible=pulse>0;
      wave.material.opacity=pulse*1.6; wave.scale.setScalar(radius*(1-pulse/.48));
      for(const p of props) if(p.hit){
        const m=p.m;
        if(p.kind==='spectator') {m.rotation.z=.48;m.position.y=Math.abs(Math.sin(t*11))*.6;}
        else if(p.kind==='stool')m.rotation.z=1.35;
        else m.scale.y=.18;
      }
      for(const {w,line,bulbs} of cords){
        const pos=line.geometry.attributes.position, bp=bulbs.geometry.attributes.position;
        const n=w.trail.length, count=n?Math.min(CORD,n+2):10;
        for(let i=0;i<count;i++){
          const q=i/(count-1);
          const [a,y,deep=0]=!n?[w.th+(q-.5)*.62,w.y+q*q*1.3]:
            i===0?[w.th+.31,w.y+1.3]:i<=n?w.trail[i-1]:w.done?w.trail[n-1]:[c.th,c.y+.5,c.in];
          const r=s.R(y)+.79-deep, sag=n&&w.done?q*q*1.45:0;
          pos.setXYZ(i,Math.sin(a)*r,y-sag,Math.cos(a)*r);bp.copyAt(i,pos,i);
        }
        pos.needsUpdate=bp.needsUpdate=true;
        line.geometry.setDrawRange(0,count);bulbs.geometry.setDrawRange(0,count);
      }
      vine.visible=!!s.shortcut;
      if(s.shortcut) {
        const a=s.shortcut, pos=vine.geometry.attributes.position;
        pos.setXYZ(0,Math.sin(a.th)*s.R(a.y),a.y+3.5,Math.cos(a.th)*s.R(a.y));
        pos.setXYZ(1,Math.sin(c.th)*c.r,c.y+.6,Math.cos(c.th)*c.r);pos.needsUpdate=true;
      }
      springs.forEach((m,i)=>{const q=s.springs[i];m.visible=!!q;if(q){put(m,q.th,q.y,s.R(q.y)+.45);m.scale.y=1+.3*Math.sin(t*8);}});
      if(!low && (lightTime-=dt)<=0) {
        lightTime=.1;let best=Infinity;
        obj.position.set(Math.sin(c.th)*c.r,c.y+1,Math.cos(c.th)*c.r);
        for(let i=0;i<bulbs.count;i+=2) {
          const x=bulbs.getX(i),y=bulbs.getY(i),z=bulbs.getZ(i);
          const d=(obj.position.x-x)**2+(obj.position.y-y)**2+(obj.position.z-z)**2;
          if(d<best){best=d;warm.position.set(x,y,z);}
        }
      }
      warm.intensity=play?1.65+.3*Math.sin(t*3):0;
      aftershock(t,elapsed);
    }
  };
}
