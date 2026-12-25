// Drive the same 120 Hz simulation as the player. No teleports or forced wins.
export function climber() {
  let goal, start=-100, flip=false;
  return (s,inp)=>{
    const c=s.cat;
    let jump=false;
    if((c.pad||c.hang) && s.time-start>.41){
      start=s.time; goal=s.next; flip=false; jump=true;
    }
    if(!c.pad&&!c.hang && c.free && c.vy>0 && s.next!==goal){
      goal=s.next;
    }
    const t=s.time-start;
    if(goal&&!flip&&t>=.4&&goal.y>c.y-.45){jump=true;flip=true;}
    const d=goal&&!goal.ring?s.dx(goal.th,goal.y):0;
    const x=Math.abs(d-c.vx*.08)<.8?0:Math.sign(d-c.vx*.08);
    inp.jumpP=jump; inp.jump=jump||t<.38||t>=.4;
    inp.x=s.assist(x*.86);
  };
}
