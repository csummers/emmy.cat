import { makeSpectacle } from './spectacle.js';
import { makePals } from './pals.js';
import { makeToybox } from './toybox.js';
import { stories } from './mischief.js';
import { album, result, completed, postcard, WARDROBE } from './collection.js';
// Emmy Loves Christmas!: loop, camera, input, menus. The shooter parts live in pov.js.
import { T, clock, px, roomMap, dispose, rgb, see, feetAt, rimLight, edge } from './gfx.js';
import { Sim, PHY, TYPES, clamp, lerp, wrap, TAU } from './sim.js';
import { LEVELS, COMBOS, FALLS, TIPS } from './levels.js';
import { makeEmmy } from './emmy.js';
import { makeTree, makeBox, isGlass } from './tree.js';
import { makeScene } from './scenes.js';
import { makeFx, makeSnow } from './fx.js';
import { audio } from './audio.js';
import { ICONS } from './icons.js';
import { makePov } from './pov.js';
import { makePhoto } from './photo.js';
import { makeNap } from './nap.js';
import { Practice, DRILLS, feet, FEET } from './gym.js';
import { makeGym } from './gymroom.js';
import { makeCloset } from './closet.js';
import { offerInstall } from './install.js';

const $ = id => document.getElementById(id), pick = a => a[Math.floor(Math.random() * a.length)], fmt = n => Math.round(n).toLocaleString('en-US');
const icon = n => `<svg viewBox="0 0 24 24"><use href="#i-${n}"/></svg>`;
const coarse = matchMedia('(pointer: coarse)').matches, lowEnd = coarse && (navigator.hardwareConcurrency || 4) <= 4;

// ---------- what she remembers between visits (this browser only)
const KEY = 'emmy-first-purrson'; let save = { best: {}, items:{}, arcade:{}, open: 1, mute: false };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* private window: fine */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* fine */ } };
audio.mute(!!save.mute);

// ---------- renderer
const canvas = $('view'); let renderer;
try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { $('loadText').textContent = 'This browser cannot draw 3D (WebGL is off)'; throw new Error('WebGL unavailable'); }
const cap = Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2); let ratio = Math.min(cap, lowEnd ? 1.25 : cap);
const scene = new T.Scene(), camera = new T.PerspectiveCamera(48, 1, 0.3, 700), hemi = new T.HemisphereLight(), key = new T.DirectionalLight(); scene.add(hemi, key, key.target);
const world = new T.Group(); scene.add(world); // the tree and all who climb on it (this is what sways in Rio)
let portrait = false, touchy = coarse;
function resize() { const w = innerWidth, h = innerHeight; portrait = w / h < 0.85; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); camera.aspect = w / h; camera.userData.fov = portrait ? 60 : w / h < 1.25 ? 54 : 47; lens(camera.userData.fov); }
function lens(f) { camera.fov = f; camera.updateProjectionMatrix(); px.value = innerHeight * ratio / (2 * Math.tan(f * Math.PI / 360)); }
addEventListener('resize', resize); resize();
const pov = makePov({ canvas, $, audio, world, touchy: () => touchy });

// ---------- state
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let spectacle, pals=null, toybox=null, snoreT=0, hum=0, elapsed=0, reportData=null, photoAngle=0, photoPose=0, pine=false, grabFrame=false;
let box = null, mode = 'title', level = 0, def = LEVELS[0], sim, tree, place, emmy, fx, snow, T0 = 0, acc = 0, slow = 1, slowT = 0, shake = 0, sagNow = 0, panic = 0, modeT = 0, looks = 0, photo = null, after = null, settle = 1, nag = 0, chat = 12;
let kind = '', coach = null, gymRoom = null, nap = null, awake = null; // kind: '' is the tree, 'gym' jumping practice, 'nap' nap time
const cam = { th: 0, y: 4, d: 11, lead: 0, px: 0, py: 0, pz: 0 }, prev = { th: 0, y: 0, r: 7 };
const V = new T.Vector3(), W = new T.Vector3(), Q = new T.Quaternion(), AX = new T.Vector3();

const probe = lowEnd ? null : new T.CubeCamera(.25, 500, new T.WebGLCubeRenderTarget(64, {
  generateMipmaps:true, minFilter:T.LinearMipmapLinearFilter
}));
function captureRoom() {
  if (!probe) return;
  const oldPx=px.value;
  world.visible=false;
  px.value=32;
  probe.position.set(0,Math.min(sim.H*.4,12),0);
  probe.update(renderer,scene);
  roomMap.value=probe.renderTarget.texture;
  px.value=oldPx;
  world.visible=true;
}

function load(i, what = '') {
  if (tree) { world.remove(tree.group, emmy.root, fx.object); scene.remove(place.group, snow); dispose(tree.group); dispose(place.group); emmy.dispose(); snow.geometry.dispose(); snow.material.dispose(); fx.object.geometry.dispose(); }
  kind = what; document.body.dataset.kind = kind; nap = coach = gymRoom = null; $('veil').hidden = kind !== 'nap'; audio.tempo(kind === 'nap' ? 0.82 : kind === 'gym' ? 1.08 : 1);
  level = i; def = kind ? { ...LEVELS[i], [kind]: true } : LEVELS[i]; const L = def.pal; sim = new Sim(def, !!save.maximum && completed(save).length===10);
  elapsed=0; blackout=0; slow=1; slowT=0; shake=0; cam.spin=0; cutT=9; behind=false; sayT=sayQ=0; $('say').classList.remove('on');
  hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2]; key.color.set(L.key[0]); key.intensity = L.key[1]; scene.fog = new T.Fog(L.fog[0], L.fog[1], L.fog[2]); scene.background = new T.Color(L.sky[1]);
  tree = makeTree(sim, def, lowEnd); world.add(tree.group); place = makeScene(def,sim.arena); scene.add(place.group);
  if (kind === 'gym') { sim.arena.enter(sim); coach = new Practice(sim.arena, save.gym); save.gym = coach.best; gymRoom = makeGym(place.group, sim, coach); }
  if (kind === 'nap') nap = makeNap({ room: place.group, hemi, key, audio, veil: $('veil'), caption: $('napText') });
  captureRoom();
  sim.sleeper?.settle(sim); pals?.dispose(); pals=makePals(sim,def,tree.group,place.group);
  spectacle=makeSpectacle(sim,tree,place,lowEnd); toybox=makeToybox(sim,def,tree,place.group); emmy = makeEmmy(kind === 'gym' ? (coach.complete ? 'champ' : 'gym') : nap ? null : save.gear||def.gear); world.add(emmy.root); fx = makeFx(world);
  pov.fresh(sim); clearKeys(); snow = makeSnow(Math.round((lowEnd ? 420 : coarse ? 650 : 1000) * (def.snow || 0.001)) || 1); snow.visible = def.snow > 0.05; scene.add(snow);
  box = null; document.querySelectorAll('#pops b').forEach(b => b.getAnimations().forEach(a => a.cancel()));
  world.quaternion.identity(); cam.th = sim.cat.th; cam.y = 0; cam.lead = 0; panic = 0; acc = 0; Object.assign(prev, { th: sim.cat.th, y: sim.cat.y, r: sim.cat.r }); renderer.compile(scene, camera);
}

// ---------- screens
const show = id => { for (const s of document.querySelectorAll('.screen')) s.classList.toggle('show', s.id === id); const play = !id; const bow = play && sim.cat.state === 'star'; $('hud').hidden = !(play || id === 'pause'); $('hud').classList.toggle('finale', bow); $('touch').hidden = !(play && touchy) || bow; };
function go(m) { mode = m; modeT = 0; }
function toTitle() { load(0); go('title'); show('title'); audio.play('silent'); audio.duck(1); }
function toMap() { $('iris').className = ''; world.quaternion.identity(); elapsed=0; go('map'); show('map'); doors(); audio.play('silent'); audio.duck(1); }
function practice() { load(0, 'gym'); audio.play('jingle'); begin(); }
function snooze() { load(0, 'nap'); go('nap'); show('nap'); audio.play('silent'); audio.duck(0.55); $('napSound').textContent = $('mute').textContent; stir(); keepAwake(true); }
// A phone left on the sofa table should not switch itself off in the middle of a nap.
async function keepAwake(on) { try { if (!on) { const w = awake; awake = null; await w?.release(); } else if (!awake) { awake = await navigator.wakeLock?.request('screen') ?? null; if (mode !== 'nap') keepAwake(false); else awake?.addEventListener('release', () => { awake = null; }); } } catch { awake = null; } }
let stirT = 0; const stir = () => { stirT = 4.5; $('nap').classList.remove('quiet'); }; // the buttons come back when somebody moves
function wake() { keepAwake(false); toTitle(); mew(2); looks = 1.2; }
const pawsOf = b => (b ? 1 + (b.pct >= 50 ? 1 : 0) + (b.pickle ? 1 : 0) : 0);
function doors() {
  const cs = ['#1b5a43', '#2f5f8f', '#c98a1e', '#6f2f6a', '#1b5a43', '#c98a1e', '#2f5f8f', '#1b5a43', '#6f2f6a', '#2f5f8f'];
  $('doors').innerHTML = LEVELS.map((l, i) => { const o = i < save.open, b = save.best[l.id], n = pawsOf(b); return `<button class="door${o ? ' open' : ''}${o && !b ? ' next' : ''}" style="--c:${cs[i]}" data-n="${i + 1}" data-i="${i}" aria-label="${o ? `Tree ${i + 1}, ${l.name}, ${n} of 3 paws` : `Door ${i + 1}, locked`}"><svg viewBox="0 0 48 48">${ICONS[l.id]}</svg><strong>${l.name}</strong><span class="p">${[0, 1, 2].map(k => `<svg viewBox="0 0 24 24" class="${k < n ? 'on' : ''}"><use href="#i-paw"/></svg>`).join('')}</span></button>`; }).join('');
  const all = Object.values(save.best), sum = all.reduce((a, b) => a + b.score, 0); $('total').textContent = all.length ? `${fmt(sum)} points, ${all.reduce((a, b) => a + pawsOf(b), 0)} of 30 paws` : 'Door one is open. Somebody pushed it.'; $('skip').hidden = save.open >= LEVELS.length;
}
$('doors').onclick = e => { const d = e.target.closest('.door'); if (!d) return; const i = +d.dataset.i; audio.start(); if (i >= save.open) { audio.fx('creak'); mew(1); return; } audio.fx('door'); brief(i); };
$('skip').onclick = () => { save.open = LEVELS.length; keep(); audio.fx('door'); doors(); };
function brief(i) { show('none'); $('iris').className = ''; load(i); go('card'); $('cardPlace').textContent = `Tree ${i + 1} of 10, ${def.place}`; $('cardName').textContent = def.name; $('cardIntro').textContent = def.intro; $('cardTrick').textContent = (i===0?'Follow the gold paw. Move forward and jump through the lit branches. ':'')+stories[def.id][0];
  $('goals').innerHTML=badges();
  $('souvenirTip').textContent=(sim.maximum?'Maximum Mayhem • ':'')+(save.items[def.id]?'Collected ':'Find the ')+def.item;
  $('exploreBtn').textContent=sim.arena.ice?'Skate':'Explore'; wearing();
  $('goBtn').textContent=sim.maximum?'Cause mayhem':'Climb it'; $('cardIcon').innerHTML = ICONS[def.id]; show('card'); audio.play(def.song); audio.duck(0.75); $('goBtn').focus({ preventScroll: true }); }
function begin() { pov.lock(); swoopQ.copy(camera.quaternion); sim.idle = false; audio.start(); mew(1); audio.duck(1); go('swoop'); show(null); hud(true); say(coach ? (coach.complete ? 'Coach Vac: “The champ is back.”' : 'Coach Vac: “Stretch first. Good. Now jump.”') : sim.roaming?'Find three golden fish!':`${def.name}. Up you go.`, 1); swoop0.copy(camera.position); }
const swoop0 = new T.Vector3(), swoopQ = new T.Quaternion();
function toggleExplore() {
  if(!sim.canExplore) return;
  sim.explore();
  if(sim.roaming){
    sim.arena.clock=T0;
    if(mode==='play') say('Find three golden fish!',1);
    for(const p of sim.arena.movers) sim.arena.move(p,0);
    pov.face(sim);
    Object.assign(prev,{th:sim.cat.th,y:sim.cat.y,r:sim.cat.r});
  }
}
function retry() { const roaming=sim.roaming; pov.lock(); swoopQ.copy(camera.quaternion); $('iris').className = ''; load(level); if(roaming && mode==='pause') toggleExplore(); sim.idle = false; go('swoop'); show(null); hud(true); swoop0.copy(camera.position); audio.play(def.song); audio.duck(1); audio.tempo(1); }
function pause() { if (mode !== 'play' && mode !== 'swoop') return; go('pause'); pov.free(); show('pause'); $('restart').textContent = coach ? 'Back to the mat' : 'Start this tree again'; $('quit').textContent = coach ? 'Back to the title' : 'Back to Tree Tour'; $('help').hidden = !!coach; $('help').classList.toggle('thumbs', touchy);
  $('resume').textContent=coach?'Keep practicing':sim.roaming?(sim.arena.ice?'Keep skating':'Keep exploring'):'Keep climbing';
  $('pauseTip').textContent=coach?practiceTip():sim.roaming?'Collect three golden fish. Jump toward the trunk or use Back to tree to climb.':pick(TIPS); audio.duck(0.3); clearKeys(); $('resume').focus({ preventScroll: true }); }
const practiceTip = () => (touchy ? 'Tap Jump twice, then hold it to glide. Hold Pounce and let go for the biggest jump.' : 'Press Space twice, then hold it to glide. Hold V and let go for the biggest jump. R takes you back to your last jump.');
function resume() { pov.lock(); go('play'); show(null); audio.duck(1); canvas.focus?.(); }
function finish(won) {
  pov.free();
  const s = sim, old = s.maximum ? save.arcade[def.id] && {score:save.arcade[def.id]} : save.best[def.id], bonus = won ? Math.max(0, Math.round((def.par * 1.6 - (s.time-s.exploreTime)) * 20)) + s.tries * 400 : 0, score = s.score + bonus, last = level === LEVELS.length - 1;
  $('rTry').hidden=!won||s.maximum||!!old; // a brand new outfit can go on right away
  $('rBonus').textContent=result(s,save,score,won);
  if(won) save.open=Math.max(save.open,Math.min(LEVELS.length,level+2));
  keep();
  reportData=[won?stories[def.id][2]:'Suspect removed',score];
  $('rOrg').textContent = `Filed by: ${def.org}`; $('rHead').textContent = won ? 'Incident report' : 'Suspect removed'; const P = [[won, 'Star knocked off'], [s.percent >= 50, 'Half the ornaments'], [s.pickle, 'Found the pickle']];
  $('rPaws').innerHTML = P.map(([on, t]) => `<div class="${on && won ? 'on' : ''}">${icon('paw')}${t}</div>`).join('');
  const m = Math.floor(s.time / 60), rows = [['Charge', def.charge], ...(s.arena.found?[['Golden fish',s.arena.found+' of 3']]:[]), ['Ornaments destroyed', `${s.knocked} of ${s.orns.length} (${s.percent}%)`], ['Longest rampage', `${s.bestCombo} in a row`], ['Mice startled', s.mice || 'None. They got lucky.'], ['Hairballs', s.spat ? `${s.hits} on target, ${s.spat - s.hits} on the carpet` : 'None. Suspicious.'], ['Property damage', '$' + fmt(s.damage)], ['Chain reactions',s.cascade],['Collateral incidents',s.collateral],['Time at large', `${m}:${String(Math.floor(s.time % 60)).padStart(2, '0')}`]]; if (won) rows.push(['Speed and style bonus', fmt(bonus)]); rows.push([won && old && score > old.score ? 'Total (new record)' : 'Total', fmt(score)]);
  $('rList').innerHTML = rows.map(() => '<dt></dt><dd></dd>').join(''); rows.forEach(([a, c], i) => { const d = $('rList').children, x = d[i * 2], y = d[i * 2 + 1]; x.textContent = a; y.textContent = c; x.className = y.className = c === 0 ? 'nil' : ''; });
  $('rNote').textContent = won ? stories[def.id][1]+' '+def.note : pick(['Three falls. The humans have put a small fence around the tree. Emmy finds this insulting.', 'She was carried off under one arm, like a baguette. She will be back in four minutes.', 'Released on her own recognizance. She recognizes nothing.']);
  $('rNext').textContent = won ? (last ? (completed(save).length===10?'Open the big present':'Tree Tour') : 'Next tree') : 'Try again'; $('rNext').dataset.w = won ? 1 : ''; $('rAgain').hidden = !won; $('rMap').hidden=won && last && completed(save).length<10; show('report'); $('hud').hidden = true; $('rNext').focus({ preventScroll: true });
}
// ---------- the closet. It opens over any menu, and closing it goes back to that menu
let closet = null, opener = null; const wardrobe = () => closet ??= makeCloset({ renderer, $, save, keep, audio, ratio: () => ratio, calm: reduced });
function dressUp(by, id) { opener = { mode, t: modeT, by }; go('closet'); show('closet'); wardrobe().open(id); $('closetBack').focus({ preventScroll: true }); }
function dressed() { const o = opener; go(o.mode); modeT = o.t; show(o.mode); emmy.wear(save.gear || def.gear); if (mode === 'card') wearing(); if (save.gear === def.gear) $('rTry').hidden = true; $($(o.by).hidden ? 'rNext' : o.by).focus({ preventScroll: true }); }
function wearing() { const o = WARDROBE.find(w => w.id === (save.gear || def.gear)); $('cardShot').src = wardrobe().portrait(o.id); $('cardWear').textContent = o.name; }
const click = (id, fn) => { $(id).onclick = () => { audio.start(); audio.fx('click'); fn(); }; };
click('exploreBtn',()=>{toggleExplore();begin();});
$('roamBtn').onclick=()=>{$('roamBtn').blur();if(mode==='play') toggleExplore();}; // or Enter, which coughs, would press it again
const leave = on => { if (!photo) on(); else if (photo.t < 0) morph(on); else { after = on; photo.t = photo.len; } }; // the photograph wakes up first
click('playBtn', () => leave(() => { if (save.open > 1 || Object.keys(save.best).length) toMap(); else brief(0); })); click('gymBtn', () => leave(practice)); click('napBtn', () => leave(snooze));
click('napWake', wake); click('napNext', () => { stir(); nap.skip(); }); click('napSound', () => { stir(); $('mute').click(); $('napSound').textContent = $('mute').textContent; }); click('mapBack', toTitle); click('goBtn', begin); click('pauseBtn', pause); click('resume', resume); click('restart', () => { if (!coach) return retry(); coach.row = 0; sim.arena.mark = null; sim.arena.enter(sim); pov.face(sim); resume(); }); click('quit', () => (coach ? toTitle() : toMap())); click('rAgain', retry); click('rMap', toMap); click('endMap', toMap);
click('rNext', () => { if (!$('rNext').dataset.w) return retry(); if (level===LEVELS.length-1 && completed(save).length<10) return toMap(); if (level === LEVELS.length - 1) { go('end'); box = makeBox(); box.position.set(0, sim.cat.y, 0); box.rotation.y = Math.atan2(camera.position.x, camera.position.z) - 0.32; tree.group.add(box); fx.burst(0, sim.cat.y + 1, 0, 70, { s: 8, up: 9, size: 0.34, t: 1.8, g: 7, cols: GLIT }); const all = Object.values(save.best); $('endScore').textContent = `Final damage: ${fmt(all.reduce((a, b) => a + b.score, 0))} points and ${all.reduce((a, b) => a + pawsOf(b), 0)} of 30 paws.`; show('end'); audio.play('wish'); audio.fx('win'); } else brief(level + 1); });
click('mute', () => { save.mute = !save.mute; audio.mute(save.mute); keep(); label(); }); const label = () => { $('mute').textContent = `Sound: ${save.mute ? 'off' : 'on'}`; }; label();

click('albumBtn',()=>{album(save,keep);go('album');show('album');});
for (const id of ['dressBtn', 'mapDress', 'albumDress', 'cardOutfit']) click(id, () => leave(() => dressUp(id))); click('rTry', () => dressUp('rTry', def.gear)); click('closetBack', dressed);
click('albumBack',toMap); click('cardBack',toMap);
click('photoBtn',()=>{photoAngle=0;photoPose=0;go('studio');show('studio');$('poseBtn').textContent='Pose • Sit';});
click('leave',()=>{go('pause');show('pause');});
click('orbitL',()=>photoAngle=Math.max(-1.35,photoAngle-.34));
click('orbitR',()=>photoAngle=Math.min(1.35,photoAngle+.34));
click('poseBtn',()=>{photoPose=(photoPose+1)%4;$('poseBtn').textContent='Pose • '+['Sit','Wave','Glide','Wink'][photoPose];});
click('frameBtn',()=>{pine=!pine;$('studio').classList.toggle('pine',pine);});
click('take',()=>{grabFrame=true;});
click('share',()=>{grabFrame=true;});
// ---------- a small but insistent opinion
function mew(n = 1) { audio.fx('meow', { n }); emmy.meow(n); chat = 14 + Math.random() * 11; if (mode === 'play' && sim.cat.state === 'play') pop(n > 1 ? 'mew! mew!' : 'mew!', sim.cat.th, sim.cat.y + 1.5, sim.cat.r, { s: 0.95 }); }
// ---------- the photograph wakes up
function morph(then) { after = then || null; photo.t = 0; mew(2); if (matchMedia('(prefers-reduced-motion: reduce)').matches) photo.t = 1.3; }
function develop(dt) {
  if (settle < 1 && !photo) settle = Math.min(1, settle + dt * 0.9); if (!photo) return; if (mode !== 'title') { photo.dispose(); photo = null; settle = 1; return; } if (photo.t < 0) return;
  const was = photo.t; photo.t += dt; const hit = s => was < s && photo.t >= s, p = emmy.root.position, B = (y, n, o) => fx.burst(p.x, p.y + y, p.z, n, o);
  if (hit(1.5)) { audio.fx('wreath'); B(1.5, 26, { s: 3, up: 2, size: 0.2, t: 0.9, cols: GLIT }); } if (hit(1.9)) B(0.8, 22, { s: 3, up: 2, size: 0.18, t: 0.9, cols: GLIT }); if (hit(2.3)) { emmy.land(10); emmy.blink(); B(0.3, 26, { s: 3.6, up: 3, size: 0.2, t: 1, cols: GLIT }); }
  if (photo.gone) { photo.dispose(); photo = null; settle = 0; if (after) { const f = after; after = null; setTimeout(() => { if (mode === 'title') f(); }, was < photo_len - 0.1 ? 0 : 420); } }
}
const photo_len = 2.7;

// ---------- heads-up display
const last = {}; const set = (id, k, v) => { if (last[id + k] !== v) { last[id + k] = v; if (k === 't') $(id).textContent = v; else $(id).style[k] = v; } };
const badges = () => ['Star','50%','Pickle'].map((txt,i)=>'<span class="badge">'+icon(i===2?'pickle':'paw')+txt+'</span>').join('');
let shown = 0;
function gymHud(reset) {
  if (reset) { $('gym').hidden = !coach; $('combo').classList.remove('on'); } if (!coach) return;
  const b = coach.best, d = coach.drill, [h, f, r] = $('records').querySelectorAll('dd'), D = $('drill').children, put = (e, v) => { if (e.textContent !== v) e.textContent = v; };
  put(h, feet(b.high)); put(f, feet(b.far)); put(r, coach.row > 1 && coach.row < b.row ? `${coach.row} (best ${b.row})` : String(b.row));
  put(D[0], d ? `Drill ${b.done.length + 1} of ${DRILLS.length}` : 'All drills done'); put(D[1], d ? d.text : 'Gold sweatband earned. Now beat your own records.'); put(D[2], d ? d.tip[touchy ? d.tip.length - 1 : 0] : '');
  const a = sim.arena, c = sim.cat, l = a.from;
  set('hint', 't', c.charge ? 'Pounce ' + Math.round(c.charge * 100) + '% • Release!' : l?.jumped ? feet(Math.hypot(a.x - l.x, a.z - l.z)) : a.mark && c.pad === a.floor && fellT > 0 ? (touchy ? 'Again puts you back' : 'R puts you back') + ' where you jumped' : '');
}
let fellT = 0;
function hud(reset) {
  if (reset || coach) gymHud(reset); if (coach) return;
  if (reset) { $('paws').innerHTML=badges(); shown = 0; $('combo').classList.remove('on'); $('tries').innerHTML = [0, 1, 2].map(() => icon('cat')).join(''); }
  [...$('tries').children].forEach((s, i) => s.classList.toggle('off', i >= sim.tries)); shown = shown < sim.score ? Math.min(sim.score, shown + Math.max(3, (sim.score - shown) * 0.16)) : sim.score; set('score', 't', fmt(shown)); set('countText', 't', sim.percent + '%'); set('countFill', 'width', sim.percent + '%');
  const c=sim.cat, zoom=c.zoom>0;
  set('damage','t','$'+fmt(sim.damage)+' damage');
  [c.state==='star'||c.state==='win',sim.percent>=50,sim.pickle].forEach((v,i)=>$('paws').children[i].classList.toggle('on',v));
  $('meter').classList.toggle('active',zoom);
  $('meter').firstElementChild.style.transform='scaleX('+clamp(zoom?c.zoom/5:sim.combo/12,0,1)+')';
  $('meter').lastElementChild.textContent=zoom?'Zoomies ×2':sim.maximum?'∞ Mayhem':'Mayhem '+Math.min(sim.combo,12)+'/12';
  $('fuse').style.transform='scaleX('+clamp(sim.comboT/2.3,0,1)+')';
  const a=sim.arena;
  $('roamBtn').hidden=!sim.canExplore;
  $('climb').hidden=sim.roaming;
  $('snacks').hidden=!sim.roaming;
  set('roamBtn','t',(touchy?'':'T · ')+(sim.roaming?'Back to tree':a.ice?'Skate':'Explore'));
  $('slipBtn').setAttribute('aria-label',sim.roaming&&a.ice?'Brake':'Slip down');
  if(sim.roaming) set('snacks','t',a.found+' / 3 fish');
  const z=sim.sleeper, v=sim.vac;
  const roamCue = v?.riding(sim) ? (v.age<5 ? (touchy?'Steer with the stick • Jump to get off':'WASD or arrows to steer • Space to get off') : '') :
    z?.near && z.st!=='awake' ? (z.st==='deep' ? 'Zzz… Tiptoe to the cookies' : 'Freeze!') : a.age<6 ? a.ice ? (touchy?'Slide • Tap ↓ to brake':'Slide • C to brake') :
    (touchy?'Steer with the stick • Tap Jump twice':'WASD or arrows to run • Space twice to jump higher') :
    c.pad?.name && c.pad!==a.floor ? c.pad.name : c.r<a.inner+1 ? 'Jump toward the tree to climb' : '';
  const cue = c.state!=='play'?'':c.box && c.box.t>1.6 && !c.charge ? (touchy?'Tap Jump to pop out':'Space to pop out') : c.charge ? 'Pounce '+Math.round(c.charge*100)+'% • Release!' : c.reverse>0?'Gravity reversed!' :
    sim.roaming ? roamCue :
    sim.time<5 && !level && !sim.prog ? (touchy?'Push up and tap Jump':'W or ↑ + Space to climb') :
    sim.time<12 && !level && sim.prog===1 ? (touchy?'Tap Jump again in the air':'Jump again in the air') :
    c.pad===sim.crown?'Jump for the star!':'';
  set('hint','t',cue);
  const k = Math.round(clamp(sim.cat.y / sim.H, 0, 1) * 100); set('climbFill', 'height', k + '%'); set('climbCat', 'bottom', `calc(${k}% - 12px)`);
}
// crosshair, hairballs left, and two arrows: gold for the way up, red for trouble
let ammoWas = '';
function sights(on) {
  const live = on && mode === 'play' && sim.cat.state === 'play'; $('sight').hidden = !live; if (!on) return;
  if (coach) { const p = live && coach.target; if (p) arrow('guide', p.x, p.y + 1.2, p.z); else arrow('guide'); arrow('threat'); return; }
  const a = $('aim'), h = pov.hot; a.className = h ? 'hot' : ''; a.style.transform = `translate(${(pov.look.ax * 0.5 + 0.5) * innerWidth}px, ${(0.5 - pov.look.ay * 0.5) * innerHeight}px)`; const k = pov.ammo + (pov.licking ? 'l' : ''); if (k !== ammoWas) { ammoWas = k; [...$('ammo').querySelectorAll('i')].forEach((e, i) => e.classList.toggle('off', i >= pov.ammo)); $('ammo').classList.toggle('lick', pov.licking); }
  const s = sim, c = s.cat, n = s.next, top = c.pad === s.crown; if (!live || sim.roaming) { arrow('guide'); arrow('threat'); return; }
  const r = s.R(clamp(n.y, 0, s.H)) + 0.8 - (n.in || 0), th = n.ring ? c.th + Math.sign(c.vx || 1) * 0.1 : n.th; if (top) arrow('guide', 0, s.H + 2.7, 0); else arrow('guide', Math.sin(th) * r, n.y + 0.9, Math.cos(th) * r);
  if (s.lob) { const [x, y, z] = s.lobAt(s.lob); arrow('threat', x, y, z); } else { const b = s.haz.find(q => q.kind === 'bird' && !q.dead && Math.abs(q.y - c.y - 0.5) < 1.6 && Math.abs(s.dx(q.th, q.y)) < 6 && s.dx(q.th, q.y) * q.spd < 0); if (b) { const q = s.R(clamp(b.y, 0, s.H)) + PHY.off; arrow('threat', Math.sin(b.th) * q, b.y, Math.cos(b.th) * q); } else arrow('threat'); }
}
function arrow(id, x, y, z) {
  const e = $(id); if (x === undefined) { e.hidden = true; return; } V.set(x, y, z).applyQuaternion(world.quaternion).applyMatrix4(camera.matrixWorldInverse); const t = Math.tan(camera.fov * Math.PI / 360), k = Math.max(0.2, -V.z), nx = V.x / (k * t * camera.aspect), ny = V.y / (k * t); if (V.z < 0 && Math.abs(nx) < 0.9 && Math.abs(ny) < 0.88) { e.hidden = true; return; }
  const a = Math.atan2(V.y, V.x), m = Math.min(innerWidth, innerHeight * 1.5), X = innerWidth / 2 + Math.cos(a) * m * 0.36, Y = innerHeight / 2 - Math.sin(a) * innerHeight * 0.31; e.hidden = false; e.style.transform = `translate(${X}px, ${Y}px)`; e.firstElementChild.style.transform = `rotate(${-a}rad)`;
}
const PLOPS = ['Somebody: “Is that… a hairball?”', 'Somebody: “It is warm. Why is it warm?”', 'Somebody: “On my good coat!”', 'Somebody: “Incoming!”', 'Somebody: “I felt that in my soul.”', 'Somebody: “It landed in my cocoa.”'];
const NAGS = ['Emmy: “Mew.” (Translation: up.)', 'Emmy: “Mew!” (Translation: why have we stopped.)', 'Emmy: “Mew! Mew!” (Translation: MEW.)', 'Emmy has a small voice and a large agenda.'];
let sayT = 0, sayQ = 0; const said = new Set();
function say(t, force) { if (!force && (sayT > 0 || sayQ > 0)) return; $('say').textContent = t; $('say').classList.add('on'); sayT = 2.6 + t.length * 0.022; sayQ = sayT + (force ? 1.5 : 4.5); }
function heckle() { let q = def.says.filter(x => !said.has(x)); if (!q.length) { said.clear(); q = def.says; } const t = pick(q); if (sayT <= 0 && sayQ <= 0) { said.add(t); say(t); } }
const pops = Array.from({ length: 16 }, () => { const b = document.createElement('b'); $('pops').append(b); return { b, t: 0 }; }); let popI = 0;
function pop(text, th, y, r, { c = '#fff6ea', s = 1 } = {}) { V.set(Math.sin(th) * r, y, Math.cos(th) * r).applyMatrix4(world.matrixWorld).project(camera); const p = pops[popI = (popI + 1) % pops.length]; let X = (V.x * 0.5 + 0.5) * innerWidth, Y = (-V.y * 0.5 + 0.5) * innerHeight; if (V.z > 1) return; if (coach) X = innerWidth / 2 + (X - innerWidth / 2) * Math.max(0, 1 - text.length * s * 11 / innerWidth); /* long cheers stay on a narrow screen */ else if (fp() && Math.hypot(X - innerWidth / 2, Y - innerHeight / 2) < innerHeight * 0.17) { X += (popI % 2 ? 1 : -1) * Math.min(innerWidth * 0.24, 190); Y += innerHeight * 0.1; } /* keep the crosshair clear */ p.b.textContent = text; p.b.style.color = c; p.b.getAnimations().forEach(a => a.cancel()); const at = (dy, k) => `translate(${clamp(X, 40, innerWidth - 90)}px, ${Y + dy}px) translate(-50%, -50%) scale(${k * s})`; p.b.animate([{ transform: at(0, 0.4), opacity: 0 }, { transform: at(-14, 1.15), opacity: 1, offset: 0.16 }, { transform: at(-30, 1), opacity: 1, offset: 0.65 }, { transform: at(-54, 0.95), opacity: 0 }], { duration: 950 + s * 250, easing: 'ease-out' }); }

// ---------- input: keyboard, touch, mouse, gamepad
const K = {}, tap = {}, on = k => K[k] || tap[k] > performance.now(), inp = { x: 0, jump: false, jumpP: false, swatP: false, downP: false }, tch = { x: 0, y: 0, jump: false, id: null, ox: 0, oy: 0, look: null, lx: 0, ly: 0, far: 0, t: 0 }; let pad = {};
function clearKeys() { for (const k in K) K[k] = false; for (const k in tap) tap[k] = 0; tch.x = tch.y = 0; tch.jump = false; tch.charge=false; if(sim)sim.cat.charge=0; inp.jumpP=inp.swatP=inp.downP=false; tch.id = tch.look = null; pov.lost(); $('jumpBtn').classList.remove('dn'); }
const JUMP = ['Space', 'KeyZ'], SWAT = ['KeyX', 'ShiftLeft', 'ShiftRight'], DOWN = ['KeyC'], SPIT = ['KeyF', 'Enter'];
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey) return; const playing = mode === 'play' || mode === 'swoop'; if (playing && (e.code==='Tab'||JUMP.includes(e.code) || e.code.startsWith('Arrow'))) e.preventDefault(); if (e.repeat) return; K[e.code] = true; tap[e.code] = performance.now() + 70; /* a quick tap can start and end inside one frame */ audio.start();
  if(mode==='play' && e.code==='KeyT') toggleExplore();
  if(playing && e.code==='Tab'){e.preventDefault();pov.face(sim);}
  if (JUMP.includes(e.code)) { if (mode === 'play') inp.jumpP = true; if (mode === 'swoop') modeT = 9; if (mode === 'win') modeT += 9; } if (coach) { if (e.code === 'KeyR' && mode === 'play') again(); } else { if (SWAT.includes(e.code) && mode === 'play') inp.swatP = true; if (DOWN.includes(e.code) && mode === 'play') inp.downP = true; if (SPIT.includes(e.code) && mode === 'play') pov.fire(true); if (e.code === 'KeyR' && mode === 'play') pov.groom(); }
  if (mode === 'nap') { stir(); if (e.code === 'ArrowRight') nap.skip(); }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (playing) pause(); else if (mode === 'nap') wake(); else if (mode === 'closet') dressed(); else if (install.open) install.close(); else if (mode === 'pause') resume(); else if (mode === 'map') toTitle(); else if (mode === 'card'||mode==='album') toMap(); else if(mode==='studio') $('leave').click(); } if (e.code === 'KeyM') $('mute').click();
});
$('iris').addEventListener('animationend', () => $('iris').classList.remove('open'));
addEventListener('keyup', e => { K[e.code] = false; if (SPIT.includes(e.code)) pov.fire(false); }); addEventListener('blur', () => { clearKeys(); });
const useTouch = () => { if (!touchy) { touchy = true; $('touch').hidden = !(mode === 'play' || mode === 'swoop'); } };
canvas.addEventListener('pointerdown', e => {
  audio.start(); if (mode === 'title') { if (photo) { if (photo.t < 0) morph(); return; } mew(1); looks = 1.2; emmy.blink(); return; } if (mode === 'nap') { stir(); nap.poke(emmy); return; } if (mode === 'swoop') modeT = 9; if (mode === 'win') modeT += 9; if (mode !== 'play') return;
  if (e.pointerType === 'mouse') { if(e.button===1){pov.face(sim);return;} if (e.button === 2) inp.swatP = !coach; else { if (!pov.locked) { pov.lock(); pov.cursor(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); } if (!coach) pov.fire(true); } return; } useTouch(); try { canvas.setPointerCapture(e.pointerId); } catch { /* the finger already left */ }
  if (e.clientX < innerWidth * 0.5 && tch.id === null) { tch.id = e.pointerId; tch.ox = e.clientX; tch.oy = e.clientY; tch.dn = false; stick(e.clientX, e.clientY, 0); } else if (tch.look === null) { tch.look = e.pointerId; tch.lx = e.clientX; tch.ly = e.clientY; tch.far = 0; tch.t = performance.now(); }
});
canvas.addEventListener('pointermove', e => {
  if (mode === 'nap') stir();
  if (mode === 'title') mouse = (e.clientX / innerWidth - 0.5) * 2;
  if (e.pointerType === 'mouse') { if (mode !== 'play') return; if (pov.locked) { if (Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400) pov.turn(e.movementX * 0.0023, e.movementY * 0.0021); } else pov.cursor(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); return; }
  if (e.pointerId === tch.look) { const dx = e.clientX - tch.lx, dy = e.clientY - tch.ly; tch.far += Math.abs(dx) + Math.abs(dy); tch.lx = e.clientX; tch.ly = e.clientY; if (tch.far > 9) pov.turn(dx * 0.0062, dy * 0.0052); return; }
  if (e.pointerId !== tch.id) return; const R = 40; let x = e.clientX - tch.ox, y = e.clientY - tch.oy; const d = Math.hypot(x, y); if(d>8)tch.dn=true; /* the stick follows the thumb */ if (d > R) { tch.ox += x * (1 - R / d); tch.oy += y * (1 - R / d); x *= R / d; y *= R / d; }
  tch.x = Math.abs(x / R) < 0.2 ? 0 : clamp(x / R * 1.3, -1, 1); tch.y = Math.abs(y / R) < 0.2 ? 0 : clamp(-y / R * 1.3, -1, 1); stick(null, null, x / R, y / R);
});
addEventListener('pointerup', e => { if (e.pointerType === 'mouse') pov.fire(false); });
document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === canvas; pov.onLock(on); if (!on && mode === 'play') pause(); });
const lift = e => { if (e.pointerId === tch.look) { tch.look = null; if (tch.far < 10 && performance.now() - tch.t < 260 && mode === 'play' && !coach) pov.fire(true, [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]); /* tap something to cough at it */ } if(e.pointerId===tch.id && !tch.dn && mode==='play' && !coach && e.type==='pointerup') pov.fire(true,[e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2]);
  if (e.pointerId === tch.id) { tch.id = null; tch.x = tch.y = 0; stick(null, null, 0); const s = $('stick').style; s.left = s.top = s.bottom = ''; } if (e.pointerId === tch.jump) tch.jump = false; }; canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
function stick(x, y, v, u = 0) { const s = $('stick'); if (x !== null) { s.style.left = clamp(x - 62, 8, innerWidth) + 'px'; s.style.top = clamp(y - 62, 8, innerHeight - 130) + 'px'; s.style.bottom = 'auto'; } s.firstElementChild.style.transform = `translate(${v * 34}px, ${u * 34}px)`; }
const hold = (id, dn, up) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* same */ } b.classList.add('dn'); dn(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { b.classList.remove('dn'); up && up(); }); }; hold('pawBtn',()=>{inp.swatP=true;}); hold('centerBtn',()=>pov.face(sim));
function again() { if (!sim.arena.mark) return; sim.arena.again(sim); coach.row = 0; fellT = 0; Object.assign(prev, { th: sim.cat.th, y: sim.cat.y, r: sim.cat.r }); pov.face(sim); audio.fx('ooze'); fx.burst(sim.arena.x, sim.cat.y + 0.5, sim.arena.z, 18, { s: 3, up: 3, size: 0.17, t: 0.6, cols: GLIT }); }
hold('againBtn', () => { if (mode === 'play') again(); });
hold('chargeBtn',()=>{tch.charge=true;},()=>{tch.charge=false;});
hold('jumpBtn', () => { if (mode === 'play') inp.jumpP = true; if (mode === 'swoop') modeT = 9; tch.jump = 'b'; }, () => { if (tch.jump === 'b') tch.jump = false; }); hold('swatBtn', () => { if (mode === 'play') pov.fire(true); }, () => pov.fire(false)); hold('slipBtn', () => { inp.downP = true; });
let mouse = 0; addEventListener('contextmenu', e => { if (e.target === canvas || e.target.closest?.('#touch')) e.preventDefault(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); audio.sleep(true); } else { audio.sleep(false); if (mode === 'nap') keepAwake(true); } });
const install = offerInstall({ $, click, show, coarse });
let turnV = 0;
function read(dt) {
  sim.easy = touchy; // a kinder climb for thumbs
  let st = (on('KeyD') ? 1 : 0) - (on('KeyA') ? 1 : 0), f = (on('KeyW') || on('ArrowUp') ? 1 : 0) - (on('KeyS') || on('ArrowDown') ? 1 : 0), tu = (on('ArrowRight') || on('KeyE') ? 1 : 0) - (on('ArrowLeft') || on('KeyQ') ? 1 : 0), j = JUMP.some(on); if (tch.x) st = tch.x; if (tch.y) f = tch.y; if (tch.jump) j = true;
  const g = navigator.getGamepads?.()?.[0];
  inp.charge=!!(on('KeyV')||tch.charge||g?.buttons[6]?.pressed);
  if (g) { const explore=g.buttons[4]?.pressed;
    if(explore&&!pad.explore&&mode==='play') toggleExplore();
    const rec=g.buttons[3]?.pressed; if(rec&&!pad.rec&&mode==='play') pov.face(sim); const z = v => (Math.abs(v || 0) > 0.2 ? v : 0); st = z(g.axes[0]) || st; f = -z(g.axes[1]) || f; if (z(g.axes[2]) || z(g.axes[3])) pov.turn(z(g.axes[2]) * 3 * dt, z(g.axes[3]) * 2.2 * dt); const rt = g.buttons[7]?.pressed || g.buttons[5]?.pressed; if (rt !== !!pad.rt && mode === 'play' && !coach) pov.fire(!!rt); const a = g.buttons[0]?.pressed, b = g.buttons[2]?.pressed || g.buttons[1]?.pressed, s = g.buttons[9]?.pressed, dn = g.buttons[13]?.pressed || g.buttons[10]?.pressed; if (dn && !pad.dn) inp.downP = true; if (a) j = true; if (a && !pad.a) { if (mode === 'play') inp.jumpP = true; else document.querySelector('.screen.show .big')?.click(); } if (b && !pad.b) { if (!coach) inp.swatP = true; else if (mode === 'play') again(); } if (s && !pad.s) mode === 'pause' ? resume() : pause(); pad = { explore, rec, a, b, s, dn, rt: !!rt }; }
  turnV += (tu * 2.7 - turnV) * Math.min(1, dt * 12); if (mode === 'play') { if (Math.abs(turnV) > 0.02) pov.turn(turnV * dt, 0); pov.drift(dt, sim, !!(f || st), f < 0 && !st); const c = sim.cat, a = Math.sin(pov.look.yaw); if (!sim.roaming && !f && !st && c.pad && Math.abs(c.vx) < 1.2 && Math.abs(a) > 0.3) c.face = Math.sign(a); /* standing still, she faces where you look */ }
  if(sim.roaming){
    const a=pov.look.yaw;
    inp.wx=f*Math.sin(a)-st*Math.cos(a);
    inp.wz=f*Math.cos(a)+st*Math.sin(a);
    inp.x=0; inp.jump=j; inp.nudged=false;
    return;
  }
  inp.x = mode === 'play' ? sim.assist(f || st ? pov.steer(f, st, sim) : pov.steer(0, 0, sim)) : 0; inp.nudged = !f && !st; inp.jump = j;
}

// ---------- turning game events into noise, glitter and remarks
const GLIT = ['#ffd24a', '#ffffff', '#ff6a78', '#7ae09a', '#7ac0ff'];
const at = (th, y, r = sim.R(clamp(y, 0, sim.H)) + PHY.off) => [Math.sin(th) * r, y, Math.cos(th) * r];
const orig = { spray: ['Pssht!', 'Human: “I have the spray bottle!”'], snowball: ['Splat!', 'Somebody: “Got her!”'] };
const EV = {
  toTree(e,c){
    pov.face(sim);
    Object.assign(prev,{th:c.th,y:c.y,r:c.r});
    say('Follow the gold paw.',1);
  },
  floorLand(e,c){
    pov.land(e.v); emmy.land(e.v); audio.fx('land',e.v);
    if(e.v>6) fx.burst(...at(c.th,c.y+.1,c.r),7,{s:1.9,up:1.3,t:.36,size:.12,cols:['#fff7d9','#d3f4ff']});
  },
  leap(e, c) {
    if (!coach) return; const old = { ...coach.best }, r = coach.land(e); fellT = r.floor ? 6 : 0; gymRoom.landed(r);
    const cheer = (t, s = 1.2) => { pop(t, c.th, c.y + 1.7, c.r, { c: '#ffd24a', s }); fx.burst(...at(c.th, c.y + 0.7, c.r), 22, { s: 4, up: 4, size: 0.2, t: 0.8, cols: GLIT }); };
    if (r.news.length || r.drills.length) keep();
    if (r.drills.length) { audio.fx('wreath'); mew(1); cheer(r.drills.at(-1).cheer, 1.5); if (coach.complete) { emmy.wear('champ'); audio.fx('win'); say('Coach Vac: “Gold sweatband. I am not crying, I am full of dust.”', 1); } else say(pick(PRAISE), 1); }
    else if (r.news.includes('far') && old.far) { audio.fx('zoom'); mew(1); cheer(`${feet(r.far)}! New best`, 1.4); }
    else if (r.news.includes('high') && old.high) { audio.fx('nap'); cheer(`${feet(coach.best.high)} up! New best`); }
    else if (r.far * FEET >= 2) pop(feet(r.far), c.th, c.y + 1.6, c.r, { s: 1.05 });
    else if (r.floor && e.jumped && e.from.p !== sim.arena.floor && e.from.y > 6 && Math.random() < 0.6) say(pick(FLOORED));
  },
  treat(e,c) {
    mew(1); pop(e.n===3?'All three fish!':'Yum!',c.th,c.y+1.4,c.r);
    fx.burst(e.p.x,e.p.y+1,e.p.z,24,{s:3,up:3,size:.18,t:.7,cols:GLIT});
  },
  // Gravy
  belly(e, c) { audio.fx('oof'); tree.bump(e.g.p, 12); emmy.land(9); pop(e.g.hits > 1 ? 'Boing!' : 'Boing! +80', c.th, c.y + 1.5, c.r, { c: '#ffd24a', s: 1.3 }); if (e.g.hits === 1) say('Gravy has been used as a trampoline. Gravy does not mind.', 1); },
  gravy(e) { if (e.n === 1) say('Gravy is up here now. Nobody saw him move.'); },
  shove(e, c) { audio.fx('mrrp'); pop(pick(['Fine.', 'If I must.', '*sigh*']), e.th, e.y + 0.6, c.r, { c: '#ffd9a8' }); say('Gravy has moved. This happens once a year.', 1); },
  grumble(e, c) { audio.fx('mrrp'); pop(pick(['mrrp.', 'five more minutes', 'no.', 'I live here']), e.th, e.y + 0.7, c.r, { c: '#ffd9a8' }); },
  // Biscuit
  bark(e) { const near = clamp(1.15 - Math.hypot(camera.position.x - Math.sin(e.th) * e.r, camera.position.z - Math.cos(e.th) * e.r) / 34, 0.2, 1); audio.fx('bark', { n: e.n, v: near }); pop(e.n > 1 ? 'WOOF! WOOF!' : 'Boof.', e.th, e.y + 0.7, e.r, { c: '#ffe0b0', s: 0.9 + e.n * 0.2 }); if (e.n === 1 && !said.has('dog')) { said.add('dog'); say('Biscuit tolerates cats. From over there.', 1); } },
  chase() { mew(2); say(pick(['Biscuit has reconsidered. Run!', 'Too close! Get up on something!', 'Biscuit would like a word. Up, up, up!']), 1); },
  phew(e, c) { pop(e.n > 3 ? 'Close one!' : 'Close one! +80', c.th, c.y + 1.6, c.r, { c: '#a8f0c0', s: 1.3 }); },
  thump(e) { audio.fx('drum'); shake = 0.3; fx.burst(...at(e.th, 1.2, e.r), 16, { s: 3, up: 3, size: 0.18, t: 0.8, cols: def.pal.tree }); if (e.n) say('Biscuit hit the tree. Biscuit is helping.', 1); },
  lick(e, c) { audio.fx('slurp'); mew(1); emmy.land(6); pop('Slobbered!', c.th, c.y + 1.7, c.r, { c: '#9fdcff', s: 1.5 }); fx.burst(...at(c.th, c.y + 0.7, c.r), 16, { s: 3, up: 3, size: 0.14, t: 0.7, cols: ['#9fdcff', '#ffffff'] }); say('Caught, and licked. Emmy will never be dry again.', 1); },
  boop(e) { audio.fx('squeak'); pop('Boop.', e.th, e.y + 0.8, e.r, { c: '#ffd24a', s: 1.3 }); say('Right on the nose. Biscuit needs a moment.', 1); },
  bored() { say('Biscuit forgot what he was doing.', 1); },
  flee(e) { audio.fx('yelp'); pop(e.n > 1 ? 'Yipe!' : 'Yipe! +120', e.th, e.y + 0.8, e.r, { c: '#ffd24a', s: 1.4 }); say(pick(['Biscuit is not afraid of cats. Biscuit is afraid of that.', 'The tables have turned. They are also vacuuming.']), 1); },
  // the red dot
  laser(e) { audio.fx('dot'); if (e.n < 3) say(e.n > 1 ? 'It is back.' : 'A red dot! Emmy has never been so sure of anything.', 1); },
  dot(e) { audio.fx('dot'); emmy.blink(); fx.burst(...at(e.th, e.y + 0.2), 10, { s: 3, up: 2.5, size: 0.14, t: 0.5, cols: ['#ff1a2a', '#ff8a8a'] }); if (e.n < 5) pop(['Got it!', 'Got it?', 'It moved!', 'Nearly!'][e.n - 1], e.th, e.y + 1.1, sim.R(clamp(e.y, 0, sim.H)) + 0.8, { c: '#ff8a8a', s: 1 + e.n * 0.08 }); },
  battery(e, c) { audio.fx('wreath'); mew(1); pop('Dot defeated! +200', c.th, c.y + 1.6, c.r, { c: '#ff8a8a', s: 1.5 }); say('The battery died. Emmy is counting that as a win.', 1); }, dotgone() { say('Whoever had the laser pointer got bored.'); },
  // cardboard
  boxed(e, c) { audio.fx('flop'); emmy.land(9); tree.bump(e.b.p, 10); if (e.first) say(pick(['If it fits, she sits.', 'Ten thousand dollars of ornaments. She likes the box.', 'Nobody asked her to get in the box. Nobody had to.']), 1); else pop('Flop.', c.th, c.y + 1.4, c.r); },
  tipout(e, c) { audio.fx('flop'); emmy.land(3); tree.bump(e.p, 5); }, sits(e, c) { audio.fx('purr'); pop('purrrr +50', c.th, c.y + 1.4, c.r, { c: '#ffd9a8', s: 1.1 }); }, popout(e, c) { audio.fx('drum'); EV.jump({ p: e.b.p }, c); pop('Ta-da!', c.th, c.y + 1.3, c.r, { c: '#ffd24a', s: 1.2 }); }, boxsafe(e, c) { audio.fx('flop'); pop('Boxproof!', c.th, c.y + 1.5, c.r, { c: '#a8f0c0', s: 1.3 }); },
  // the robot vacuum
  ride(e, c) { audio.fx('motor', 1); emmy.land(5); pov.look.quiet = 9; if (!e.n) pop('Beep! +100', c.th, c.y + 1.7, c.r, { c: '#7af0b0', s: 1.3 }); say(e.n ? 'The vacuum has stopped asking questions.' : 'Emmy is driving. Go and visit Biscuit.', 1); },
  ram(e, c) { spectacle.impact(e); audio.fx('nut'); shake = 0.22; pop('Crunch! +40', c.th, c.y + 1.5, c.r, { c: '#ffd24a', s: 1.2 }); fx.burst(e.x, 0.8, e.z, 22, { s: 5, up: 5, size: 0.24, t: 0.9, cols: GLIT }); }, bonk(e) { audio.fx('bonk'); shake = 0.14; pop('Bonk.', e.th, 1.9, e.r); },
  ramtree(e, c) { audio.fx('drum'); shake = 0.35; mew(1); fx.burst(...at(e.th, 1.2, sim.R(0) + 1), 24, { s: 4, up: 4, size: 0.2, t: 0.9, cols: def.pal.tree }); pop('Timberrr!', c.th, c.y + 1.7, c.r, { c: '#ffd24a', s: 1.4 }); if (e.n) say('The vacuum hit the tree. That was not in the manual.'); },
  // somebody is asleep
  hush(e) { snoreT = 0; if (!said.has('hush')) { said.add('hush'); say('Move while he snores. When he stops, you are an ornament.', 1); } }, stir() { audio.fx('snort'); }, statue(e, c) { pop(pick(['I am an ornament.', 'Not a cat.', 'Just a lamp.', 'Fa la la la… nothing.']), c.th, c.y + 1.6, c.r, { c: '#a8f0c0', s: 1.2 }); },
  scold(e, c) { audio.fx('mrrp'); mew(1); pop('Emmy. No.', c.th, c.y + 1.5, c.r, { c: '#ffd9a8', s: 1.5 }); say(e.n > 1 ? 'He is asleep again already. Freeze when the snoring stops.' : 'Caught! She was put down very gently, over there.', 1); }, cookies(e, c) { audio.fx('caught'); mew(2); pop('Cookies! +250', c.th, c.y + 1.7, c.r, { c: '#ffd24a', s: 1.6 }); fx.burst(...at(c.th, c.y + 0.6, c.r), 26, { s: 3.4, up: 4, size: 0.18, t: 0.9, cols: ['#c98a4a', '#4a2a16', '#ffd24a'] }); say('He will blame Biscuit.', 1); },
  unwind(e, c) { audio.fx('thread', 3 + e.w.paid); if (e.w.paid % 2 === 0) pop(feet(e.w.length) + ' of lights!', c.th, c.y + 1.5, c.r, { c: '#ffe9a8', s: 0.9 + e.w.paid * 0.08 }); }, unravelled(e, c) { audio.fx('wreath'); audio.fx('creak'); if (!reduced) blackout = 0.55; mew(1); pop('Unravelled! +250', c.th, c.y + 1.7, c.r, { c: '#ffd24a', s: 1.6 }); fx.burst(...at(c.th, c.y + 0.6, c.r), 34, { s: 5, up: 5, size: 0.2, t: 1, cols: def.pal.lights }); say(pick(['It took the humans four hours to hang those.', 'One string, no knots. Professional work.', 'Those lights were load-bearing.']), 1); },
  charged(e,c){EV.jump({},c);pop('Pounce!',c.th,c.y+1.2,c.r);},
  wave(e){spectacle.wave(e);shake=reduced?0:.12;pop('Shockwave!',e.th,e.y,sim.R(e.y)+.5);},
  thaw(e){pop('Spring loaded!',e.o.th,e.o.y,sim.R(e.o.y)+.5);},
  swing(){say('Candy cane express!',1);},
  iceboost(e,c){EV.jump({},c);say('Instant spring!',1);},
  snag(e,c){audio.fx('thread',2);say('She has the end of the lights. Keep going!',1);},
  repair(e){say('Santa put one back. How dare he.',1);fx.burst(e.o.x,e.o.y,e.o.z,20,{cols:GLIT});},
  theft(e){say('Gull stole '+(e.o.type==='catnip'?'the catnip!':'an ornament!')+' Swat it back!',1);},
  souvenir(){sim.newItem=!save.items[def.id];save.items[def.id]=true;keep();say('Souvenir collected • '+def.item,1);},

  jump(e, c) { audio.fx('jump'); fx.burst(...at(c.th, c.y + 0.1,c.r), 5, { s: 1.6, up: 1, size: 0.16, t: 0.45, cols: ['#ffffff'] }); if (e.p) tree.bump(e.p, 7); }, jump2(e, c) { audio.fx('jump2'); fx.burst(...at(c.th, c.y + 0.2,c.r), 9, { s: 2.4, up: 0.5, size: 0.09, t: 0.5, cols: GLIT, g: 4 }); },
  land(e, c) { pov.land(e.v); audio.fx('land', e.v); emmy.land(e.v); tree.bump(e.p, e.v); if (e.v > 6 && e.p.kind !== 'ground') fx.burst(...at(c.th, c.y + 0.1), 7, { s: 2.6, up: 1.6, size: 0.17, t: 0.55, cols: ['#ffffff', '#dceaff'] }); }, scramble(e, c) { pov.land(3); audio.fx('scramble'); emmy.land(4); tree.bump(e.p, 8); if (Math.random() < 0.3) pop('scrabble!', c.th, c.y + 1.4, c.r, { s: 0.8 }); },
  thread(e, c) { tree.bump(e.p, 3); audio.fx('thread', e.n); fx.burst(...at(c.th, sim.top(e.p)), 5, { s: 1.8, up: 1.5, size: 0.09, t: 0.6, cols: ['#8fd08a', '#e9f3fb'] }); if (e.n > 1) pop(e.n > 5 ? `Boneless! ×${e.n}` : e.n > 3 ? `Noodle! ×${e.n}` : `Threaded ×${e.n}`, c.th, c.y + 1.5, c.r, { c: '#a8f0c0', s: 0.8 + Math.min(e.n, 6) * 0.1 }); },
  ooze(e, c) { audio.fx('ooze'); tree.bump(e.p, 5); if (Math.random() < 0.4) pop(pick(['bloop', 'glorp', 'pours self']), c.th, c.y + 1.2, c.r, { s: 0.85 }); }, grab(e, c) { audio.fx('scramble'); tree.bump(e.p, 6); if (Math.random() < 0.5) pop(pick(['Got it!', 'Claws!', 'Totally planned.']), c.th, c.y + 1.9, c.r, { s: 0.9 }); },
  spring(e, c) { audio.fx('drum'); tree.bump(e.p, 16); emmy.land(9); pop('Boing!', c.th, c.y + 1.2, c.r, { c: '#ffd24a' }); }, swat() { audio.fx('swat'); },
  knock(e) { audio.fx('knock', { type: e.type, n: sim.combo }); fx.burst(e.x, e.y, e.z, e.type === 'gold' ? 18 : 8, { s: 3.4, up: 2.5, size: 0.17, t: 0.6, cols: e.type === 'gold' ? ['#ffd24a', '#fff3c4'] : GLIT }); if(sim.knocked===4 || sim.knocked===14 || sim.knocked===30) {
      say(sim.knocked===4?'“What was that?”':sim.knocked===14?'“Somebody get the cat!”':'“SAVE YOURSELVES!”',1);
    } else if (Math.random() < 0.06) heckle();
    fx.burst(e.x,e.y,e.z,sim.maximum?13:5,{cols:def.pal.tree,s:2.1,up:1.4,g:8,t:1.25,size:.16}); if (e.type === 'special') pop(`${def.item}!`, e.o.th, e.y + 0.9, 8, { s: 0.75 }); if (e.type === 'ginger' && Math.random() < 0.3) pop(pick(['“Not the legs!”', '“My buttons!”', '“Tell my wife she’s sweet!”']), e.o.th, e.y + 0.9, sim.R(e.y) + 0.6, { s: 0.75 }); },
  smash(e) { const object=spectacle.impact(e);
    if(object) say({parcel:'That present is a little flatter now.',spectator:'Somebody: “Right in the cocoa!”',stool:'There goes the good china.'}[object],1);
    const c = sim.cat, near = clamp(1 - c.y / 30, 0.12, 1); audio.fx('smash', { glass: isGlass(e.type), v: near }); fx.burst(e.x, 0.3, e.z, isGlass(e.type) ? 9 : 4, { s: 4, up: 4, size: 0.2, t: 0.8, cols: isGlass(e.type) ? GLIT : ['#b5702f', '#fff6ea'] }); },
  score(e, c0) { panic = Math.min(1, panic + 0.05); const c = $('combo'); if (e.combo > 1) { c.classList.add('on'); c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); c.firstElementChild.textContent = `${e.combo} in a row${e.m > 1 ? `, ×${e.m}` : ''}`; let n = ''; for (const [k, t] of COMBOS) if (e.combo >= k) n = t; c.querySelector('span').textContent = n; } if (e.why === 'orn' && e.type !== 'pickle' && e.type !== 'catnip') pop('+' + e.pts, e.th, e.y + 0.3, sim.R(clamp(e.y, 0, sim.H)) + 0.6, { c: e.type === 'gold' ? '#ffd24a' : e.m > 1 ? '#ffe9a8' : '#fff6ea', s: clamp(0.75 + e.pts / 260, 0.75, 1.6) }); else if (e.why === 'mouse') pop(`Mouse! +${e.pts}`, e.th, e.y + 0.6, sim.R(e.y) + 0.8, { c: '#ffb7cb', s: 1.4 }); else if (e.why === 'bird') pop(`${def.bird === 'gull' ? 'Mine!' : 'Coo!'} +${e.pts}`, e.th, e.y, sim.R(e.y) + 0.8, { s: 1.1 }); else if (e.why === 'gulp') pop(`Gulp! +${e.pts}`, e.th, e.y, sim.R(e.y) + 0.8, { c: '#ffd24a', s: 1.5 }); else if (e.why === 'long') pop(`Long cough! +${e.pts}`, e.th, e.y + 0.4, sim.R(clamp(e.y, 0, sim.H)) + 0.8, { c: '#a8f0c0' }); else if (e.why === 'shot') { fx.burst(...at(e.th, e.y), 22, { s: 5, up: 3, size: 0.26, cols: ['#ffffff', '#9fdcff'] }); pop(`Blocked! +${e.pts}`, c0.th, c0.y + 1, c0.r, { c: '#ffd24a', s: 1.4 }); } else if (e.why === 'nut') pop(`Cracked! +${e.pts}`, e.th, e.y, sim.R(e.y) + 0.8, { c: '#ffd24a', s: 1.2 }); else if (e.why === 'choo') pop('All aboard!', e.th, e.y + 0.6, sim.R(e.y) + 0.8); },
  hit(e) { fx.burst(e.x, e.y, e.z, 7, { s: 3, up: 2, size: 0.2, t: 0.5, g: 6, cols: ['#7d7263', '#94897a', '#d9cdb9'] }); }, needles(e) { audio.fx('puff'); fx.burst(e.x, e.y, e.z, 5, { s: 2, up: 1, size: 0.16, t: 0.5, cols: ['#4f8a4a', '#8fd08a'] }); },
  plop(e) { audio.fx('puff'); fx.burst(e.x, e.y, e.z, 6, { s: 2, up: 2, size: 0.2, t: 0.5, cols: ['#7d7263', '#d9cdb9'] }); if (Math.random() < 0.3) say(pick(PLOPS)); }, clink(e) { audio.fx('clink'); fx.burst(e.x, e.y, e.z, 12, { s: 4, up: 3, size: 0.24, t: 0.7, cols: ['#ffd24a', '#fff3c4'] }); say('Clink. The star is a paws-on job.', 1); },
  comboEnd() { $('combo').classList.remove('on'); }, gust(e) { audio.fx('gust'); say(e.d > 0 ? 'Gust! It is blowing right.' : 'Gust! It is blowing left.', 1); }, slip() {},
  fall(e, c) { audio.fx('fall'); audio.duck(0.25, 0.1); $('combo').classList.remove('on'); say(pick(FALLS), 1); pop(pick(['Mrrow!', 'Uh oh!', 'NOPE!']), c.th, c.y + 1.5, c.r, { s: 1.6, c: '#ffd24a' }); }, splatcat(e) { audio.fx('splatcat'); shake = 0.35; fx.burst(Math.sin(e.th) * e.r, 0.3, Math.cos(e.th) * e.r, 34, { s: 6, up: 6, size: 0.36, t: 1, cols: def.ground === 'water' ? ['#9fdcff', '#ffffff'] : ['#ffffff', '#dceaff'] }); if (sim.tries > 1) $('iris').className = 'shut'; },
  respawn(e, c) { pov.face(sim); $('iris').className = 'open'; setTimeout(() => { if ($('iris').className === 'open') $('iris').className = ''; }, 700); audio.duck(1); mew(2); cam.th = c.th; cam.y = c.y; say(sim.tries === 1 ? 'Last try. No pressure. Some pressure.' : 'Two tries left. The other six lives are in storage.', 1); }, over() { audio.fx('over'); audio.duck(0.2); go('over'); },
  nap(e, c) { audio.fx('nap'); setTimeout(() => mode === 'play' && mew(1), 500); pop('Nap spot saved', c.th, c.y + 1.7, c.r, { c: '#a8f0c0', s: 1.2 }); fx.burst(...at(c.th, c.y + 0.6), 20, { s: 3, up: 4, cols: ['#a8f0c0', '#ffd24a'], t: 0.9, g: 6 }); }, wreath(e) { if(def.flip)say('Which way is up?!',1); audio.fx('wreath'); emmy.land(2); fx.burst(...at(e.th, e.y), 24, { s: 4, up: 4, cols: ['#2f8f4f', '#e0162b', '#ffd24a'], t: 0.8 }); },
  pickle(e, c) { audio.fx('pickle'); shake = 0.25; pop('PICKLE!!', c.th, c.y + 1.6, c.r, { c: '#a5dc62', s: 2 }); say('Emmy found the Christmas pickle. Emmy is leaving.', 1); fx.burst(...at(c.th, c.y + 0.4), 30, { s: 5, up: 2, cols: ['#7cc242', '#c8f08a'], t: 0.9 }); }, zoom(e, c) { audio.fx('zoom'); mew(2); audio.tempo(1.25); pop(e.nip ? 'CATNIP!' : 'ZOOMIES!', c.th, c.y + 1.6, c.r, { c: '#6fe08a', s: 1.8 }); say(e.nip ? 'Catnip sock. Double points, zero judgement.' : 'Zoomies! Double points!', 1); },
  choo() { audio.fx('choo'); }, hurt(e, c) { pov.hurt(); audio.fx('hurt'); shake = 0.3; $('combo').classList.remove('on'); pop(pick({ bird: ['Bonk!', 'Rude!'], nut: ['CHOMP!'], icicle: ['Brrr!'], spray: ['Pssht!', 'Betrayal!'], snowball: ['Splat!'] }[e.why] || ['Ow!']), c.th, c.y + 1.4, c.r, { c: '#ff9aa4', s: 1.3 }); }, birdhit(e) { audio.fx('bird'); fx.burst(...at(e.th, e.y), 16, { s: 3, up: 2, size: 0.26, g: 3, t: 1.3, cols: ['#ffffff', '#c9d3df'] }); }, nuthit(e) { audio.fx('nut'); if(e.gulp)fx.burst(...at(e.th,e.y+1),70,{s:10,up:9,cols:GLIT}); fx.burst(...at(e.th, e.y + 0.8), 16, { s: 4, up: 4, cols: ['#c4142b', '#1b2a55', '#ffd24a'] }); }, chomp() { audio.fx('chomp'); },
  crackle() { audio.fx('creak'); }, icebreak(e) { audio.fx('ice'); fx.burst(...at(e.th, e.y), 14, { s: 3, up: 3, cols: ['#dff8ff', '#8fd4f7'] }); }, aim(e) { audio.fx('aim'); say(orig[e.skin][1], 0); }, splat(e) { audio.fx('splat'); fx.burst(...at(e.th, e.y), 18, { s: 4, up: 3, size: 0.24, cols: e.skin === 'spray' ? ['#7fd4ff', '#d8f4ff'] : ['#ffffff', '#dceaff'] }); }, creak() { audio.fx('creak'); }, snap(e) { audio.fx('snap'); pop('snap', e.p.th, e.p.y + 0.5, sim.R(e.p.y) + 0.6, { s: 0.9 }); }, bigsmash(e) { spectacle.breakTwig(e); audio.fx('bigsmash'); fx.burst(Math.sin(e.th) * e.r, 0.4, Math.cos(e.th) * e.r, 30, { s: 7, up: 7, size: 0.32, t: 1, cols: GLIT }); },
  mouse(e) { audio.fx('squeak'); pop('squeak?', e.th, e.y + 1, sim.R(e.y) + 0.6, { s: 0.85, c: '#ffd9e2' }); }, squeak() { audio.fx('squeak'); }, caught(e) { audio.fx('caught'); fx.burst(...at(e.th, e.y + 0.4), 16, { s: 3, up: 4, cols: ['#ffb7cb', '#ffffff', '#ffd24a'] }); if (sim.mice === 1) say('Mouse caught, scolded, and released.', 1); },
  pounce() { $('touch').hidden=true; $('hud').classList.add('finale'); mew(1); $('combo').classList.remove('on'); slowTo(0.45, 0.5); }, starhit() { audio.fx('starhit'); audio.duck(0.12, 0.05); shake = 0.5; slowTo(0.22, 1.0); fx.burst(0, sim.H + 2.6, 0, 60, { s: 9, up: 6, size: 0.34, t: 1.5, g: 7, cols: ['#ffd24a', '#fff3c4', '#ffffff'] }); say('Star: detached.', 1); }, starcrash(e) { elapsed=.001; say(stories[def.id][1],1); audio.fx('starcrash'); shake = 0.6; fx.burst(e.x, 0.6, e.z, 80, { s: 10, up: 11, size: 0.4, t: 1.5, cols: ['#ffd24a', '#fff3c4', '#ff6a78'] }); panic = 1; blackout = 1.5; }, win() { go('win'); audio.fx('win'); audio.duck(0.6); },
};
const PRAISE = ['Coach Vac: “Again. But higher.”', 'Coach Vac: “I felt that through the floorboards.”', 'Coach Vac: “Textbook. If cats read textbooks.”', 'Coach Vac: “Nice pants. Nicer jump.”', 'Coach Vac: “That lamp never stood a chance.”'];
const FLOORED = ['Coach Vac: “The floor is also a personal best.”', 'Coach Vac: “Shake it off. Lick it off. Whatever you do.”', 'Coach Vac: “I will vacuum around you.”', 'Coach Vac: “Gravity: undefeated. For now.”'];
let blackout = 0; const slowTo = (v, t) => { slow = v; slowT = t; };

// ---------- camera
const dist = () => (portrait ? 14 : camera.aspect < 1.25 ? 12.4 : 11.4), ease = t => t * t * (3 - 2 * t);
function chase(dt, c, out) { // over the shoulder, on the outside of the tree
  const s = sim, nx = s.next, want = nx.ring ? c.vx * 0.05 : clamp(wrap(nx.th - c.th), -0.9, 0.9) * 0.42; cam.lead += (want - cam.lead) * (1 - Math.exp(-dt * 2.6));
  const fall = c.state === 'tumble', ty = fall ? Math.max(c.y, c.safeY - 9) : c.y, k = fall ? 2.4 : c.pad ? 6 : Math.abs(ty - cam.y) > 2.6 ? 7 : 3.4; cam.th += wrap(c.th + cam.lead - cam.th) * (1 - Math.exp(-dt * 6.5)); cam.y += (ty - cam.y) * (1 - Math.exp(-dt * k));
  const y = clamp(cam.y, 0, s.H + 3), slope = s.R(Math.min(s.H, y + 2.5)) - s.R(Math.max(0, y - 1)), under = clamp(slope * 1.3 + 0.35, 0, 1), r = s.R(clamp(y, 0, s.H)) + PHY.off, D = r + dist(), h = lerp(portrait ? 4.0 : 3.0, 0.8, under);
  out.set(Math.sin(cam.th) * D, y + h, Math.cos(cam.th) * D); W.set(Math.sin(cam.th) * r * 0.35, y + (portrait ? 1.0 : 1.75) - (fall ? 2.5 : 0), Math.cos(cam.th) * r * 0.35);
}
// On a phone held upright she sits in the space the title leaves free: how much of the screen that is, from the top
let head = 0.3, headFor = ''; const headroom = () => { const k = innerWidth + 'x' + innerHeight + $('installBtn').hidden + $('title').classList.contains('show'); if (k !== headFor) { headFor = k; const y = document.querySelector('h1').getBoundingClientRect().top; if (y > 0) head = clamp(y / innerHeight, 0.16, 0.6); } return head; };
const eye = { th: 0, y: 0, r: 7 }, Qi = new T.Quaternion(), QF = new T.Quaternion(), Q1 = new T.Quaternion(), P1 = new T.Vector3();
const fp = () => { const s = sim.cat.state; return (mode === 'play' || mode === 'swoop' || mode === 'pause' || mode === 'over') && (s === 'play' || s === 'tumble' || s === 'over'); };
const cut0 = new T.Vector3(), cutQ = new T.Quaternion(), M1 = new T.Vector3(); let cutT = 9, behind = false;
function shoot(dt, t) {
  const near = fp() ? 0.12 : 0.3; if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); }
  if (!fp() && behind) { behind = false; if (sim.cat.state === 'star') { cut0.copy(camera.position); cutQ.copy(camera.quaternion); cutT = 0; } }
  if (fp()) {
    behind = true;
    const c = sim.cat; pov.view(dt, t, sim, eye.th, eye.y, eye.r, camera, sagNow, portrait); if (world.quaternion.w!==1) { camera.position.applyQuaternion(world.quaternion); camera.quaternion.premultiply(world.quaternion); }
    let f = (portrait ? 68 : camera.aspect < 1.25 ? 62 : 57) + (pov.aiming ? -3 : 5) + (c.zoom > 0 ? 7 : 0) + (c.gliding ? 4 : 0); if (mode === 'swoop') { const k = ease(clamp(modeT / 1.5, 0, 1)); P1.copy(camera.position); Q1.copy(camera.quaternion); camera.position.lerpVectors(swoop0, P1, k); camera.quaternion.slerpQuaternions(swoopQ, Q1, ease(k)); f = lerp(camera.userData.fov + 17, f, k); } else f = lerp(camera.fov, f, 1 - Math.exp(-dt * 8)); if (Math.abs(f - camera.fov) > 0.05) lens(f);
    if (!reduced && shake > 0) { shake = Math.max(0, shake - dt * 0.9); camera.rotateZ((Math.random() - 0.5) * shake * 0.12); camera.rotateX((Math.random() - 0.5) * shake * 0.1); }
    cam.th = c.th; cam.y = c.y; const a = Math.atan2(camera.position.x, camera.position.z) - 0.62; key.position.set(Math.sin(a) * 20, camera.position.y + 17, Math.cos(a) * 20); key.target.position.set(0, camera.position.y - 1, 0); return;
  }
  const c = sim.cat, wide = portrait ? 1.32 : 1;
  if (mode === 'nap') { nap.view(V, W, portrait); if (Math.abs(camera.fov - 40) > 0.05) lens(40); camera.position.copy(V); camera.lookAt(W); key.position.set(V.x * 0.6, V.y + 9, V.z * 0.6); key.target.position.copy(W); return; }
  if (mode==='studio') {
    const a=c.th+photoAngle, d=(portrait?4.25:3.45)*size;
    W.copy(emmy.root.position); W.y+=1.02*size;
    V.set(W.x+Math.sin(a)*d,W.y+.36,W.z+Math.cos(a)*d);
    V.applyQuaternion(world.quaternion);W.applyQuaternion(world.quaternion);
  }
  else if (mode === 'title') { const a = 0.32 + Math.sin(t * 0.13) * 0.1, p = sim.main[1], r = sim.R(p.y) + PHY.off, b = p.th + (portrait ? 0.02 : -0.26) + a * 0.12; V.set(Math.sin(b) * (r + (portrait ? 7.6 : 6.2)), p.y + 1.35, Math.cos(b) * (r + (portrait ? 7.6 : 6.2))); let y = p.y + 0.75; if (portrait) { const up = Math.atan2(p.y + 0.9 - V.y, 7.6) - Math.atan((1 - 1.16 * headroom()) * Math.tan(camera.userData.fov * Math.PI / 360)); y = V.y + Math.tan(up) * (r + 5.6); } W.set(Math.sin(b) * 2, y, Math.cos(b) * 2); }
  else if (mode === 'map'||mode==='album') { const a = t * 0.07; V.set(Math.sin(a) * 22, sim.H * 0.5, Math.cos(a) * 22); W.set(0, sim.H * 0.45, 0); }
  else if (mode === 'card') { // the postcard: tree in the middle, landmark over its shoulder
    const k = ease(Math.min(1, modeT / 7)), a = (def.view || 0) + lerp(1.0, portrait ? 0.3 : 0.5, k) + Math.sin(modeT * 0.15) * 0.05, r = def.inside ? 23 : 25.5, y = lerp(sim.H * 0.5, 8.5, k), side = portrait ? 1.5 : 1; V.set(Math.sin(a) * r, y, Math.cos(a) * r); W.set(Math.cos(a) * side, y + (portrait ? -1.5 : 4.2), -Math.sin(a) * side);
  }
  else if (c.state === 'star' || c.state === 'win' || mode === 'win' || mode === 'report' || mode === 'end') { const H = sim.H, down = sim.star.s === 1 && c.state === 'star', a = cam.th + (cam.spin = (cam.spin || 0) + dt * (mode === 'pause' ? 0 : mode === 'end' ? 0.035 : 0.22)), D = (mode === 'end' ? 7.4 : 8.2) * wide; if (c.state === 'star' && c.t < 0.1) cam.spin = 0; V.set(Math.sin(a) * D, H + 4.4, Math.cos(a) * D); W.set(0, H + 2.5, 0); if (down) { const k = clamp((sim.star.y < H ? (H - sim.star.y) / 9 : 0), 0, 1); W.lerp(new T.Vector3(sim.star.x, sim.star.y, sim.star.z), ease(k) * 0.85); } if (mode === 'report' || mode === 'end') W.y -= portrait ? 1.6 : 0; if (mode === 'end' && !portrait) { const o = 1.9 * clamp(camera.aspect / 1.4, 1, 1.55); W.x -= Math.cos(a) * o; W.z += Math.sin(a) * o; } }
  else chase(dt, c, V);
  if(elapsed>0 && ['play','pause','win','report'].includes(mode) && c.won){
    const k=ease(clamp(elapsed/1.3,0,1));
    if(level===0){
      V.lerp(AX.set(23,10,1),k);W.lerp(AX.set(0,5,13),k);
      const close=ease(clamp((elapsed-1.7)/1.3,0,1));
      V.lerp(AX.set(15,2.8,10),close); W.lerp(AX.set(9,1.28,14),close);
    } else {
      const a=cam.th+elapsed*.32, d=(def.inside?22:34)*wide;
      V.lerp(AX.set(Math.sin(a)*d,16,Math.cos(a)*d),k);
      W.lerp(AX.set(0,11,0),k);
    }
  }
  const fov = camera.userData.fov + (mode === 'card' ? 17 : mode === 'map' ? 12 : mode === 'swoop' ? 17 * (1 - ease(clamp(modeT / 1.5, 0, 1))) : 0); if (Math.abs(fov - camera.fov) > 0.05) lens(fov);
  if (mode === 'swoop') { const k = ease(clamp(modeT / 1.5, 0, 1)), a0 = Math.atan2(swoop0.x, swoop0.z), r0 = Math.hypot(swoop0.x, swoop0.z), a1 = Math.atan2(V.x, V.z), r1 = Math.hypot(V.x, V.z), a = a0 + wrap(a1 - a0) * k, r = lerp(r0, r1, k); V.set(Math.sin(a) * r, lerp(swoop0.y, V.y, k), Math.cos(a) * r); }
  if (!elapsed && (mode === 'play' || mode === 'pause' || mode === 'win')) { V.applyQuaternion(world.quaternion); W.applyQuaternion(world.quaternion); }
  if (!reduced && shake > 0) { shake = Math.max(0, shake - dt * 0.9); V.x += (Math.random() - 0.5) * shake * 0.7; V.y += (Math.random() - 0.5) * shake * 0.7; }
  camera.position.copy(V); camera.lookAt(W); if (cutT < 0.55) { cutT += dt; const k = ease(clamp(cutT / 0.55, 0, 1)); Q1.copy(camera.quaternion); camera.position.lerpVectors(cut0, V, k); camera.quaternion.slerpQuaternions(cutQ, Q1, k); } const a = Math.atan2(V.x, V.z) - 0.62; key.position.set(Math.sin(a) * 20, V.y + 17, Math.cos(a) * 20); key.target.position.set(0, V.y - 1, 0);
}

// ---------- the loop
const STEP = 1 / 120, pose = {}, lane = (x, y) => sim.lane(x * size, y * size) / size; let lastT = 0, frames = 0, spent = 0, calm = 0;
let size = 1; // on the tree and round the room she is drawn a fifth smaller, so the tree is that much bigger
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - lastT) / 1000; lastT = now; if (!(raw > 0)) return; const dt = Math.min(raw, 0.05); tuneUp(raw); if (!sim) return;
  read(dt); if (mode === 'closet') { T0 += dt; clock.value = T0; closet.draw(dt, T0); return; }
  if (slowT > 0) { slowT -= dt; if (slowT <= 0) slow = 1; } const live = mode === 'play' || mode === 'win', g = mode === 'pause'||mode==='studio' ? 0 : dt; T0 += g; clock.value = T0; modeT += dt; const c = sim.cat;
  if (mode === 'swoop' && modeT > 1.5) go('play'); develop(dt);
  if (mode === 'play' && c.state === 'play' && !sim.roaming) { const idle = c.pad && Math.abs(c.vx) < 0.4 && pov.look.quiet > 1; nag = idle ? nag + dt : 0; if (nag > 4.5) { nag = -2.5; mew(2); if (Math.random() < 0.5) say(pick(NAGS)); } else if ((chat -= dt) < 0) mew(1); } // she is not timid
  if (mode === 'pause') for (const [s, n] of [[2, 1], [7, 2], [14, 3]]) if (modeT >= s && modeT - dt < s) mew(n);
  if (live) { acc += dt * slow; let n = 0; while (acc >= STEP && n++ < 14) { acc -= STEP; prev.th = c.th; prev.y = c.y; prev.r = c.r; if (EMMY.auto) EMMY.auto(sim, inp); sim.step(STEP, inp); inp.jumpP = inp.swatP = inp.downP = false; if (sim.ev.length) { for (const e of sim.ev.splice(0)) EV[e.t]?.(e, c); } } if (n > 13) acc = 0; }
  if (mode !== 'play') inp.jumpP = inp.swatP = inp.downP = false;
  const k = live ? acc / STEP : 1, far = Math.abs(c.y - prev.y) > 2 || Math.abs(c.th - prev.th) > 1, th = far ? c.th : lerp(prev.th, c.th, k), y = far ? c.y : lerp(prev.y, c.y, k), r = far ? c.r : lerp(prev.r, c.r, k);
  if(elapsed>0 && live) elapsed+=dt;
  if(live) {
    const sway=(reduced?0:sim.tilt), wobble=reduced?0:sim.wobble*.035*Math.sin(T0*11);
    const lean=sim.percent*.00045;
    const tip=level===0&&elapsed?1.34*ease(clamp(elapsed/1.65,0,1)):0;
    // The floor never tilts, so the tree stands straight until Emmy has climbed clear of it.
    const up=ease(clamp(y/4,0,1));
    if(sim.roaming) world.quaternion.identity();
    else world.rotation.set(tip+(sway*Math.cos(sim.tiltPhi)+lean+wobble)*up,0,(wobble*.6-sway*Math.sin(sim.tiltPhi))*up);
  }
  if (coach) { fellT -= g; gymRoom.update(T0, g, mode === 'play', camera); }
  if (nap) { nap.update(dt, emmy); if ((stirT -= dt) < 0) $('nap').classList.add('quiet'); }
  if (!live && g) { sim.vac?.step(sim, g); sim.ev.length = 0; } // the floors do not clean themselves
  toybox.update(T0, Math.min(g, 0.05), mode === 'studio');
  if (mode === 'play' && sim.roaming) { const z = sim.sleeper, v = sim.vac; if (z?.near && z.st === 'deep' && (snoreT -= g) <= 0) { snoreT = 1.7; audio.fx('snooze', { out: (hum ^= 1) }); } if (v?.riding(sim) && (snoreT -= g) <= 0) { snoreT = 0.24; audio.fx('motor', v.speed / 11.5); } }
  spectacle.update(T0,g,elapsed,mode==='play' && c.state==='play', mode==='studio',camera);
  sim.idle=!['play','swoop','pause'].includes(mode);
  if (blackout > 0) { blackout -= dt; tree.dim(Math.random() < 0.5 ? 0.15 : clamp(1.2 - blackout, 0, 1)); if (blackout <= 0) tree.dim(1); }
  const first = fp(); sagNow = tree.update(sim, T0, g * slow, camera); panic = Math.max(0, panic - dt * 0.12); pals.update(T0, Math.min(g, 0.05), !kind || kind === 'nap', tree.sagOf); place.update(T0, g, { roaming:sim.roaming, panic:Math.min(1,panic+sim.percent*.008) }); fx.update(g * slow);
  // Emmy herself
  const top = c.state === 'win' || (c.state === 'star' && c.t > 0.56), idle = mode === 'title' || mode === 'card' || mode === 'map'; Object.assign(pose, { mode: c.state === 'tumble' ? 'tumble' : top || idle ? 'sit' : 'play', vx: c.vx, vy: c.state === 'star' ? 6 : c.vy, face: c.face, on: !!c.pad, glide: c.gliding, flip: c.flip, swat: c.swatT, stun: c.stun, zoom: c.zoom, th, look: 0, turn: 0.35, wink: false, hang: c.hang && c.state === 'play' ? c.hang.k || 0 : -1, ooze: !!c.skip && c.vy < 0 && !c.pad && !c.hang, wood: !!c.pad && !c.pad.ring && c.pad.kind !== 'ground', lane, aim: first ? pov.look : null, cough: first ? pov.kick : 0, lick: first && pov.licking, busy: pov.look.quiet < 1.2 });
  pose.heading=sim.roaming && mode!=='studio'?sim.arena.yaw:null;
  pose.skid=sim.roaming && sim.arena.skid && mode!=='studio';
  if(sim.roaming){pose.th=0;pose.wood=false;pose.lane=null;}
  if (c.state === 'play' && (c.box || sim.vac?.riding(sim))) { pose.mode = 'sit'; pose.lane = null; pose.turn = c.box ? c.face * 0.75 : 0; }
  pose.studio=mode==='studio';pose.charge=c.charge;pose.glance=c.glance;pose.balance=sim.wind+sim.tilt*20;
  if(mode==='studio'){
    Object.assign(pose,{mode:photoPose===2?'play':'sit',turn:photoAngle,aim:null,swat:photoPose===1?.12:0,glide:photoPose===2,on:photoPose!==2,wink:photoPose===3,hang:-1,flip:0,charge:0,glance:0,vx:0,vy:0});
  }
  let ey = y + (def.id==='home'&&(c.pad?.kind==='ground'||(c.pad===sim.arena.floor&&r<15.5))?.072:0) + (mode==='studio'&&photoPose===2?.38:0) - (c.pad ? sagNow : 0) + (c.box ? 0.04 : 0), er = r, eth = th;
  if (mode === 'title') { const p = sim.main[1]; ey = p.y; er = sim.R(p.y) + PHY.off; eth = p.th; pose.th = eth; const k = photo ? 0 : ease(settle); pose.turn = lerp(Math.atan2(camera.position.x, camera.position.z) - eth, portrait ? -.22 : -.86, k); looks = Math.max(0, looks - dt); pose.look = (mouse*.34+(portrait?.2:.52))*k; pose.calm = 1 - k; pose.zoom = looks; } if (top) { pose.th = camera.position.x || camera.position.z ? Math.atan2(camera.position.x, camera.position.z) : 0; pose.turn = 0.2; }
  if (box && Math.random() < dt * 1.4) fx.burst((Math.random() - 0.5) * 9, sim.H + 5 + Math.random() * 3, (Math.random() - 0.5) * 9, 26, { s: 5, up: 1, size: 0.26, t: 1.5, g: 4, cols: GLIT });
  if (nap) { Object.assign(pose, { mode: 'nap', nap: nap.pose, breath: nap.breath, heading: nap.spot.yaw, vx: 0, on: true, lick: false }); eth = Math.atan2(nap.spot.x, nap.spot.z); er = Math.hypot(nap.spot.x, nap.spot.z); ey = nap.spot.y; }
  size = kind || ['title', 'card', 'map', 'album'].includes(mode) ? 1 : 0.82; emmy.root.scale.setScalar(size); if (c.hang && c.state === 'play') { const k = c.hang.k || 0; const low = 1 - k * k * (3 - 2 * k); ey += sim.phy.arms * (1 - size) * low; er += 0.3 * low; } // she hangs on the outside of the branch
  rimLight.value.set('#ffe6bd').multiplyScalar(size < 1 ? 0.62 : 0);
  emmy.root.position.set(Math.sin(eth) * er, ey, Math.cos(eth) * er);
  const boxed=level===0 && elapsed>1.45 && ['play','win','report'].includes(mode);
  if(boxed){
    const inv=Qi.copy(world.quaternion).invert();
    emmy.root.position.copy(spectacle.box.position).applyQuaternion(inv);
    pose.th=2.13;pose.turn=0;
  } else emmy.root.quaternion.identity(); emmy.root.visible = !(photo && !photo.wiping && mode === 'title') && !(c.inv > 0 && c.state === 'play' && live && Math.sin(T0 * 34) > 0.55 && c.stun <= 0); emmy.update(Math.max(1e-4, (mode==='studio'?dt:g) * (slow < 1 ? 0.5 : 1)), T0, pose);
  if(boxed)emmy.root.quaternion.premultiply(Qi.copy(world.quaternion).invert());
  Object.assign(eye, { th, y, r }); if (c.zoom > 0 && live) { fx.burst(...at(c.th + (Math.random() - 0.5) * 0.6, c.y + 0.4 + Math.random() * 2, c.r + 0.6), 1, { s: 0.8, up: 0.8, size: 0.24, t: 0.6, g: 1, cols: ['#6fe08a', '#ffd24a', '#7ac0ff', '#ff8fb0'] }); if (c.zoom < 0.05) audio.tempo(1); } else if (c.zoom <= 0 && c.zoom > -0.05) audio.tempo(1);
  edge.value += ((c.pad || sim.roaming ? 0.32 : 0.05) - edge.value) * (1 - Math.exp(-dt * 12));
  tree.part(emmy.root.position.x, emmy.root.position.y, emmy.root.position.z, mode === 'title' || mode === 'card' || mode === 'map' ? 0 : 0.55 + c.in * 0.3);
  shoot(dt, T0); see.value.w = -1; if (first || mode==='studio') { camera.updateMatrixWorld(); if (first && mode==='play' && !coach && pov.shoot(dt * slow, sim, camera, Qi.copy(world.quaternion).invert(), emmy.mouth(M1))) { M1.applyQuaternion(Qi); fx.burst(M1.x, M1.y, M1.z, 6, { s: 2.2, up: 1.4, size: 0.1, t: 0.4, g: 6, cols: ['#7d7263', '#d9cdb9', '#ffffff'] }); } V.copy(emmy.root.position); V.y += 0.62 * size; V.applyQuaternion(world.quaternion).applyMatrix4(camera.matrixWorldInverse); see.value.set(V.x,V.y,V.z,mode==='studio'?0:see.inside); if (sim.roaming) { const h = camera.position.y - emmy.root.position.y; V.set(0, 1, 0).applyQuaternion(QF.copy(camera.quaternion).invert()); feetAt.value.set(V.x, V.y, V.z, h > 0.4 ? h : 99); } } pov.fur(sim, T0); sights(first); const u = snow.material.uniforms; u.uC.value.copy(camera.position); if (snow.visible) { windX += sim.wind * g * 3.2; u.uW.value = windX; u.uX.value.set(Math.cos(cam.th), -Math.sin(cam.th)); }
  if (live || mode === 'swoop') { hud(); if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('on'); sayQ -= dt; if (mode === 'play' && !sim.roaming && c.state==='play' && (calm += dt) > 13) { calm = 0; heckle(); } }
  if (mode === 'win' && modeT > 3.4) { go('report'); finish(true); } if (mode === 'over' && modeT > 1.1) { go('report'); finish(false); }
  renderer.render(scene, camera);
  if(grabFrame){grabFrame=false;postcard(canvas,sim,pine,mode==='report'?reportData:null);}
  if (photo && mode === 'title') photo.draw(renderer, innerWidth, innerHeight, portrait, camera, emmy.marks(), T0, mouse);
}
let windX = 0, warm = 0, was = null, locked = false;
// Sharpness follows the frame rate. If drawing fewer pixels does not help, the screen itself is slow (Low Power Mode), so put them back.
function tuneUp(raw) {
  if (raw > 0.25 || locked) return; spent += raw; if (++frames < 50) return; const ms = spent / frames * 1000; frames = 0; spent = 0; EMMY.ms = ms; if (warm++ < 1) return; warm = 0;
  if (was) { if (ms > was.ms * 0.9) { ratio = was.ratio; locked = true; resize(); was = null; return; } was = null; }
  if (ms > 21 && ratio > 0.8) { was = { ms, ratio }; ratio = Math.max(0.8, ratio * 0.8); resize(); } else if (ms < 12 && ratio < cap) { ratio = Math.min(cap, ratio * 1.12); resize(); }
}

// small handle for testing, or for the very curious
const EMMY = window.EMMY = { get photo() { return photo; }, morph, get emmy() { return emmy; }, get sim() { return sim; }, get mode() { return mode; }, get ratio() { return ratio; }, get info() { return renderer.info; }, get camera() { return camera; }, pov, inp, brief, begin, practice, snooze, get nap() { return nap; }, get coach() { return coach; }, get closet() { return closet; }, dressUp, load, auto: null, LEVELS, frame(n = 1, ms = 16.7) { for (let i = 0; i < n; i++) { lastT = performance.now() - ms; const q = requestAnimationFrame; window.requestAnimationFrame = () => 0; frame(performance.now()); window.requestAnimationFrame = q; } } };

(async () => {
  try { await Promise.race([Promise.all([document.fonts.load('700 64px "Mountains of Christmas"'), document.fonts.load('600 20px Fredoka')]), new Promise(r => setTimeout(r, 1800))]); } catch { /* the fallback font is also festive */ }
  try { photo = await Promise.race([makePhoto(), new Promise(r => setTimeout(() => r(null), 6000))]); } catch { /* no photo? straight to the drawing */ }
  $('keys').hidden = coarse; if (coarse) $('keysT').hidden = false; load(0); show('title'); const b = $('playBtn'), more = save.open > 1; b.disabled = $('dressBtn').disabled = $('gymBtn').disabled = $('napBtn').disabled = false; install.ready(); $('loadText').textContent = more ? 'Attack the trees!' : 'Unleash Emmy'; b.focus({ preventScroll: true }); audio.play('silent'); lastT = performance.now(); requestAnimationFrame(frame);
})();
