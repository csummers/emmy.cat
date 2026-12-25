import { LEVELS } from './levels.js';
import { ICONS } from './icons.js';
import { stories } from './mischief.js';

const $ = id => document.getElementById(id);
const outfits = ['Velvet bow','Earmuffs','Secret agent','Beanie','Royal guard','Alpine hat','Beret','Samba','Surf gear','Santa'];
export const completed = save => LEVELS.filter(l=>save.best[l.id]);
export const nineLives = save => LEVELS.every(l=>save.best[l.id]?.clean);
export function album(save,keep) {
  const wins=completed(save);
  const items=LEVELS.filter(l=>save.items[l.id]);
  $('tally').textContent=items.length+' of 10 souvenirs • '+wins.length+' of 10 outfits';
  $('keepsakes').innerHTML=LEVELS.map(l=>`<div class="${save.items[l.id]?'found':''}"><svg viewBox="0 0 48 48">${ICONS[l.id]}</svg>${save.items[l.id]?l.item:'?'}</div>`).join('');
  $('nine').textContent=nineLives(save)?'★ Nine Lives earned! Ten spotless getaways.':
    'Nine Lives • Finish every tree without losing a try ('+wins.filter(l=>save.best[l.id].clean).length+'/10)';
  const sel=$('outfit');
  sel.replaceChildren(new Option('Local fashion',''));
  LEVELS.forEach((l,i)=>{if(save.best[l.id]) sel.add(new Option(outfits[i],l.gear));});
  sel.value=save.gear||'';
  sel.onchange=()=>{save.gear=sel.value;keep();};
  $('maximum').disabled=wins.length<10;
  $('maximum').checked=!!save.maximum && wins.length===10;
  $('maximum').onchange=()=>{save.maximum=$('maximum').checked;keep();};
  $('maxTip').textContent=wins.length<10?'Collect ten stars for unlimited hairballs and bigger explosions.':'Unlimited hairballs and bigger explosions. Regular records are kept separately.';
}
export function result(s,save,score,won) {
  const id=s.def.id, old=save.best[id]||{};
  const bonus=[];
  if(s.souvenir && (s.newItem || !save.items[id])){save.items[id]=true;bonus.push('Collected '+s.def.item);}
  if(won) {
    const had=nineLives(save);
    if(s.maximum) {save.arcade[id]=Math.max(score,save.arcade[id]||0);bonus.push('Maximum Mayhem best '+save.arcade[id].toLocaleString());}
    else {
      if(!save.best[id]) bonus.push('Unlocked '+outfits[LEVELS.indexOf(s.def)]);
      save.best[id]={score:Math.max(score,old.score||0),pct:Math.max(s.percent,old.pct||0),pickle:s.pickle||!!old.pickle,clean:!s.falls||!!old.clean};
      if(!had&&nineLives(save)) bonus.push('★ Nine Lives');
      if(!old.score&&completed(save).length===10) bonus.push('Maximum Mayhem unlocked');
    }
  }
  return bonus.join(' • ');
}

// Capture only the game canvas. No browser UI, controls or network requests.
export function postcard(source,s,pine,report) {
  const c=document.createElement('canvas'), w=c.width=1440, h=c.height=report?1080:Math.round(1360*source.height/source.width)+182;
  const g=c.getContext('2d'), ink=pine?'#124535':'#a8152b';
  const rect=(color,x,y,a,b)=>{g.fillStyle=color;g.fillRect(x,y,a,b);};
  const print=(t,y,size,col=ink,font='Fredoka, sans-serif')=>{
    g.fillStyle=col;g.font='600 '+size+'px '+font;g.textAlign='center';g.fillText(t,w/2,y,w-116);
  };
  rect(ink,0,0,w,h);
  rect('#fff6ea',14,14,w-28,h-28);
  if(report) {
    const [title,score]=report;
    if(source) {
      const scale=Math.max(1360/source.width,450/source.height);
      const sw=1360/scale,sh=450/scale;
      g.drawImage(source,(source.width-sw)/2,(source.height-sh)/2,sw,sh,40,40,1360,450);
    }
    print('EMMY LOVES CHRISTMAS!   /   '+s.def.name.toUpperCase(),550,32);
    print(title,650,94,ink,'"Mountains of Christmas", Georgia');
    print(s.def.charge,710,39,'#332322');
    print('$'+Math.round(s.damage).toLocaleString()+' in damage   •   '+s.knocked+' ornaments   •   '+s.bestCombo+' in a row',795,43,'#164834');
    print(score.toLocaleString()+' points   •   '+(s.pickle?'Pickle found':'Pickle at large'),858,41);
    print(s.cat.won?stories[s.def.id][1]:'The suspect was carried away like a baguette.',945,35,'#332322');
    print('Filed by '+s.def.org,1010,28,'#164834');
  } else {
    g.drawImage(source,40,40,w-80,h-182);
    print('Merry Christmas from '+s.def.name+'!',h-54,74,ink,'"Mountains of Christmas", Georgia');
  }
  c.toBlob(blob=>{
    if(!blob) return;
    const link=document.createElement('a');
    link.download='Emmy-'+s.def.id+(report?'-report':'-postcard')+'.png';
    link.href=URL.createObjectURL(blob);link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  });
}
