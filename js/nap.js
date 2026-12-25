// Nap time. Nobody plays this one. Emmy sleeps, the fire ticks over, and every so often
// she turns up asleep somewhere else, because cats do not get up. They relocate.
import {T,Geo,mesh,lit2,canvasTex} from './gfx.js';
import {clamp,lerp} from './sim.js';

// Poses, in Emmy's own measurements, floor at zero. h: height of her middle. coil: how tightly she is
// rolled up. legs: [hip, knee, splay], front left, front right, back left, back right. head: where it
// rests; face: [turn, nod, tilt]. tail: [lift, curl, droop, sweep].
export const POSES={
  curled:{h:.135,at:[.278,0],roll:-1.5,coil:3.6,head:[-.2,.255,.27],face:[-2.5,.12,-.25],ear:.2,
    legs:[[.7,-2.1,.05],[.4,-1.9,.05],[-1.9,2.3,.1],[-1.7,2.4,.1]],tail:[4.8,2.3,.45,0]},
  stretched:{h:.125,at:[0,0],roll:-1.5,coil:-.62,st:1.2,head:[.17,.24,.73],face:[-.75,.05,-1],ear:.2,
    legs:[[-1.3,.1,.05],[-1.05,-.05,.05],[.75,.1,.05],[.5,.3,.05]],tail:[2.75,.9,.2,.05]},
  upside:{h:.175,at:[0,0],roll:3.05,coil:.35,tw:.55,st:1.08,head:[.05,.255,.7],face:[.35,-.35,2.75],ear:1.15,blep:true,
    legs:[[-.55,-1.75,.25],[-.25,-1.95,.3],[-.65,1.35,.55],[-.35,1.05,.6]],tail:[3.0,.7,.1,.9]},
};

// Where she sleeps: x, y, z and which way she lies. cam: angle round her, height angle, distance.
// to: what the camera looks at, measured from her. flat: something level to throw a shadow on.
// tall: what changes on a phone held upright, where a long cat only fits at an angle.
export const SPOTS=[
  {pose:'curled',text:'Curled up',x:-22,y:10.1,z:17,yaw:1.5,cam:[-.68,.4,4.7],to:[.15,.55,-.15],flat:true,tall:{cam:[-.68,.42,6.6],to:[.15,.3,-.15]}},
  {pose:'stretched',text:'Stretched out',x:.4,y:.12,z:-20.2,yaw:1.57,cam:[.14,.27,5.6],to:[0,.85,0],flat:true,tall:{yaw:.88,cam:[.14,.34,7.8],to:[.2,.45,.1]}},
  {pose:'upside',text:'Upside down',x:24.4,y:3.22,z:.4,yaw:-.62,cam:[-1.25,.13,6.2],to:[0,1.35,0],flat:true,tall:{yaw:-.7,cam:[-1.25,.16,8],to:[0,.85,.1]}},
  {pose:'curled',text:'Curled up in the best gift',x:11.5,y:.12,z:9.5,yaw:2.75,cam:[.7,1.02,4.7],to:[0,.3,0],flat:true,tall:{cam:[.7,1,6.8]}},
  {pose:'stretched',text:'Stretched out on a human',x:-.6,y:6.46,z:22.1,yaw:-1.65,cam:[3.02,.3,8.2],to:[-1.7,.1,0],tall:{yaw:-2.4,cam:[3.02,.34,9.4],to:[-.25,0,0]}},
  {pose:'upside',text:'Upside down on the footstool',x:.1,y:2.07,z:16.7,yaw:-.1,cam:[.56,.38,4.5],to:[0,.7,0],flat:true,tall:{cam:[.5,.72,6],to:[-.15,.1,.35]}},
];
const STAY=26, FADE=1.5, BREATH=3.4;

function bubble(draw) { // a small thought, with two smaller ones leading up to it
  const map=canvasTex(256,256,g=>{
    g.fillStyle='#fffaf0';g.globalAlpha=.93;
    g.beginPath();
    for(const [x,y,r] of [[128,96,62],[74,108,44],[182,108,44],[104,66,42],[156,64,44],[128,132,48]]) {g.moveTo(x+r,y);g.arc(x,y,r,0,7);}
    for(const [x,y,r] of [[96,194,15],[74,228,9]]) {g.moveTo(x+r,y);g.arc(x,y,r,0,7);}
    g.fill();g.globalAlpha=1;
    g.save();g.translate(128,98);draw(g);g.restore();
  });
  const s=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,opacity:0}));
  s.visible=false;
  return s;
}
const DREAMS=[
  g=>{ // fish
    g.fillStyle='#ff9f1f';g.beginPath();g.ellipse(-8,0,42,24,0,0,7);g.moveTo(26,0);g.lineTo(60,-24);g.lineTo(60,24);g.fill();
    g.fillStyle='#ffd45a';g.beginPath();g.moveTo(-18,-20);g.lineTo(8,-42);g.lineTo(18,-18);g.fill();
    g.fillStyle='#3a1d10';g.beginPath();g.arc(-30,-5,5,0,7);g.fill();
  },
  g=>{ // the star
    g.fillStyle='#f5b92e';g.beginPath();
    for(let i=0;i<10;i++){const r=i%2?21:50,a=i*Math.PI/5;g.lineTo(Math.sin(a)*r,-Math.cos(a)*r);}
    g.fill();
  },
  g=>{ // mouse
    g.strokeStyle='#e79aa8';g.lineWidth=6;g.lineCap='round';g.beginPath();g.moveTo(34,16);g.quadraticCurveTo(66,22,58,-14);g.stroke();
    g.fillStyle='#8f8a92';g.beginPath();g.ellipse(0,8,42,26,0,0,7);g.fill();
    g.fillStyle='#b9b2bb';g.beginPath();g.arc(-20,-18,16,0,7);g.moveTo(16,-18);g.arc(4,-20,13,0,7);g.fill();
    g.fillStyle='#221c22';g.beginPath();g.arc(-28,4,4.500,0,7);g.fill();
  },
  g=>{ // a bauble, about to have an accident
    g.fillStyle='#c8182f';g.beginPath();g.arc(0,8,38,0,7);g.fill();
    g.fillStyle='#f5b92e';g.fillRect(-9,-42,18,16);
    g.fillStyle='#ffffffaa';g.beginPath();g.ellipse(-14,-6,8,13,.6,0,7);g.fill();
  },
];
function zed() {
  const map=canvasTex(64,64,g=>{g.font='700 58px Fredoka, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff6ea';g.strokeStyle='#33151a99';g.lineWidth=5;g.strokeText('z',32,30);g.fillText('z',32,30);});
  return new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,opacity:0}));
}

// room: the scenery group, thrown away with everything in it when the next place loads.
export function makeNap({scene,room,hemi,key,audio,veil,caption}) {
  hemi.color.set('#8d9fd8');hemi.groundColor.set('#7a4a30');hemi.intensity=1.35;
  key.color.set('#ffe2bd');key.intensity=1.7;
  const glowing=new T.PointLight('#ff8a3c',0,34,1.3);
  glowing.position.set(0,2.6,-22.9);
  const lamp=new T.PointLight('#ffd9a8',14,9,1.5); // a small warm light that follows her about
  room.add(glowing,lamp);
  const rug=new Geo(); // braided out of old Christmas sweaters
  ['#5d2330','#8d3a3f','#c9b18c','#3f5f4c','#8d3a3f','#d8c39c','#54705c','#a5524a','#c9b18c','#5d2330'].forEach((c,i)=>rug.cyl(0,0,0,2.9-i*.27,2.9-i*.27,.04+i*.007,c,44));
  const mat=mesh(rug,lit2);mat.position.set(0,0,-20.2);room.add(mat);
  const shade=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:canvasTex(128,128,g=>{
    const r=g.createRadialGradient(64,64,8,64,64,63);r.addColorStop(0,'rgba(20,8,4,.75)');r.addColorStop(.55,'rgba(20,8,4,.42)');r.addColorStop(1,'rgba(20,8,4,0)');g.fillStyle=r;g.fillRect(0,0,128,128);
  }),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}));
  shade.rotation.order='YXZ';room.add(shade);
  const zs=[0,1,2].map(zed), dreams=DREAMS.map(bubble);
  room.add(...zs,...dreams);
  let tall=false;
  const here=()=>tall?{...SPOTS[n],...SPOTS[n].tall}:SPOTS[n];
  let n=0, t=0, breath=0, puffs=0, next=0, stirring=0;
  const head=new T.Vector3(), up=new T.Vector3();
  const name=()=>{
    const s=here(), round=s.pose==='curled';
    caption.textContent=s.text;
    lamp.position.set(s.x+Math.sin(s.cam[0]-.7)*2,s.y+2.6,s.z+Math.cos(s.cam[0]-.7)*2);
    shade.visible=!!s.flat;
    shade.position.set(s.x,s.y+.012,s.z);shade.rotation.set(-Math.PI/2,s.yaw,0,'YXZ');shade.scale.set(round?1.9:1.15,round?1.7:2.5,1);
  };
  name();
  return {
    get spot() { return here(); },
    get pose() { return POSES[SPOTS[n].pose]; },
    get breath() { return breath; },
    get stay() { return t; },
    // On to the next place. Lets the current one fade first.
    skip() { t=Math.max(t,STAY-FADE); },
    // Somebody poked her. An ear, a small noise, and back to sleep.
    poke(emmy) {
      if(stirring>0) return;
      stirring=2.5;
      emmy.twitch();
      audio.fx('mrrp');
    },
    update(dt,emmy) {
      t+=dt; stirring-=dt; next+=dt;
      if(t>=STAY) {t=0;n=(n+1)%SPOTS.length;name();emmy.snap();}
      // One breath: in, a longer out, and a rest.
      const u=(next%BREATH)/BREATH;
      breath=u<.38?Math.sin(u/.38*Math.PI/2):Math.pow(Math.cos(clamp((u-.38)/.5,0,1)*Math.PI/2),1.4);
      const k=Math.floor(next/BREATH*2);
      if(k!==puffs) {puffs=k;audio.fx('snooze',{out:k%2});}
      veil.style.opacity=clamp(Math.max(1-t/FADE,(t-STAY+FADE)/FADE),0,1);
      glowing.intensity=30+4*Math.sin(next*9)+3*Math.sin(next*13.7)+3*Math.sin(next*4.1);
      // z z z, and now and then what she is dreaming about
      emmy.head.updateWorldMatrix(true,false);
      emmy.head.getWorldPosition(head);
      const dream=t>9&&t<18?(t-9)/9:0;
      zs.forEach((m,i)=>{
        const q=(next/5+i/3)%1;
        m.position.set(head.x+Math.sin(q*5+i)*.1,head.y+.42+q*1.15,head.z+Math.cos(q*4+i)*.1);
        m.scale.setScalar(.11+q*.17);
        m.material.opacity=Math.sin(q*Math.PI)*.85*(dream?0:1);
      });
      dreams.forEach((m,i)=>{
        const show=dream&&i===n%dreams.length;
        m.visible=!!show;
        if(!show) return;
        m.position.set(head.x,head.y+.98+Math.sin(next*1.1)*.03,head.z);
        m.scale.setScalar(.95*clamp(dream*9,.3,1));
        m.material.opacity=clamp(Math.min(dream,1-dream)*8,0,1);
      });
    },
    // The camera never cuts in, it only drifts.
    view(eye,look,portrait) {
      if(portrait!==tall) {tall=portrait;name();}
      const s=here(), [a,p,D]=s.cam, q=lerp(-1,1,t/STAY);
      const A=a+q*.17, P=p+.03*Math.sin(t*.2);
      up.set(s.x,s.y+.3,s.z);
      eye.set(up.x+Math.sin(A)*Math.cos(P)*D,up.y+Math.sin(P)*D,up.z+Math.cos(A)*Math.cos(P)*D);
      look.set(s.x+s.to[0],s.y+s.to[1],s.z+s.to[2]);
    },
  };
}
