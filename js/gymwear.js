// Workout clothes: fancy yoga pants, wristbands and an old-school terry sweatband.
// The band sits low on her brow, under the M, never over it.
import {T,Geo,mesh,lit2,canvasTex,rgb,mix} from './gfx.js';
import {limb} from './tabby.js';
import {rng} from './sim.js';

let cloth;
function fabric() {
  return cloth??=canvasTex(512,512,(g,w,h)=>{
    const random=rng(1984);
    const base=g.createLinearGradient(0,0,w,h);
    ['#5b1f9e','#c3208a','#ff4f8b','#c3208a','#5b1f9e'].forEach((c,i)=>base.addColorStop(i/4,c));
    g.fillStyle=base;g.fillRect(0,0,w,h);
    // Ribbons that wrap round the leg and meet at the seam.
    g.lineCap='round';
    [['#19c9b4',26,0],['#ffd24a',9,34],['#ffffff',4,52],['#2a1258',14,-34]].forEach(([c,size,off])=>{
      g.strokeStyle=c;g.lineWidth=size;
      for(let k=-1;k<4;k++) {
        g.beginPath();
        for(let x=0;x<=w;x+=8) g.lineTo(x,k*170+off+48*Math.sin(x/w*Math.PI*2)+20*Math.sin(x/w*Math.PI*4+1));
        g.stroke();
      }
    });
    g.strokeStyle='#fff6d8';g.lineWidth=3;
    for(let i=0;i<34;i++) { // snowflakes, for the season
      const x=random()*w,y=random()*h,r=7+random()*9;
      for(let k=0;k<3;k++) {
        const a=k*Math.PI/3+i;
        g.beginPath();g.moveTo(x-Math.cos(a)*r,y-Math.sin(a)*r);g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);g.stroke();
      }
    }
  });
}

// A puffy striped band, wrapped round an oval. at(angle) gives [x, y, z] on the skin.
function terry(g,at,tall,thick,gold) {
  const n=56, rows=10, random=rng(7);
  const white=rgb(gold?'#ffdf7a':'#fffdf6'), one=rgb(gold?'#e39a12':'#d3182f'), two=rgb(gold?'#fff6d0':'#2456b8');
  const bump=Array.from({length:n},()=>Array.from({length:rows+1},()=>random()));
  const spot=(i,j)=>{
    const a=i/n*Math.PI*2, [x,y,z]=at(a), u=j/rows*2-1, r=Math.hypot(x,z);
    const puff=thick*Math.sqrt(1-u*u*.96)*(.86+.22*bump[i%n][j]);
    return [x*(1+puff/r),y+u*tall,z*(1+puff/r)];
  };
  const dye=j=>j===3||j===4?one:j===6||j===7?two:white;
  for(let i=0;i<n;i++) for(let j=0;j<rows;j++) {
    const A=spot(i,j),B=spot(i+1,j),C=spot(i+1,j+1),D=spot(i,j+1);
    const c=mix(dye(j),rgb('#000000'),.09*bump[i%n][j]);
    g.tri(A,B,C,c).tri(A,C,D,c);
  }
  return g;
}

// parts: the bits of Emmy the clothes hang on. Returns a function that undresses her.
export function gymwear({body,head,legs,spined,loft,rows},gold) {
  const added=[], own=[];
  const put=(parent,m)=>{parent.add(m);added.push(m);own.push(m.geometry);return m;};
  const mat=new T.MeshLambertMaterial({map:fabric()}), hug=spined(new T.MeshLambertMaterial({map:fabric()}));
  const waist=spined(new T.MeshLambertMaterial({color:'#2a1258'})), trim=spined(new T.MeshLambertMaterial({color:'#ffd24a'}));
  own.push(mat,hug,waist,trim);
  // A sleeve of her torso from z=a to z=b, k thicker than she is.
  const cut=(a,b,k,n=14)=>Array.from({length:n+1},(_,i)=>{
    const z=a+(b-a)*i/n, j=Math.max(1,rows.findIndex(r=>r[0]>=z)), p=rows[j-1], q=rows[j], t=(z-p[0])/(q[0]-p[0]);
    return [z-k*Math.min(1,Math.max(0,(-.38-z)/.06)),...[1,2,3].map(c=>p[c]+(q[c]-p[c])*t+(c>1?k:0))];
  });
  for(const [a,b,k,m] of [[-.499,-.1,.012,hug],[-.125,-.05,.019,waist],[-.062,-.035,.022,trim]]) {
    const t=put(body,new T.Mesh(loft(cut(a,b,k),24),m));
    t.frustumCulled=false;
  }
  legs.forEach(({hip,knee},i)=>{
    if(i<2) {
      const g=new Geo();
      terry(g,a=>[Math.sin(a)*.034,-.142,Math.cos(a)*.034+.002],.03,.015,gold);
      put(knee,mesh(g,lit2));
      return;
    }
    for(const upper of [true,false]) {
      const g=limb(false,upper,i%2?1:-1).geometry.clone(), p=g.attributes.position, n=g.attributes.normal;
      const hem=-.15, fat=upper?.011:.013;
      for(let j=0;j<p.count;j++) {
        const y=p.getY(j);
        p.setXYZ(j,p.getX(j)+n.getX(j)*fat,upper?y:Math.max(hem,y),p.getZ(j)+n.getZ(j)*fat);
      }
      put(upper?hip:knee,new T.Mesh(g,mat));
    }
    const g=new Geo();
    terry(g,a=>[Math.sin(a)*.037,-.148,Math.cos(a)*.037],.011,.015,true);
    put(knee,mesh(g,lit2));
  });
  const band=new Geo();
  terry(band,a=>{
    const y=.055+.037*Math.cos(a), r=Math.sqrt(.27*.27-(y/.94)**2);
    return [Math.sin(a)*r*1.045,y,Math.cos(a)*r*1.012];
  },.031,.019,gold);
  put(head,mesh(band,lit2));
  return ()=>{for(const m of added)m.removeFromParent();for(const o of own)o.dispose();};
}
