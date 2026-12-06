'use strict';
const TRACKS=[{finish:1120,ledges:[[290,370,52],[725,823,61]],tunnels:[],speed:188},{finish:1720,ledges:[[240,326,52],[715,812,60],[1390,1485,70]],tunnels:[[410,675],[990,1310]],speed:188},{finish:2440, ledges:[[225,315,54],[715,801,78],[1025,1120,56],[1600,1700,74],[2100,2210,64]], tunnels:[[425,690],[1260,1570],[1815,2070]], speed:188,birds:[[1330,1475],[1880,2020]],hides:[1315,1430,1860,1950]}];
let TRACK=TRACKS[0];
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const between=(v,a,b)=>v>=a&&v<=b;
function racer(name,cpu=false,fur=name){return {name,fur,cpu,caught:false,hidden:false,x:0,y:0,tunnel:-1,climb:-1,ledge:-1,drop:-1,slow:0,safe:false,finished:null,moving:false,elapsed:0};}
const birdPhase=(sec,k)=>(sec+k*2.7)%7.5;
function birdAhead(p){return (TRACK.birds||[]).some(([a,b],k)=>between(p.x,a-28,b)&&birdPhase(p.elapsed,k)>=5.15);}
function advance(p,dt,i){
 if(p.caught||p.finished!==null)return;
 p.elapsed+=dt;p.slow=Math.max(0,p.slow-dt);p.moving=false;
 if(p.hidden){
  if(i.right&&!i.down){p.hidden=false;}else return;
 }else if(p.tunnel<0&&p.y===0&&i.down&&(TRACK.hides||[]).some(a=>Math.abs(p.x-a)<18)){p.hidden=true;return;}
 if(p.tunnel>=0){
  const [a,b]=TRACK.tunnels[p.tunnel];p.x=Math.min(b,p.x+dt*420);p.y=-11-37*Math.sin(Math.PI*(p.x-a)/(b-a));p.moving=true;
  if(p.x>=b){p.y=0;p.tunnel=-1}return;
 }
 if((TRACK.birds||[]).some(([a,b],k)=>between(p.x,a,b)&&birdPhase(p.elapsed,k)>=6.7&&birdPhase(p.elapsed-dt,k)<6.7)){p.caught=true;return;}
 if(p.climb>=0){
  const [a,,h]=TRACK.ledges[p.climb];if(i.up){p.moving=true;p.y=Math.min(h,p.y+dt*123);}
  if(p.y===h){p.ledge=p.climb;p.climb=-1;p.x=a;}return;
 }
 if(p.drop>=0){
  p.y=Math.max(0,p.y-dt*(p.safe?143:270));p.moving=p.y>0;
  if(!p.y){p.drop=-1;if(!p.safe)p.slow=.72;}return;
 }
 if(i.down&&p.y===0){
  const t=TRACK.tunnels.findIndex(([a])=>between(p.x,a-13,a+45));
  if(t>=0){p.tunnel=t;p.x=Math.max(p.x,TRACK.tunnels[t][0]);return;}
 }
 const dir=Number(!!i.right)-Number(!!i.left), speed=TRACK.speed*(p.slow?.37:1)*(i.pace||1);
 if(p.ledge>=0){
  const [a,b]=TRACK.ledges[p.ledge];
  if(i.down&&p.x>=b-8){p.x=b;p.safe=true;p.drop=p.ledge;p.ledge=-1;return;}
  if(dir){p.x=Math.max(a,p.x+dir*dt*speed);p.moving=true;if(p.x>=b){p.x=b;p.safe=false;p.drop=p.ledge;p.ledge=-1;}}return;
 }
 const next=clamp(p.x+dir*dt*speed,0,TRACK.finish);
 const wall=TRACK.ledges.findIndex(([a])=>p.x<=a-11&&next>=a-11);
 if(wall>=0){p.x=TRACK.ledges[wall][0]-11;if(i.up)p.climb=wall;return;}
 if(i.up&&TRACK.ledges.some(([a])=>Math.abs(p.x-(a-11))<.01)){
  p.climb=TRACK.ledges.findIndex(([a])=>Math.abs(p.x-(a-11))<.01);return;
 }
 if(dir<0){const last=TRACK.ledges.find(([,b])=>p.x>=b&&next<b);if(last)return;}
 p.x=next;p.moving=!!dir;if(p.x>=TRACK.finish)p.finished=p.elapsed;
}
function bot(p){
 const warning=birdAhead(p),atShelter=(TRACK.hides||[]).some(a=>Math.abs(p.x-a)<18);
 const wait=warning&&(atShelter||(TRACK.birds||[]).some(([a])=>between(p.x,a-28,a-1)));
 return {right:p.climb<0&&!wait&&!(p.ledge>=0&&p.x>=TRACK.ledges[p.ledge][1]-8),
 up:p.climb>=0||TRACK.ledges.some(([a])=>p.x>=a-15&&p.x<a),
 down:(wait&&atShelter)||(p.ledge>=0&&p.x>=TRACK.ledges[p.ledge][1]-8)||TRACK.tunnels.some(([a],i)=>i!==1&&between(p.x,a+6,a+18)),pace:.80};
}
if(typeof module!=='undefined')module.exports={TRACKS,racer,advance,bot,setCourse(i){TRACK=TRACKS[i]}};
if(typeof document!=='undefined') {
const $=id=>document.getElementById(id);
const words={
 hiddenSpot:['Im Versteck · → zum Weiterlaufen','In hiding · → to continue'],name:['Spielername','Player name'],name2:['Name von Spieler 2','Player 2 name'],course:['Strecke','Course'],course1:['1 · Wiesenrunde','1 · Meadow loop'],course2:['2 · Tunnelpfad','2 · Burrow trail'],course3:['3 · Wurzelwald','3 · Root woods'],points:['Punkte','points'],unlock:['Nächste Strecke ab','Next course at'],allOpen:['Alle Strecken freigeschaltet.','All courses unlocked.'],different:['Bitte gib zwei unterschiedliche Spielernamen ein.','Please choose two different player names.'],caught:['Vom Greifvogel erwischt','Caught by the bird'],bird:['Greifvogel! Warte oder nutze den Tunnel.','Bird of prey! Wait or use the tunnel.'],
 title:['Hamsterrennen','Hamster Race'],intro:['Bobby und Andy laufen freiwillig um die Wette. Über Kisten geht’s kletternd und auf späteren Strecken auch durch den Bau.','Bobby and Andy love to race. Climb over crates and take shortcuts through the burrow on later courses.'],mode:['Spielmodus','Game mode'],runner:['Dein Hamster','Your hamster'],solo:['Zeitrennen','Time trial'],cpu:['Gegen den Computer','Race the computer'],duo:['Zu zweit am selben Gerät','Two players on one device'],start:['Rennen starten','Start race'],end:['Beenden','Exit'],history:['Verlauf','History'],pause:['Pause','Pause'],resume:['Fortsetzen','Resume'],again:['Nochmal','Race again'],side:['2D · Seite','2D · Side'],top:['2D · Oben','2D · Top'],three:['3D','3D'],left:['Zurück','Back'],right:['Rennen','Run'],up:['Klettern','Climb'],down:['Runter','Down'],settings:['Einstellungen','Settings'],help:['Hilfe','Help'],download:['Offline herunterladen','Download offline'],full:['Vollbild','Fullscreen'],exitFull:['Vollbild beenden','Exit fullscreen'],share:['Teilen','Share'],close:['Schließen','Close'],cancel:['Abbrechen','Cancel'],confirm:['Rennen beenden? Der aktuelle Lauf wird verworfen.','Exit the race? This run will be discarded.'],copy:['Link kopieren','Copy link'],copied:['Link kopiert.','Link copied.'],theme:['Farbschema','Theme'],auto:['Wie dein Gerät','Device default'],light:['Hell','Light'],dark:['Dunkel','Dark'],downloadText:['Diese HTML-Datei enthält das Spiel samt Ansichten und lokalem Mehrspieler. Speichere sie und öffne sie im Browser, auch ohne Internet.','This HTML file includes the game, its views and local multiplayer. Save it and open it in a browser, even without internet.'],downloadNow:['Jetzt herunterladen','Download now'],downFail:['Download gerade nicht verfügbar.','Download unavailable right now.'],fullFail:['Vollbild wird hier nicht unterstützt.','Fullscreen is not supported here.'],helpText:['Halte → zum Rennen. Vor einer Holzkiste steht der Hamster von selbst: Halte ↑, bis er oben ist, dann lauf weiter. Mit ↓ an der Kante klettert er sicher runter. Wer einfach weiterläuft, purzelt und verliert kurz Tempo. Über einem Tunneleingang bringt ↓ dich auf die schnellere Strecke unter der Erde. Im Wurzelwald warnt dich ein Schatten vor dem Greifvogel. Im Tunnel bist du sicher. Bei einer grünen Schutznische bringt ↓ dich ins Versteck, mit → läufst du weiter.','Hold → to run. At a crate the hamster stops: hold ↑ until it is on top, then run on. Use ↓ at the edge to climb down safely. Running off the edge causes a harmless tumble that slows you down. Press ↓ over a tunnel entrance to take the faster underground route. In Root woods, a shadow warns you that a bird is about to dive. The tunnel keeps you safe. At a green shelter, press ↓ to hide and → to carry on.'],keys:['Handy: Benutze die Tasten unter der Strecke. Tastatur: Pfeile für Spieler 1 und WASD für Spieler 2. Die Ansicht kannst du jederzeit wechseln.','Phone: use the buttons below the track. Keyboard: arrows for player 1 and WASD for player 2. Switch views at any time.'],soloKeys:['Pfeiltasten am Computer, sichtbare Steuerung am Handy.','Arrow keys on a computer, onscreen controls on a phone.'],duoKeys:['Spieler 1: Pfeiltasten. Spieler 2: WASD. Auf dem Handy hat jeder seine eigene Steuerung.','Player 1: arrow keys. Player 2: WASD. On a phone, each player has their own controls.'],empty:['Noch kein Rennen abgeschlossen.','No races completed yet.'],finished:['Im Ziel','Finished'],wins:['gewinnt!','wins!'],tie:['Gleichstand!','Tie!'],paused:['Pausiert','Paused'],run:['Auf der Strecke','Racing'],tunnel:['Im Tunnel!','In the tunnel!'],wall:['↑ Zum Hochklettern','↑ Climb up'],edge:['↓ Vorsichtig runter','↓ Climb down safely'],stumble:['Gepurzelt, kurz langsamer','Tumbled, briefly slowed'],ground:['Rennstrecke mit Hamstern, Hindernissen und Tunneln','Racecourse with hamsters, obstacles and tunnels'],view:['Ansicht','View'],downloadOffline:['Diese Datei ist bereits offline spielbar.','This file is already playable offline.']
};
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('rennen4m3:'+k))??f}catch{return f}};
const write=(k,v)=>{try{localStorage.setItem('rennen4m3:'+k,JSON.stringify(v))}catch{}};
let lang=['de','en'].includes(new URLSearchParams(location.search).get('lang'))?new URLSearchParams(location.search).get('lang'):read('lang','de');
let view=read('view','side'), level=0, players=[], inputs=[new Set,new Set], mode='solo', paused=false, elapsed=0, last=0, savedAt=0, listed=false, ui=[];
const keys={ArrowLeft:[0,'left'],ArrowRight:[0,'right'],ArrowUp:[0,'up'],ArrowDown:[0,'down'],KeyA:[1,'left'],KeyD:[1,'right'],KeyW:[1,'up'],KeyS:[1,'down']};
const names={left:'←',right:'→',up:'↑',down:'↓'};
const colors=['#bb591c','#606e97'];
const t=k=>words[k]?.[lang==='en'?1:0]||k;
const el=(tag,txt,cls)=>{let n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n};
const thresholds=[0,2,6], identity=s=>s.trim().normalize('NFKC').toLowerCase();
function scoreFor(name){return (read('scores',[]).find(e=>e[0]===identity(name))||['',0])[1];}
function setupProgress(){
 const one=$('name1').value.trim()||$('hamster').value, points=scoreFor(one);
 const existing=Number($('course').value);$('course').replaceChildren();
 for(let i=0;i<TRACKS.length;i++){const o=el('option',t('course'+(i+1))+(points<thresholds[i]?' 🔒':''));o.value=i;o.disabled=points<thresholds[i];$('course').append(o);}
 const next=thresholds.find(n=>n>points);$('course').value=thresholds[existing]<=points?existing:0;
 $('progress-note').textContent=one+': '+points+' '+t('points')+'. '+(next?t('unlock')+' '+next+' '+t('points')+'.':t('allOpen'));
 $('second-name').hidden=$('mode').value!=='duo';
}
const fmt=v=>v.toFixed(2).replace('.',lang==='de'?',':'.')+' s';
function translate(){
 document.documentElement.lang=lang;$('language').value=lang;document.title=t('title')+' | RennenUndSpringen4M3';
 document.querySelectorAll('[data-t]').forEach(n=>n.textContent=t(n.dataset.t));
 for(const [id,k] of Object.entries({settings:'settings',download:'download',full:'full','exit-full':'exitFull',share:'share',close:'close',help:'help',scene:'ground',views:'view',language:lang==='en'?'Language':'Sprache'})){ $(id).setAttribute('aria-label',t(k));$(id).title=t(k); }
 $('setup-controls').textContent=t($('mode').value==='duo'?'duoKeys':'soloKeys');
 for(const b of document.querySelectorAll('[data-drive]')){b.lastElementChild.textContent=t(b.dataset.drive);b.setAttribute('aria-label',`${players[Number(b.dataset.player)]?.name}: ${t(b.dataset.drive)}`);}
 viewButtons();setupProgress();refresh();
}
function viewButtons(){$('game').dataset.view=view;$('game').dataset.lanes=players.length;document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));}
function clearInputs(){inputs.forEach(s=>s.clear());document.querySelectorAll('[data-held]').forEach(b=>b.removeAttribute('data-held'));}
function running(){return players.length>0&&!paused&&!players.every(p=>p.caught||p.finished!==null)&&!$('dialog').open;}
function save(){if(players.length&&!players.every(p=>p.caught||p.finished!==null))write('current',{v:1,players,mode,elapsed,level});}
function validResume(){let a=read('current',null);return a&&a.v===1&&['solo','duo','cpu'].includes(a.mode)&&Array.isArray(a.players)&&a.players.length===(a.mode==='solo'?1:2)&&a.players.every(p=>typeof p.name==='string'&&p.name.length<=24&&['Bobby','Andy'].includes(p.fur)&&Number.isFinite(p.x)&&between(p.x,0,TRACKS[2].finish)&&Number.isFinite(p.y)&&Number.isFinite(p.elapsed)&&[-1,0,1,2].includes(p.tunnel)&&['climb','ledge','drop'].every(k=>Number.isInteger(p[k])&&p[k]>=-1&&p[k]<TRACK.ledges.length))&&Number.isFinite(a.elapsed)?a:null;}
function start(resume){
 clearInputs();mode=resume?.mode||$('mode').value;const first=$('hamster').value,other=first==='Bobby'?'Andy':'Bobby';
 const one=$('name1').value.trim()||first,two=mode==='duo'?$('name2').value.trim()||other:other;
 if(!resume&&mode==='duo'&&identity(one)===identity(two)){$('name2').setCustomValidity(t('different'));$('name2').reportValidity();return;}
 level=resume?.level??Number($('course').value);if(!TRACKS[level])level=0;TRACK=TRACKS[level];
 players=resume?.players||[racer(one,false,first),...(mode==='solo'?[]:[racer(two,mode==='cpu',other)])];elapsed=resume?.elapsed||0;
 listed=false;paused=false;savedAt=elapsed;$('setup').hidden=true;$('game').hidden=false;$('part-actions').hidden=false;
 buildRunners();translate();save();$('pause').focus({preventScroll:true});render();
}
function buildRunners(){
 ui=[];$('runners').replaceChildren();players.forEach((p,index)=>{
  const box=el('div',null,'runner-card');box.style.setProperty('--player',colors[index]);
  const header=el('p');header.append(el('strong',p.name+(p.cpu?' · CPU':'')));
  const stat=el('small');box.append(header,stat);
  if(!p.cpu){const controls=el('div',null,'runner-control');
   for(const action of ['left','up','down','right']){
    const b=el('button',names[action]);b.type='button';b.dataset.drive=action;b.dataset.player=index;b.append(el('span'));
    b.addEventListener('pointerdown',e=>{if(!running())return;e.preventDefault();b.setPointerCapture(e.pointerId);inputs[index].add(action+':'+e.pointerId);b.dataset.held='';});
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>{inputs[index].delete(action+':'+e.pointerId);delete b.dataset.held;});
    for(const ev of ['keydown','keyup'])b.addEventListener(ev,e=>{if(!['Space','Enter'].includes(e.code))return;e.preventDefault();if(ev==='keydown'&&running())inputs[index].add(action+':button');else inputs[index].delete(action+':button');b.toggleAttribute('data-held',ev==='keydown'&&running());});
    b.addEventListener('blur',()=>{inputs[index].delete(action+':button');if(![...inputs[index]].some(s=>s.startsWith(action+':')))delete b.dataset.held;});
    controls.append(b);
   }box.append(controls);
  }$('runners').append(box);ui.push(stat);
 });
}
function refresh(){
 if(!players.length)return;
 $('clock').textContent=fmt(elapsed);
 $('progress').value=Math.max(...players.map(p=>p.x))/TRACK.finish;
 players.forEach((p,i)=>{
  const k=p.caught?'caught':p.hidden?'hiddenSpot':p.finished!==null?'finished':p.tunnel>=0?'tunnel':p.slow?'stumble':birdAhead(p)?'bird':p.climb>=0||TRACK.ledges.some(([a])=>Math.abs(p.x-(a-11))<.01)?'wall':p.ledge>=0&&p.x>=TRACK.ledges[p.ledge][1]-14?'edge':'run';
  const s=t(k)+' · '+(p.finished!==null?fmt(p.finished):Math.floor(p.x/TRACK.finish*100)+' %');
  if(ui[i].textContent!==s)ui[i].textContent=s;
 });
 const done=players.every(p=>p.caught||p.finished!==null), winner=players.filter(p=>p.finished!==null).sort((a,b)=>a.finished-b.finished)[0];
 $('overlay').hidden=!done&&!paused;$('continue').hidden=done;$('again').hidden=!done;
 $('pause').disabled=done;$('pause').textContent=t(paused?'resume':'pause');
 $('overlay-text').textContent=done?(!winner?t('caught'):players.length===1?t('finished')+' · '+fmt(winner.finished):players.every(p=>p.finished!==null)&&Math.abs(players[0].finished-players[1].finished)<.001?t('tie'):winner.name+' '+t('wins')):t('paused');
 if(done&&!listed){
  listed=true;write('current',null);
  const scores=new Map(read('scores',[]));
  for(const p of players.filter(p=>!p.cpu&&!p.caught)){const k=identity(p.name),gain=2+(players.length>1&&p.finished===winner?.finished?1:0);scores.set(k,(scores.get(k)||0)+gain);}
  write('scores',[...scores]);setupProgress();
  const h=read('history',[]);write('history',[{mode,level,players:players.map(({name,finished,caught})=>({name,finished,caught}))},...h].slice(0,20));clearInputs();
 }
}
function togglePause(){if(!players.length||players.every(p=>p.caught||p.finished!==null))return;paused=!paused;clearInputs();save();refresh();}
function frame(now){
 const dt=last?Math.min(.035,(now-last)/1000):0;last=now;
 if(running()){
  elapsed+=dt;players.forEach((p,i)=>{const a=p.cpu?bot(p):Object.fromEntries([...inputs[i]].map(k=>[k.split(':')[0],true]));advance(p,dt,a)});
  if(elapsed-savedAt>.9){save();savedAt=elapsed;}refresh();
 }
 if(players.length)render();requestAnimationFrame(frame);
}
document.addEventListener('keydown',e=>{const k=keys[e.code];if(!k||!running()||e.altKey||e.ctrlKey||e.metaKey||!players[k[0]]||players[k[0]].cpu)return;e.preventDefault();inputs[k[0]].add(k[1]+':key')});
document.addEventListener('keyup',e=>{const k=keys[e.code];if(k)inputs[k[0]].delete(k[1]+':key')});
function away(){clearInputs();if(running()){paused=true;refresh();}save();}
addEventListener('blur',away);addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden)away()});
$('mode').onchange=()=>{write('mode',$('mode').value);translate()};$('hamster').onchange=()=>write('hamster',$('hamster').value);
for(const id of ['name1','name2'])$(id).oninput=()=>{write(id,$(id).value);$('name2').setCustomValidity('');setupProgress();};
$('setup-form').onsubmit=e=>{e.preventDefault();start()};$('resume').onclick=()=>{let x=validResume();if(x)start(x);else $('resume').hidden=true};
$('pause').onclick=togglePause;$('continue').onclick=togglePause;$('again').onclick=()=>{const course=level;start({mode,level:course,players:players.map(p=>racer(p.name,p.cpu,p.fur)),elapsed:0});};
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;write('view',view);viewButtons();});
$('language').onchange=()=>{const open=$('dialog').open, title=dialogKey;lang=$('language').value;write('lang',lang);translate();if(open)renderDialog(title)};
let dialogKey='', trigger;
function openDialog(k,e){trigger=e?.currentTarget||document.activeElement;clearInputs();save();renderDialog(k);$('dialog').showModal();$('close').focus();}
$('dialog').addEventListener('close',()=>trigger?.isConnected&&!trigger.closest('[hidden]')&&trigger.focus());
function renderDialog(k){
 dialogKey=k;const m=$('modal');m.replaceChildren();$('modal-title').textContent=t(k);
 const p=s=>m.append(el('p',s));const button=(key,fn,primary=false)=>{const b=el('button',t(key),primary?'primary':null);b.onclick=fn;m.append(b);return b;}
 if(k==='help'){p(t('helpText'));p(t('keys'));}
 if(k==='settings'){
  const l=el('label',t('theme')), s=el('select');for(const v of ['auto','light','dark']){const o=el('option',t(v));o.value=v;s.append(o);}s.value=read('theme','auto');s.onchange=()=>setTheme(s.value);l.append(s);m.append(l);
 }
 if(k==='end'){p(t('confirm'));button('end',()=>{players=[];write('current',null);$('game').hidden=true;$('part-actions').hidden=true;$('setup').hidden=false;$('resume').hidden=true;setupProgress();$('dialog').close();$('setup-form').querySelector('button').focus()},true);}
 if(k==='history'){const h=read('history',[]);if(!h.length)p(t('empty'));else for(const r of h)p(t('course'+((r.level||0)+1))+' · '+t(r.mode)+': '+r.players.map(x=>x.name+' '+(x.caught?t('caught'):fmt(x.finished))).join(' · '));}
 if(k==='download'){p(t('downloadText'));const b=button('downloadNow',()=>download(b),true);}
 if(k==='share'){
  const url=location.protocol==='file:'?new URL('https://4m3projects.github.io/rennen-und-springen/hamsterrennen.html'):new URL('./hamsterrennen.html',location.href);url.searchParams.set('lang',lang);
  const a=el('input');a.type='text';a.readOnly=true;a.setAttribute('aria-label',t('share'));a.value=url.href;m.append(a);
  button('copy',async()=>{try{await navigator.clipboard.writeText(a.value);p(t('copied'));}catch{a.focus();a.select();if(document.execCommand('copy'))p(t('copied'));}});
  if(navigator.share){const b=button('share',()=>navigator.share({title:t('title'),url:a.value}).catch(()=>{}));b.style.marginInlineStart='6px';}
 }
 if(k==='full')p(t('fullFail'));
}
for(const k of ['help','end','history','settings','share','download'])$(k).onclick=e=>openDialog(k,e);
function setTheme(v){write('theme',v);if(v==='auto')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=v;}
async function download(b){
 b.disabled=true;
 try{
  const response=await fetch('download/hamsterrennen.html');if(!response.ok)throw Error();
  const url=URL.createObjectURL(await response.blob()),a=el('a');a.href=url;a.download='hamsterrennen.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
 }catch{$('modal').append(el('p',t('downFail')))}finally{b.disabled=false;}
}
$('full').onclick=async ()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{openDialog('full')}};
$('exit-full').onclick=()=>document.exitFullscreen().catch(()=>{});
document.addEventListener('fullscreenchange',()=>{$('exit-full').hidden=!document.fullscreenElement;$('full').setAttribute('aria-pressed',String(!!document.fullscreenElement))});
if(document.documentElement.dataset.offline==='true'||location.protocol==='file:')$('download').hidden=true;
const canvas=$('scene'),ctx=canvas.getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function poly(points,fill,stroke){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke();}}
function oval(x,y,rx,ry,c){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function font(s,weight=700){ctx.font=weight+' '+s+'px system-ui';}
function hamster(x,y,s,p,i,top){
 const b=p.fur==='Andy'?'#9ea6be':'#d18b52',dark=p.fur==='Andy'?'#626c8c':'#9a552d',cream='#fff0d9', wobble=p.moving&&!reduced.matches?Math.sin(p.elapsed*24)*2.1:0;
 ctx.save();ctx.translate(x,y);ctx.scale(s,s);
 oval(0,0,20,6,'#162c3248');ctx.translate(0,-14+wobble);if(p.drop>=0&&!p.safe&&!reduced.matches)ctx.rotate(Math.sin(p.y/18)*.32);
 if(top){oval(-2,0,20,12,dark);oval(-3,0,18,11,b);oval(13,0,10,9,cream);oval(8,-7,4.7,4.4,b);oval(8,7,4.7,4.4,b);oval(16,-4,2,2,'#26262c');oval(16,4,2,2,'#26262c');oval(23,0,2.4,2.1,'#a85e67');}
 else{
  const leg=p.moving&&!reduced.matches?Math.sin(p.elapsed*29)*5:0;
  oval(-8-leg,11,6,3,dark);oval(9+leg,11,6,3,dark);oval(-3,0,21,14,dark);oval(-3,-1,20,13,b);oval(2,5,16,8,cream);
  oval(9,-12,6,6,dark);oval(9,-12,4,4,'#e6a39a');oval(13,-2,11,10,b);oval(18,3,7,5,cream);oval(16,-4,2.6,3,'#222025');oval(24,-1,2.7,2.3,'#9b4e56');
  oval(16.6,-4.9,.75,.9,'#fff');oval(-3,1,6,3.8,colors[i]);
 }
 ctx.restore();
}
function paintScene(w,h,group){
 const isTop=view==='top', iso=view==='3d', ground=h*(isTop?.67:.69);
 const left=Math.min(...group.map(({p})=>p.x)),right=Math.max(...group.map(({p})=>p.x));
 let scale=clamp(w/670,.50,1.3);
 const window= w/(scale*(iso?.86:1));
 const cam=clamp((left+right)/2-window*.36,-82,TRACK.finish-window*.72);
 const lane=i=>i*44;
 const project=(x,z,y=0)=>{
  if(iso){const dep=1-z*.002, base=(x-cam)*scale*.90, depth=z*scale;return [w*.10+base*dep+depth*.39,ground-depth*.96-y*scale*dep-base*.11];}
  if(isTop)return [(x-cam)*scale,h*.67-z*scale*1.65-y*scale*.30];
  return [(x-cam)*scale,ground-z*scale*.33-y*scale];
 };
 const sc=(x,z,y)=>project(x,z,y);
 const gradient=ctx.createLinearGradient(0,0,0,h);
 gradient.addColorStop(0,isTop?'#abc979':'#b8e4ed');gradient.addColorStop(.68,isTop?'#d2da8c':'#e9f4d0');gradient.addColorStop(1,'#dcd7ad');rect(0,0,w,h,gradient);
 if(!isTop){
  oval(w*.82,h*.16,24,24,'#fff6bb');
  for(let i=0;i<8;i++){const x=((i*170-cam*.14)%(w+210)+(w+210))%(w+210)-90;oval(x,ground-14,110,62+(i%3)*16,i%2?'#b9d498':'#c6dfac');}
 }
 const x0=cam-180,x1=cam+window*1.8;
 if(isTop||iso){
  if(iso)poly([sc(x0,-19,-6),sc(x1,-19,-6),sc(x1,-19,-44),sc(x0,-19,-44)],'#9d6745');
  poly([sc(x0,-19),sc(x1,-19),sc(x1,69),sc(x0,69)],'#efcb93','#aa8a54');
  for(let z of [0,44])poly([sc(x0,z-13),sc(x1,z-13),sc(x1,z+13),sc(x0,z+13)],'#f5d6a5');
 }else{
  rect(0,ground,w,h-ground,'#a16a49');rect(0,ground-3,w,7,'#6e9a43');
  for(let i=0;i<52;i++){const x=((i*77-cam*scale)%(w+39)+(w+39))%(w+39),y=ground+17+i%4*16;oval(x,y,2+i%4,1.7,'#be8961');}
 }
 for(const [a,b] of TRACK.tunnels){
  if(b<x0||a>x1)continue;
  for(let i=0;i<(players.length>1&&(isTop||iso)?2:1);i++){
   const z=lane(i);ctx.beginPath();for(let j=0;j<=32;j++){const f=j/32,[x,y]=sc(a+(b-a)*f,z,isTop?0:-11-37*Math.sin(Math.PI*f));j?ctx.lineTo(x,y):ctx.moveTo(x,y);}
   ctx.lineCap='round';ctx.strokeStyle=isTop?'#8f623b99':'#513222';ctx.lineWidth=(iso?11:15)*scale;if(isTop)ctx.setLineDash([6,5]);ctx.stroke();ctx.setLineDash([]);
   for(const at of [a,b]){const [x,y]=sc(at,z,0);oval(x,y-1,15*scale,8*scale,'#54392c');oval(x,y+1,11*scale,5*scale,'#2d2925');}
   const [sx,sy]=sc(a-3,z,isTop?24:26);font(16*scale);ctx.fillStyle='#542f1d';ctx.fillText('↓',sx-4,sy);
  }
 }
 for(const a of TRACK.hides||[]){
  for(let i=0;i<(players.length>1&&(isTop||iso)?2:1);i++){
   const [x,y]=sc(a,lane(i),0);
   oval(x,y-5*scale,21*scale,11*scale,'#517b3a');oval(x,y-4*scale,12*scale,6*scale,'#284831');
   font(13*scale);ctx.fillStyle='#214830';ctx.fillText('↓',x-4,y-15*scale);
  }
 }
 for(const [k,[a,b]] of (TRACK.birds||[]).entries()){
  const phase=birdPhase(elapsed,k);if(phase<5.15||a>x1||b<x0)continue;
  const [x,y]=sc((a+b)/2,20,0), half=(b-a)*scale/2;
  oval(x,y+2,half,8*scale,phase<6.7?'#44392d65':'#3e2e23b0');
  if(phase<6.7){font(18*scale);ctx.fillStyle='#653723';ctx.fillText('!',x-2,y-14*scale);}
  const by=y-94*scale*(1-clamp((phase-6.0)/.7,0,1))+Math.max(0,phase-6.7)*-110*scale;
  poly([[x-30*scale,by-9*scale],[x-8*scale,by-4*scale],[x,by],[x+8*scale,by-4*scale],[x+30*scale,by-9*scale],[x+16*scale,by+5*scale],[x+3*scale,by+9*scale],[x-14*scale,by+6*scale]],'#4b3329');
 }
 for(const [a,b,he] of TRACK.ledges){
  if(b<x0||a>x1)continue;
  if(iso||isTop){
   poly([sc(a,-12),sc(b,-12),sc(b,-12,he),sc(a,-12,he)],'#a86a35','#6c441c');
   poly([sc(a,-12),sc(a,60),sc(a,60,he),sc(a,-12,he)],'#91572c','#6c441c');
   poly([sc(a,-12,he),sc(b,-12,he),sc(b,60,he),sc(a,60,he)],'#d39a5c','#6c441c');
   for(let j=1;j<4;j++)poly([sc(a+j*(b-a)/4,-12,he),sc(a+j*(b-a)/4+2,-12,he),sc(a+j*(b-a)/4+2,60,he),sc(a+j*(b-a)/4,60,he)],'#af743e');
  }else{
   const [x,y]=sc(a,0,he);const cw=(b-a)*scale;
   rect(x,y,cw,he*scale,'#b67e48');rect(x,y,cw,6*scale,'#edc48d');rect(x,y+he*scale-5*scale,cw,5*scale,'#84552f');rect(x+4*scale,y+6*scale,3*scale,(he-11)*scale,'#87562b');
   for(let j=1;j<4;j++)rect(x+j*cw/4,y+6*scale,2*scale,(he-11)*scale,'#916438');
  }
 }
 const [fx,fy]=sc(TRACK.finish,0);
 if(fx>-50&&fx<w+50){
  if(isTop||iso){for(let row=0;row<8;row++)for(let col=0;col<2;col++)poly([sc(TRACK.finish+col*8,row*10-15),sc(TRACK.finish+col*8+8,row*10-15),sc(TRACK.finish+col*8+8,row*10-5),sc(TRACK.finish+col*8,row*10-5)],(row+col)%2?'#fdf7e4':'#3e3544');}
  else {rect(fx,fy-92*scale,4*scale,92*scale,'#69584e');for(let j=0;j<12;j++)rect(fx+4*scale+(j%4)*8*scale,fy-92*scale+Math.floor(j/4)*8*scale,8*scale,8*scale,(j+Math.floor(j/4))%2?'#fff':'#3e3544');}
 }
 for(const {p,i} of [...group].reverse()){
  const z=isTop||iso?lane(i):0;
  const [x,y]=sc(p.x,z,isTop&&p.tunnel>=0?0:p.y);
  if(p.tunnel>=0){ctx.strokeStyle='#ffdc83';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y-6*scale,23*scale,0,2*Math.PI);ctx.stroke();}
  if(!p.caught&&!p.hidden)hamster(x,y,scale,p,i,isTop);font(clamp(13*scale,10,16));const label=p.name;
  const labelW=ctx.measureText(label).width+14, ty=y-39*scale-(iso&&i===1?10:0);
  rect(x-labelW/2,ty,labelW,18,colors[i]);ctx.fillStyle='#fff';ctx.fillText(label,x-labelW/2+7,ty+13);
 }
}
function render(){
 const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return;
 const ds=Math.min(2,window.devicePixelRatio||1),w=b.width,h=b.height;
 if(canvas.width!==Math.round(w*ds)||canvas.height!==Math.round(h*ds)){canvas.width=Math.round(w*ds);canvas.height=Math.round(h*ds);}
 ctx.setTransform(ds,0,0,ds,0,0);
 const group=players.map((p,i)=>({p,i}));
 if(group.length===2&&view==='side'){
  for(const [i,p] of group.entries()){const yy=i*h/2;ctx.save();ctx.beginPath();ctx.rect(0,yy,w,h/2);ctx.clip();ctx.translate(0,yy);paintScene(w,h/2,[p]);ctx.restore();}rect(0,h/2-1,w,2,'#fff');
 }else if(group.length===2&&Math.abs(players[0].x-players[1].x)>w/clamp(w/670,.5,1.3)*.65){
  for(const [i,p] of group.entries()){const xx=i*w/2;ctx.save();ctx.beginPath();ctx.rect(xx,0,w/2,h);ctx.clip();ctx.translate(xx,0);paintScene(w/2,h,[p]);ctx.restore();}rect(w/2-1,0,2,h,'#fff');
 }else paintScene(w,h,group);
}
$('mode').value=read('mode','solo');$('hamster').value=read('hamster','Bobby');
for(const id of ['name1','name2'])$(id).value=read(id,'');
$('resume').hidden=!validResume();setTheme(read('theme','auto'));translate();requestAnimationFrame(frame);
}
