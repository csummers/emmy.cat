// Jumping practice: a course round the living room walls, a list of drills and three records.
// Pure logic, no drawing, so the tests can play it. The drawing lives in gymroom.js.

export const FEET=.36; // one step of the game world, in feet: the ceiling comes out at eleven
export const feet=u=>(u*FEET).toFixed(1)+' ft';

// Extra perches. With the ordinary furniture they make two ways up: the long way round
// over the bookshelf, the window and the fireplace, and a steep one over the TV.
export function course(a) {
  const shelf=(x,z,y,w,d)=>a.pad('Wall shelf',x,z,y,w,d,0,false);
  shelf(24.6,16.5,18.6,3.4,4.8);
  a.pad('Curtain rail',25.2,0,22.9,2.2,23,0,false);
  shelf(24.4,-17.5,21.6,3.6,4.6);
  shelf(14.6,-24.7,23.3,5.4,3.4);
  shelf(0,-23.2,24.5,9,2.7);
  shelf(-13.8,-24.7,25.4,5.4,3.4);
  shelf(-24.5,12.4,13.4,3.4,3.8);
  shelf(-24.5,-12.2,18.7,3.4,4.2);
  a.pad('Top shelf',-24.2,-17.4,26.4,3.8,5.8,0,false);
  a.pad('Crash mat',-14.4,21.4,1.3,7.4,8); // the soft end of the longest leap in the room
  // Up here the bricks are narrower than the fireplace below, and she jumps close by.
  const flue=a.pads.find(p=>p.name==='Chimney');
  Object.assign(flue,{z:-26.1,w:4.7,d:.8});
  a.pad('Fireplace',0,-25.7,11.6,12.8,2.5);
}

// Cushions, blanket and sleeper are all still the sofa: shuffling about on it is not a jump.
const SOFA=new Set(['Sofa','Blanket','Sleeper','Pillow','Cushion']);
export const same=(p,q)=>p===q || SOFA.has(p.name) && SOFA.has(q.name);

const on=(name,cheer)=>({at:name,cheer,done:r=>r.p.name===name});
const far=ft=>({cheer:'Over '+ft+' ft!',done:r=>r.far*FEET>=ft});
const row=n=>({cheer:n+' in a row!',done:r=>r.row>=n});
export const DRILLS=[
  {id:'stool',text:'Hop onto a footstool',tip:['WASD or arrows run. Space jumps.','Left thumb runs. Tap Jump.'],...on('Footstool','Warmed up!')},
  {id:'sofa',text:'Climb to the top of the sofa',tip:['Press Space again in the air to jump higher.','Tap Jump again in the air to go higher.'],...on('Sofa back','Top of the sofa!')},
  {id:'far5',text:'Jump 5 ft, furniture to furniture',tip:['Jump twice, then hold Space to glide.','Jump twice, then hold Jump to glide.'],...far(5)},
  {id:'books',text:'Get on top of the bookshelf',tip:['The wall shelves by the sofa are stairs, if you are a cat.'],...on('Bookshelf','Top of the bookshelf!')},
  {id:'row6',text:'6 jumps without touching the floor',tip:['Furniture only. The floor is lava.'],...row(6)},
  {id:'far8',text:'Jump 8 ft, furniture to furniture',tip:['Start from somewhere high. Height turns into distance.'],...far(8)},
  {id:'top',text:'Reach the top shelf',tip:['Go round by the window and the fireplace, or up over the TV.'],...on('Top shelf','TOP SHELF!')},
  {id:'far12',text:'Jump 12 ft, furniture to furniture',tip:['Leap off the top shelf toward the crash mat. Save the second jump for the way down.'],via:'Top shelf',at:'Crash mat',...far(12)},
];

export class Practice {
  constructor(arena,records={}) {
    this.arena=arena;
    this.best={high:0,far:0,row:0,done:[],...records};
    this.best.done=DRILLS.map(d=>d.id).filter(id=>this.best.done.includes(id));
    this.row=0;
  }
  get drill() { return DRILLS.find(d=>!this.best.done.includes(d.id)); }
  get complete() { return !this.drill; }
  // The piece of furniture this drill is about; with two of a kind, the nearer one.
  // Where a drill starts somewhere special (via), that comes first.
  get target() {
    const d=this.drill, a=this.arena, here=a.support||a.from?.p;
    const name=d?.via && here?.name!==d.via ? d.via : d?.at;
    const far=p=>Math.hypot(p.x-a.x,p.z-a.z);
    return name ? a.pads.filter(p=>p.name===name).sort((p,q)=>far(p)-far(q))[0] : null;
  }
  // e: a landing. Returns what was worth cheering about.
  land(e) {
    const b=this.best, floor=e.p===this.arena.floor;
    if(floor) this.row=0;
    const counts=!floor && e.jumped && !same(e.p,e.from.p);
    if(counts) this.row++;
    const r={p:e.p,floor,counts,far:counts?e.d:0,row:this.row,news:[]};
    if(!floor && e.p.y>b.high+.05) {b.high=e.p.y;r.news.push('high');}
    if(r.far>b.far+.05) {b.far=r.far;r.news.push('far');}
    if(this.row>b.row) {b.row=this.row;if(this.row>1)r.news.push('row');}
    r.drills=DRILLS.filter(d=>!b.done.includes(d.id) && d.done(r)); // in any order she likes
    b.done.push(...r.drills.map(d=>d.id));
    return r;
  }
}
