// Floor play uses world coordinates. The climb still uses the tree's cylindrical
// coordinates, also mirrored here so projectiles and the existing renderer work.
import { course } from './gym.js';
const TAU = Math.PI * 2;
const CEILING = 28.4; // as high as her feet get in the living room
const limits = { home:26, mall:24.25, whitehouse:23.45, rockefeller:31.5,
  london:40, market:33.7, paris:32, rio:18, sydney:30, northpole:32 };
const clamp = (x,lo,hi) => Math.max(lo,Math.min(x,hi));
const polar = (r,a) => [Math.sin(a)*r,Math.cos(a)*r];

// Local x is along the long edge, z across. Perches without solid sides
// (shelves, canopies, etc.) can be jumped through from below.
function contains(p,x,z,margin=0) {
  const dx=x-p.x, dz=z-p.z;
  return Math.abs(dx*p.cos-dz*p.sin)<p.w+margin &&
    Math.abs(dx*p.sin+dz*p.cos)<p.d+margin;
}

export class Arena {
  constructor(def) {
    this.id=def.id;
    this.limit=limits[this.id];
    this.ice=!!def.iceFloor;
    this.gym=!!def.gym; // jumping practice
    this.clock=0;
    this.floor={kind:'floor',name:this.ice?'Ice rink':'Floor',y:0};
    this.pads=[];
    this.movers=[];
    this.treats=[];
    this.folk=[]; // bystanders: [x, z]. The scenery draws them wherever these say, so they can be shooed aside
    this.layout();
    if(this.gym) {course(this);this.treats=[];}
  }
  pad(name,x,z,y,w,d,a=0,solid=true) {
    const p={kind:'perch',name,x,z,y,w:w/2,d:d/2,cos:Math.cos(a),sin:Math.sin(a),solid};
    this.pads.push(p);
    return p;
  }
  treat(p) {
    this.treats.push({p,taken:false});
    return p;
  }
  get found() { return this.treats.filter(t=>t.taken).length; }
  layout() {
    const pad=this.pad.bind(this), snack=p=>this.treat(p);
    const around=(name,r,a,y,w,d,solid=true)=>pad(name,...polar(r,a),y,w,d,a,solid);
    switch(this.id) {
      case 'home':
        pad('Sofa',0,23.4,3.8,17,5.6);
        pad('Blanket',-1,22.6,4.55,12,3.8);
        pad('Sleeper',-1,23,6.36,8.4,2.7);
        pad('Pillow',-6.9,23.2,6.7,2.2,2);
        pad('Sofa back',0,25.4,8,17,2);
        for(const side of [-1,1]) pad('Armrest',8.8*side,23.4,5.4,1.8,5.8);
        snack(pad('Cushion',6.4,22.4,3.8,2.6,3.2));
        pad('TV console',-24,0,5.4,5.4,18.6);
        pad('TV',-25.4,0,15.4,.6,16.5);
        pad('Soundbar',-23.4,0,6.2,1,9);
        snack(pad('Oak ledge',-22.6,-6,5.4,2.3,4));
        pad('Cat tree',-22,17,.6,6,6);
        pad('Cubby',-22,17,3.6,3,3);
        pad('Scratching post',-22,17,9.6,1.15,1.15);
        pad('Cat perch',-22,17,5.5,4.4,4.4,0,false);
        snack(pad('Top perch',-22,17,10.1,4.8,4.8,0,false));
        pad('Footstool',0,16.8,2.05,5,3);
        pad('Footstool',-17.8,-6,2.5,3.7,4);
        pad('Window seat',24.5,0,3.2,3.2,13);
        // A path up from the sofa arm and a second route to the mantel.
        pad('Wall shelf',11.6,21.8,9.1,4.4,2.4,0,false);
        pad('Wall shelf',15.8,21.8,13.1,4.4,2.4,0,false);
        pad('Wall shelf',9,-24.5,7.3,4.2,3,0,false);
        pad('Footstool',10,-20,3.05,4,3.4);
        pad('Bookshelf',15,25.2,17,9,3.35);
        pad('Hearth',0,-24,.35,9,3);
        pad('Chimney',0,-25.7,29,12.8,2.5);
        pad('Mantel',0,-24.8,11.7,14.5,3.4,0,false);
        pad('Cardboard box',11.5,9.5,1.8,2.9,2.9,.5);
        pad('Food bowl',13.4,-4,.6,1.85,1.85);
        break;
      case 'mall':
        for(let i=0;i<3;i++) snack(around('Podium',19.5,i*TAU/3,1.25+i*.65,3,1.85));
        break;
      case 'whitehouse':
        for(let i=0;i<3;i++) snack(around('Park bench',19.5,i*TAU/3,1.7,5,2));
        break;
      case 'rockefeller':
        snack(pad('Prometheus',0,-29,3.4,12,4));
        snack(around('Pretzel cart',27,2.2,2.8,4,2));
        snack(around('Park bench',20,0,1.7,5,2));
        break;
      case 'london':
        for(const a of [.9,1.1,5.2]) snack(around('Phone box',27.5,a,5.5,2.1,2.1));
        for(const a of [-1.75,1.75]) around('Fountain',26.5,a,.95,8.4,8.4);
        pad('Plinth',0,36,1.4,10,10);
        pad('Column',0,36,8.4,6,6);
        for(let i=0;i<4;i++) around('Lion',28.5,Math.PI+(i-1.5)*.42,3.57,3.4,7.35);
        break;
      case 'market':
        for(let i=0;i<12;i++){
          const a=i*TAU/12+.13;
          const p=around('Market stall',28.6,a,2.5,7,3);
          around('Awning',28.6,a,7.45,7.6,3.5,false);
          if(i%4===0) snack(p);
        }
        for(let i=0;i<9;i++) around('Café table',14.5,i*TAU/9,1.42,1.7,1.7);
        break;
      case 'paris': {
        for(let i=0;i<8;i++){
          const p=around('Perfume counter',26,i*TAU/8+.2,2.23,5.3,2);
          if(i===0||i===5) snack(p);
        }
        const tower=polar(27.4,2.6);
        pad('Eiffel Tower',...tower,4.4,5.94,5.94,Math.PI/4,false);
        snack(pad('Observation deck',...tower,8.47,2.86,2.86,Math.PI/4,false));
        break;
      }
      case 'rio':
        for(let i=0;i<3;i++) snack(around('Cargo crate',15,i*TAU/3,2+i,3.4,3.4));
        break;
      case 'sydney':
        for(let i=0;i<11;i++){
          const [x,z]=polar(28,i*TAU/11+.2);
          const p=pad('Beach umbrella',x-.4,z,5.58,4.15,4.15,0,false);
          if(i%4===0) snack(p);
        }
        around('Lifeguard stand',26.5,1,5.5,4.84,4.84,false);
        break;
      case 'northpole':
        for(let i=0;i<3;i++) snack(around('Giant present',20,i*TAU/3,2+i,4,4));
        around('North Pole',26.5,.7,14,.98,.98);
        break;
    }
  }
  // Bind the platform to exactly the orbit used by the scene.
  ride(name,r,rate,phase,y,w,d,offset=0) {
    const p=this.pad(name,0,0,y,w,d);
    Object.assign(p,{r,rate,phase,offset});
    this.movers.push(p);
    this.move(p,0);
    return p;
  }
  move(p,dt) {
    const a=this.clock*p.rate+p.phase;
    const x=p.x,z=p.z;
    p.cos=Math.cos(a);p.sin=Math.sin(a);
    p.x=p.r*p.sin+p.offset*p.cos;
    p.z=p.r*p.cos-p.offset*p.sin;
    if(this.support===p){
      const angle=dt*p.rate, dx=this.x-x,dz=this.z-z;
      this.x=p.x+dx*Math.cos(angle)+dz*Math.sin(angle);
      this.z=p.z+dz*Math.cos(angle)-dx*Math.sin(angle);
    }
  }
  enter(s) {
    const c=s.cat;
    this.inner=s.R(0)+.9;
    this.yaw=c.th;
    [this.x,this.z]=polar(this.inner+.35,c.th);
    this.vx=this.vz=this.brake=this.age=0; this.skid=false;
    this.support=this.floor;
    s.roaming=true;
    s.lob=null;
    s.shortcut=null;
    Object.assign(c,{vx:0,vy:0,charge:0,gliding:false,hang:null,skip:null,flip:0,
      coy:0,buf:0,held:false,jumps:1,stun:0,reverse:0,r:this.inner+.35});
    if(c.y>.15) {
      this.support=null;
      c.vy=4;
      [this.vx,this.vz]=polar(6,c.th);
    } else c.y=0;
    c.pad=this.support;
    this.below=this.floor;
    if(this.gym) this.stand(s,-8,16.6,this.floor,Math.PI/2);
  }
  stand(s,x,z,p,yaw) {
    const c=s.cat;
    Object.assign(this,{x,z,yaw,vx:0,vz:0,support:p,below:p,from:null});
    Object.assign(c,{x,z,y:p.y,vx:0,vy:0,pad:p,jumps:1,coy:0,buf:0,charge:0,flip:0,gliding:false,
      r:Math.hypot(x,z),th:Math.atan2(x,z)});
  }
  // Another go: back to the spot on the furniture where the last jump began.
  again(s) {
    const m=this.mark;
    if(!m) return this.enter(s);
    const {p}=m, u=clamp(m.u,.4-p.w,p.w-.4), v=clamp(m.v,.4-p.d,p.d-.4);
    this.stand(s,p.x+u*p.cos+v*p.sin,p.z-u*p.sin+v*p.cos,p,m.yaw);
  }
  leave(s,atBase=false) {
    const c=s.cat;
    s.roaming=false;
    const th=atBase?c.th:0;
    Object.assign(c,{th,r:s.R(0)+.45,y:0,vx:0,vy:0,charge:0,gliding:false,flip:0,
      face:1,coy:0,buf:0,held:false,free:false,jumps:1,pad:s.pads[0],safeY:0,last:null,in:0});
    s.prog=0;
    s.emit('toTree');
  }
  // Push out along the shallowest local axis. Keep tangential velocity so
  // Emmy slides around corners rather than catching on a side.
  collide(p) {
    const dx=this.x-p.x,dz=this.z-p.z;
    const x=dx*p.cos-dz*p.sin,z=dx*p.sin+dz*p.cos;
    const u=p.w+.29-Math.abs(x),v=p.d+.29-Math.abs(z);
    if(u<=0||v<=0) return;
    const side=u<v, sign=Math.sign(side?x:z)||1;
    this.push((side?p.cos:p.sin)*sign,(side?-p.sin:p.cos)*sign,Math.min(u,v));
  }
  push(nx,nz,depth,bounce=0) {
    this.x+=nx*depth; this.z+=nz*depth;
    const dot=Math.min(0,this.vx*nx+this.vz*nz)*(1+bounce);
    this.vx-=nx*dot; this.vz-=nz*dot;
  }
  // Estimate the angle needed to see over scenery between the kitten and camera.
  clearance(x,z,y,yaw,distance) {
    let angle=0;
    const dx=-Math.sin(yaw), dz=-Math.cos(yaw);
    for(const p of this.pads){
      if(p.y<=y+.1 || Math.hypot(p.x-x,p.z-z)>distance+p.w+p.d) continue;
      for(let r=.48;r<=distance;r+=.32){
        if(contains(p,x+dx*r,z+dz*r,.12)){
          angle=Math.max(angle,Math.atan2(p.y+.38-y-.68,r));
          break;
        }
      }
    }
    return Math.min(angle,1.19);
  }
  bounds(s,y) {
    if(this.id==='home') {
      for(const axis of ['x','z']){
        const n=clamp(this[axis],-this.limit,this.limit);
        if(n!==this[axis]) {this[axis]=n;this['v'+axis]=0;}
      }
    }
    const r=Math.hypot(this.x,this.z)||1;
    if(this.gym) { // up here the tree is narrower, and past the star there is none
      const inner=y>s.H+3.2?0:s.R(Math.min(y,s.H))+.9;
      if(r<inner) this.push(this.x/r,this.z/r,inner-r);
    }
    else if(r<this.inner) this.push(this.x/r,this.z/r,this.inner-r);
    else if(this.id!=='home' && r>this.limit)
      this.push(-this.x/r,-this.z/r,r-this.limit,this.ice?.46:0);
  }
  // Practice with thumbs. On the furniture she stops at the edge instead of trotting off it, and
  // in the air she is steered onto a perch she was about to miss by a paw.
  help(s,mag) {
    const c=s.cat, p=c.pad;
    if(p) {
      if(p===this.floor) return;
      const local=(x,z)=>[(x-p.x)*p.cos-(z-p.z)*p.sin,(x-p.x)*p.sin+(z-p.z)*p.cos];
      const [u,v]=local(this.x,this.z), [U,V]=local(p.x+this.vx,p.z+this.vz);
      const next=q=>q!==p && q.y<=p.y+.1 && q.y>p.y-1.3 && contains(q,this.x+this.vx*.09,this.z+this.vz*.09);
      if(this.pads.some(next) || p.y<1.3) return;
      const stop=(a,b,w)=>Math.abs(a+b*.05)>w-.12 && a*b>0;
      let a=U,b=V;
      if(stop(u,U,p.w)) a=0;
      if(stop(v,V,p.d)) b=0;
      if(a!==U||b!==V) {this.vx=a*p.cos+b*p.sin;this.vz=b*p.cos-a*p.sin;}
      return;
    }
    if(mag<.2 || c.vy>7) return;
    const speed=Math.hypot(this.vx,this.vz);
    let best=null, miss=2.1;
    for(const q of this.pads) {
      const drop=c.y-q.y, v=c.vy;
      if(drop<-.4 && v<=0 || drop<.05) continue;
      const t=(v+Math.sqrt(Math.max(0,v*v+2*35*drop)))/35;
      const x=this.x+this.vx*t-q.x, z=this.z+this.vz*t-q.z;
      const u=x*q.cos-z*q.sin, w=x*q.sin+z*q.cos;
      const U=clamp(u,.45-q.w,q.w-.45), W=clamp(w,.45-q.d,q.d-.45);
      const off=Math.hypot(u-U,w-W)+(q.y<1.3?1.2:0);
      if(off<miss) {
        miss=off;
        best={x:q.x+U*q.cos+W*q.sin,z:q.z-U*q.sin+W*q.cos,t};
      }
    }
    if(!best || miss<.05) return;
    const vx=(best.x-this.x)/Math.max(.06,best.t), vz=(best.z-this.z)/Math.max(.06,best.t);
    const k=Math.min(1,Math.max(speed,4)/(Math.hypot(vx,vz)||1));
    this.vx+=(vx*k-this.vx)*.16; this.vz+=(vz*k-this.vz)*.16;
  }
  step(s,dt,input,P) {
    const c=s.cat;
    this.age+=dt; this.clock+=dt;
    for(const p of this.movers) this.move(p,dt);
    c.swatT-=dt; c.swatCd-=dt; c.inv-=dt;
    if(c.zoom>0) c.zoom-=dt;
    c.flip=Math.max(0,c.flip-dt*2.6);
    const vac=s.vac, riding=!!vac?.riding(s);
    let ax=input.wx||0, az=input.wz||0;
    if(riding) ax=az=0; // the stick drives the vacuum
    else vac?.near(s,ax,az);
    const mag=Math.hypot(ax,az);
    const grounded=!!c.pad, ice=this.ice && c.pad===this.floor;
    if(!this.gym && grounded && c.y<.15 && c.r<this.inner+1 && input.jumpP &&
       ax*this.x+az*this.z < -.4*c.r) {
      this.leave(s,true);
      s.play(dt,{...input,x:0});
      return;
    }
    if(input.swatP && c.swatCd<=0) {
      c.swatT=.2; c.swatCd=.32; s.emit('swat');
      for(const o of s.orns) if(!o.s&&!o.carried && Math.hypot(o.x-this.x,o.z-this.z,o.y-c.y-.65)<2.1)
        s.knock(o,5,4,2);
    }
    this.brake=Math.max(0,this.brake-dt);
    if(ice && input.downP) this.brake=.38;
    if(grounded && input.charge) c.charge=Math.min(1,c.charge+dt*1.55);
    const stop=this.brake>0, speed=(c.charge?.65:ice?14:9.6)*(c.zoom>0?1.3:1);
    const scale=stop?0:speed/Math.max(1,mag);
    const dx=ax*scale-this.vx,dz=az*scale-this.vz;
    const old={x:this.x,z:this.z,y:c.y,p:c.pad};
    const accel=grounded?(stop?46:ice?(mag?14:1.85):54):mag?28:this.ice?2:14;
    const k=Math.min(1,accel*dt/(Math.hypot(dx,dz)||1));
    this.vx+=dx*k;this.vz+=dz*k;
    if(vac?.hop>0) vac.guide(this,dt);
    if(this.gym && s.easy) this.help(s,mag);
    this.x+=this.vx*dt;this.z+=this.vz*dt;

    c.coy=grounded?P.coyote:c.coy-dt;
    c.buf=input.jumpP?P.buffer:c.buf-dt;
    const pounce=grounded && c.charge>0 && !input.charge;
    if(pounce || c.buf>0 && (c.coy>0 || c.jumps>0)) {
      const second=c.coy<=0;
      c.vy=second?14.5:15.6+(pounce?6.2*c.charge:0);
      c.flip=second?1:0; c.jumps=second?0:1;
      c.buf=c.coy=0;c.glide=P.glideT;c.pad=null;c.charge=0;
      if(riding) vac.leave(this,input.wx||0,input.wz||0);
      s.emit(second?'jump2':pounce?'charged':'jump');
      if(this.gym && !second) {
        this.from??=old; this.from.jumped=true;
        const p=this.from.p, X=this.from.x-p.x, Z=this.from.z-p.z;
        if(p!==this.floor && !p.rate) this.mark={p,u:X*p.cos-Z*p.sin,v:X*p.sin+Z*p.cos,yaw:this.yaw};
      }
    }
    if(!c.pad) c.charge=0;
    if(input.downP && !grounded) {c.vy=Math.min(c.vy,-10);c.glide=0;}
    const oldY=c.y;
    c.gliding=false;
    if(!c.pad){
      c.vy=Math.max(-P.term,c.vy-(c.vy>0?P.gUp:P.gDown)*dt);
      if(c.vy < -P.glideV && input.jump && c.glide>0) {
        c.vy=-P.glideV;c.gliding=true;c.glide-=dt;
      }
      c.y+=c.vy*dt;
      if(this.id==='home' && c.y>CEILING) {c.y=CEILING;c.vy=Math.min(0,c.vy);}
    }
    for(const p of this.pads) if(p.solid && p.y>Math.max(oldY,c.y)+.1) this.collide(p);
    this.bounds(s,c.y);
    this.below=this.floor;
    for(const p of this.pads) if(p.y>this.below.y && p.y<=oldY+.1 && contains(p,this.x,this.z,this.gym&&s.easy?.3:.09))
      this.below=p;
    if(c.vy<=0 && c.y<=this.below.y+.001) {
      const f=this.from;
      if(f) {
        this.from=null;
        s.emit('leap',{from:f,p:this.below,jumped:!!f.jumped,d:Math.hypot(this.x-f.x,this.z-f.z)});
      }
      if(!c.pad && c.vy< -1) s.emit('floorLand',{v:-c.vy,p:this.below});
      c.y=this.below.y;c.pad=this.below;c.vy=0;c.flip=0;c.gliding=false;c.jumps=1;
    } else {
      if(this.gym && c.pad) this.from??=old;
      c.pad=null;
    }
    this.support=c.pad;
    c.r=Math.hypot(this.x,this.z);
    c.th=Math.atan2(this.x,this.z);
    c.vx=Math.hypot(this.vx,this.vz);
    this.skid=c.pad===this.floor && ice && c.vx>1.3;
    if(c.vx>.15) this.yaw=Math.atan2(this.vx,this.vz);
    for(const t of this.treats) if(!t.taken && Math.abs(t.p.y-c.y)<.92 && Math.hypot(t.p.x-this.x,t.p.z-this.z)<1.35) {
      t.taken=true;
      s.gain(150,c.th,c.y+1.1,'treat');
      s.emit('treat',{p:t.p,n:this.found});
    }
  }
}
