// Fur follows the UVs of the animated head and spine. Seed each coat once, so her
// stripes are the same in every city. The head seam sits behind the left ear.
import {T, Geo, mesh, lit2, canvasTex, mix, rgb} from './gfx.js';
import {rng, lerp, clamp} from './sim.js';

function coat(face) {
  const random=rng(face?423:113);
  return canvasTex(1024,512,(g,w,h)=>{
    const base=face?'#978e7d':'#827c72', ink='#252328';
    g.fillStyle=base;g.fillRect(0,0,w,h);
    function spot(x,y,rx,ry,color,alpha=1){
      g.save();g.translate(x,y);g.scale(rx,ry);
      const q=g.createRadialGradient(0,0,0,0,0,1);
      q.addColorStop(0,color);q.addColorStop(.48,color);q.addColorStop(1,color+'00');
      g.globalAlpha=alpha;g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore();
    }
    function mark(path,a,b,color=ink) {
      const curve=new T.CatmullRomCurve3(path.map(([x,y])=>new T.Vector3(x,y,0)));
      const n=Math.ceil(curve.getLength()*.7),p=new T.Vector3();
      g.fillStyle=color;
      for(let i=0;i<=n;i++){
        const u=i/n;
        curve.getPoint(u,p);
        const r=lerp(a,b,u)*(.74+random()*.38);
        g.beginPath();g.arc(p.x,p.y,r,0,Math.PI*2);g.fill();
      }
    }
    // Her M has to read as a letter under every hat: tall legs, then the V between them.
    function letterM() {
      for(const side of [-1,1]){
        const x=d=>256+side*d;
        mark([[x(88),186],[x(86),152],[x(82),116],[x(77),82]],14,14,'#121014');
        mark([[x(77),82],[x(52),108],[x(26),138],[x(0),164]],13.5,14,'#121014');
      }
    }
    if(face) {
      spot(256,352,153,98,'#e9ddc5');
      spot(256,434,270,85,'#fff3dd');
      spot(256,220,49,110,'#e2cfa9');
      spot(256,282,28,66,'#bb9064');
      spot(256,38,195,129,'#454042');
      spot(768,140,310,177,'#544f49');
      spot(256,130,136,92,'#e6dac4'); // pale fur, so the M has a page to sit on
      for(const side of [-1,1]){
        const x=d=>256+side*d;
        spot(x(74),248,77,76,'#f7e8cf');
        spot(x(70),229,61,52,'#554638');
        spot(x(118),162,51,25,'#d8bf9b');
        spot(x(44),161,23,68,'#cdbc9f');
        // Crown streaks stop above the M, and temple stripes stay outside it.
        mark([[x(62),44],[x(54),24],[x(50),0]],5,8);
        mark([[x(18),54],[x(18),34],[x(20),8]],3,6);
        mark([[x(168),49],[x(146),106],[x(140),158],[x(128),184]],11,1,'#3b3632');
        mark([[x(116),225],[x(161),220],[x(211),201],[x(258),209]],7,1);
        mark([[x(40),255],[x(32),280],[x(31),299],[x(24),311]],7,2,'#382b22');
        mark([[x(58),272],[x(102),269],[x(146),252],[x(172),240]],5,1,'#6c5741');
        mark([[x(205),247],[x(148),277],[x(95),290],[x(64),305]],10,1,'#3c3630');
        mark([[x(251),273],[x(179),310],[x(127),324],[x(97),325]],11,2);
        mark([[x(224),340],[x(165),354],[x(115),352]],6,1,'#574638');
        for(let j=0;j<5;j++){
          const u=280+j*45;
          mark([[x(u),10],[x(u+27),100],[x(u+10),200],[x(u+39),284],[x(u+5),368]],9,3,'#4b4540');
          mark([[x(u+9),56],[x(u+22),110],[x(u+21),154]],4,1,'#c0b49e');
        }
      }
      letterM();
    } else {
      for(const offset of [-w,0,w]){
        const x=offset+256;
        spot(x+512,250,247,490,'#ddd1ba');
        spot(x+512,50,190,158,'#f3ead7');
        spot(x,238,170,490,'#4a4845');
        for(const side of [-1,1]) {
          const X=d=>x+d*side;
          for(let i=0;i<14;i++){
            const y=i*39+random()*16, bend=14+random()*29;
            const width=6+random()*8;
            const end=286+random()*88;
            mark([[X(14),y],[X(75),y-bend*.45],[X(143),y-2],[X(220),y+bend],[X(end),y+bend*.75]],width,2,i%3?'#302e2e':'#1f1f22');
            if(i%3!==1) mark([[X(113),y-1],[X(160),y+18],[X(194),y+38]],5,1,'#36312d');
            if(i>4)spot(X(373+random()*43),y,12+random()*13,8,'#554b3e',.76);
          }
          for(const y of [76,110]) mark([[X(158),y-29],[X(302),y],[X(407),y+9],[X(502),y+17]],11,4,'#35302c');
        }
        mark([[x,0],[x-6,150],[x+4,350],[x,512]],19,14);
      }
    }
    // Fine two-tone guard hairs soften stripe edges without adding draw calls.
    g.lineCap='round';
    for(let i=0;i<54000;i++){
      const x=random()*w,y=random()*h;
      const angle=face?Math.atan2(y-236,(x-256)*.65):1.35+.5*Math.cos(x*.008);
      const len=2+random()*8;
      g.strokeStyle=random()<.5?'rgba(27,25,25,.26)':'rgba(255,246,217,.29)';
      g.lineWidth=.5+random()*1.6;
      g.beginPath();g.moveTo(x,y);g.lineTo(x+len*Math.cos(angle)+random(),y+len*Math.sin(angle));g.stroke();
    }
    // Go over the M once more, so the pale hairs on top don't wash it out.
    if(face){g.globalAlpha=.09;letterM();g.globalAlpha=1;}
  });
}
let faceMap, bodyMap;
export const headTex=()=>faceMap??=coat(true);
export const bodyTex=()=>bodyMap??=coat(false);

export function skullShape() {
  const g=new T.SphereGeometry(.27,64,46);
  const v=g.attributes.position;
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
    const cheek=Math.exp(-((y+.068)**2)/.005);
    const jaw=clamp((-y-.075)/.16,0,1);
    v.setXYZ(i,x*(1+.045*cheek-.24*jaw),y*(y<0?1.01:.94), z+Math.max(z,0)*jaw*.22);
  }
  g.computeVertexNormals();return g;
}

// A convex iris with a dark limbal ring, amber flecks and a vertical pupil.
export function iris(side) {
  const g=new Geo(), random=rng(32+side);
  const R=.278, n=68, steps=8;
  const p=(a,t,r=R)=>{
    const x=Math.cos(a)*.075*t;
    const y=Math.sin(a)*.069*t*(1-.16*Math.abs(Math.cos(a)))+x*side*.085;
    return [x,y,Math.sqrt(r*r-x*x-y*y)];
  };
  const col=(t,a,f)=>{
    const base=mix(rgb('#deb171'),rgb('#a69d54'),clamp(t+.3*Math.sin(a),0,1));
    const c=mix(base,rgb('#fff5a6'),f*.23);
    return mix(c,rgb('#201814'),clamp((t-.75)*5+.17*Math.sin(a),0,1));
  };
  for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n,b=2*Math.PI*(i+1)/n,f=random();
    for(let j=0;j<steps;j++){
      const u=j/steps,v=(j+1)/steps;
      const A=p(a,u),B=p(a,v),C=p(b,v),D=p(b,u),c=col(u,a,f),d=col(v,b,f);
      g.tri(A,B,C,[c,d,d]);if(j)g.tri(A,C,D,[c,d,c]);
    }
  }
  return g;
}

export function muzzle() {
  const g=new Geo();
  for(const s of [-1,1]) {
    g.ball(.046*s,-.116,.237,.078,['#dacbb1','#fbf1db'],16,1,.78,.88);
    for(let row=0;row<3;row++)for(let i=0;i<4;i++){
      const x=.04+.019*i+.004*Math.sin(row*7+i),y=-.093-row*.013-i*.002+.002*Math.cos(i*3+row);
      const z=.237+.069*Math.sqrt(Math.max(0,1-((x-.046)/.078)**2-((y+.116)/.061)**2));
      g.ball(s*x,y,z,.0033,'#655440',5);
    }
    g.ball(.023*s,-.144,.298,.018,'#3c2c27',8,1.4,.19,.24,0,0,s*.26);
  }
  g.ball(0,-.175,.211,.063,['#dbcfbd','#fff9ed'],16,1.2,.74,1.06);
  g.ball(0,-.042,.245,.051,['#845f44','#c5a47e'],16,.84,1.32,.98);
  g.box(0,-.14,.306,.006,.049,.006,'#251d19');
  const nose=(z,w,h,col)=>g.tri([-w,-.066,z],[0,-.066-h,z+.006],[w,-.066,z],col);
  nose(.308,.043,.044,'#2c211d');nose(.313,.032,.032,'#ae7868');
  for(const s of [-1,1])g.ball(s*.027,-.076,.312,.008,'#231a19',6,1.36,.7,.75);
  return mesh(g,lit2);
}

// Separate tapered sections let the elbows and hocks flex independently.
const legs=new Map();
export function limb(front,upper,side) {
  const id=[front,upper,side].join('/');
  if(legs.has(id)) return legs.get(id).clone();
  const random=rng(upper?21+side:39+side);
  const map=canvasTex(256,256,(g,w,h)=>{
    g.fillStyle=upper?'#8b8273':'#a29581';g.fillRect(0,0,w,h);
    for(let i=0;i<3;i++){
      g.beginPath();
      const y=i*100+(upper?34:20);
      for(let x=0;x<=w;x++)g.lineTo(x,y+14*Math.cos(x*.02454+i+side)+random()*7);
      for(let x=w;x>=0;x--)g.lineTo(x,y+34+21*Math.cos(x*.02454+i+side*.4)+random()*5);
      g.fillStyle=upper?'#292629':'#4c433a';g.fill();
    }
    for(let i=0;i<6500;i++){
      g.fillStyle=random()<.5?'#211d1b42':'#fff0cb52';
      g.fillRect(random()*w,random()*h,1,2+random()*6);
    }
  });
  const rows=upper ? front ?
    [[-.256,.002,0],[-.241,.03,0],[-.205,.036,-.009],[-.13,.041,-.014],[-.055,.051,0],[.018,.053,.009],[.066,.035,.013],[.082,.002,.013]] :
    [[-.268,.002,.002],[-.25,.03,.003],[-.18,.043,.018],[-.122,.062,.022],[-.043,.078,0],[.032,.073,-.008],[.098,.05,0],[.124,.002,0]] :
    [[-.218,.035,.011],[-.177,.035,.006],[-.132,.029,-.003],[-.06,.03,-.002],[0,.035,0],[.034,.027,0],[.046,.001,0]];
  const profile=new T.SplineCurve(rows.map(([y,r])=>new T.Vector2(r,y)));
  const shape=new T.LatheGeometry(profile.getPoints(22),16);
  const a=shape.attributes.position;
  for(let i=0;i<a.count;i++){
    const k=(i%23)/22*(rows.length-1), j=Math.min(rows.length-2,Math.floor(k));
    a.setZ(i,a.getZ(i)*(upper&&!front?1.24:1.03)+lerp(rows[j][2],rows[j+1][2],k-j));
  }
  shape.computeVertexNormals();
  const material=new T.MeshLambertMaterial({map});
  const part=new T.Mesh(shape,material);
  part.userData.shared=true;legs.set(id,part);return part.clone();
}
