'use strict';
const TRACKS=[{finish:1120,ledges:[[290,370,52],[725,823,61]],tunnels:[],speed:188},{finish:1720,ledges:[[240,326,52],[715,812,60],[1390,1485,70]],tunnels:[[410,675],[990,1310]],speed:188},{finish:2440, ledges:[[225,315,54],[715,801,78],[1025,1120,56],[1600,1700,74],[2100,2210,64]], tunnels:[[425,690],[1260,1570],[1815,2070]], speed:188,birds:[[1330,1475],[1880,2020]],hides:[1315,1430,1860,1950]}];
const LENGTHS=Object.freeze({short:0,regular:1,long:2,veryLong:4});
const lengthFor=value=>Object.hasOwn(LENGTHS,value)?value:'short';
const EXTENSIONS=[
 {span:520,ledges:[[158,242,53]]},
 {span:790,ledges:[[123,211,55],[628,718,66]],tunnels:[[271,595]]},
 {span:1100,ledges:[[123,215,59],[519,613,72],[900,997,67]],tunnels:[[264,483],[663,862]],birds:[[733,815]],hides:[494,779]}
];
const permutations=[0,24,-14,12];
const layoutCache=new Map;
function courseTrack(level,courseLength='short'){
 const base=TRACKS[level],count=LENGTHS[lengthFor(courseLength)];
 if(!base||!count)return base;
 const key=level+':'+count;
 if(layoutCache.has(key))return layoutCache.get(key);
 const ext=EXTENSIONS[level],variant={...base,finish:base.finish+count*ext.span};
 for(const k of ['ledges','tunnels','birds','hides'])variant[k]=[...(base[k]||[])];
 for(let i=0;i<count;i++){
  const origin=base.finish+i*ext.span,shift=permutations[i],offset=origin+shift;
  for(const [a,b,height] of ext.ledges)variant.ledges.push([a+offset,b+offset,height+(i%3)*3]);
  for(const key of ['tunnels','birds'])for(const [a,b] of ext[key]||[])variant[key].push([a+offset,b+offset]);
  for(const x of ext.hides||[])variant.hides.push(x+offset);
 }
 layoutCache.set(key,variant);return variant;
}
let TRACK=TRACKS[0];
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const between=(v,a,b)=>v>=a&&v<=b;
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
const WALL_DISTANCE=18;
const EDGE_DISTANCE=14;
const TARGETS=Object.freeze({
 easy:Object.freeze([15,23,33]), normal:Object.freeze([12,18,27]), hard:Object.freeze([10.5,15.5,23]), extreme:Object.freeze([9.6,14,21.2])
});
const difficultyFor=value=>Object.hasOwn(TARGETS,value)?value:'normal';
const profileKey=name=>name.trim().normalize('NFKC').toLowerCase();
const ADDED_TARGETS=Object.freeze({
 easy:Object.freeze([8,11,16]), normal:Object.freeze([6.7,9,13]), hard:Object.freeze([5.7,7.6,11.3]), extreme:Object.freeze([5,6.8,10.2])
});
const targetTime=(level,difficulty,courseLength='short')=>{
 const kind=difficultyFor(difficulty),value=TARGETS[kind][level]+ADDED_TARGETS[kind][level]*LENGTHS[lengthFor(courseLength)];
 return Math.round(value*10)/10;
};
const hundredths=seconds=>Math.round(seconds*100);
const meetsTarget=(seconds,level,difficulty,courseLength)=>Number.isFinite(seconds)&&seconds>=0&&hundredths(seconds)<=hundredths(targetTime(level,difficulty,courseLength));
function emptyProgress(){return {unlocked:0,best:{easy:[],normal:[],hard:[],extreme:[]}};}
function migratePoints(scores){
 const legacy=new Map;
 for(const [name,points] of scores)if(typeof name==='string'&&Number.isFinite(points)&&points>=2){
  legacy.set(profileKey(name),{...emptyProgress(),unlocked:points>=6?2:1});
 }
 return legacy;
}
const recordKey=(difficulty,courseLength)=>lengthFor(courseLength)==='short'?difficultyFor(difficulty):lengthFor(courseLength)+':'+difficultyFor(difficulty);
function applyFinish(previous,seconds,level,difficulty,courseLength){
 const next={unlocked:previous.unlocked,best:{...previous.best}};
 const key=recordKey(difficulty,courseLength),times=[...(next.best[key]||[])];
 const prior=times[level],time=hundredths(seconds)/100;
 if(prior==null||time<prior)times[level]=time;
 next.best[key]=times;
 if(meetsTarget(seconds,level,difficulty,courseLength))next.unlocked=Math.min(TRACKS.length-1,Math.max(next.unlocked,level+1));
 return next;
}

function startClimb(p,id){p.climb=id;p.motion=0;p.face=1;p.moving=true;}
function startDrop(p,safe){
 p.drop=p.ledge;p.ledge=-1;p.dropX=p.x;p.safe=safe;p.face=1;p.motion=0;p.moving=true;
}
function validResume(a){
 const track=Number.isInteger(a?.level)?courseTrack(a.level,a.courseLength):null;
 if(!track||a.v!==1||!['solo','duo','cpu'].includes(a.mode)||!Number.isFinite(a.elapsed)||a.elapsed<0||
    !Array.isArray(a.players)||a.players.length!==(a.mode==='solo'?1:2))return null;
 const index=(n,length)=>Number.isInteger(n)&&n>=-1&&n<length;
 for(const p of a.players){
  if(!p||typeof p.name!=='string'||p.name.length>24||!['Bobby','Andy'].includes(p.fur)||
     !Number.isFinite(p.x)||!between(p.x,0,track.finish)||!Number.isFinite(p.y)||!between(p.y,-55,100)||
     !Number.isFinite(p.elapsed)||p.elapsed<0||!Number.isFinite(p.slow)||p.slow<0||
     !(p.finished===null||(Number.isFinite(p.finished)&&p.finished>=0))||
     !index(p.tunnel,track.tunnels.length)||!['climb','ledge','drop'].every(k=>index(p[k],track.ledges.length)))return null;
  if(['climb','ledge','drop','tunnel'].filter(k=>p[k]>=0).length>1)return null;
 }
 return a;
}
function restoreRacer(p){
 const copy={...racer(p.name,p.cpu,p.fur),...p};
 // Legacy saves have height but no animation phase. Continue from that height.
 if(!Number.isFinite(p.motion)){
  if(p.climb>=0)copy.motion=clamp(p.y/TRACK.ledges[p.climb][2],0,.95);
  if(p.drop>=0)copy.motion=clamp(1-p.y/TRACK.ledges[p.drop][2],0,.95);
 }
 if(!Number.isFinite(p.dropX))copy.dropX=p.x;
 return copy;
}
function racer(name,cpu=false,fur=name){return {name,fur,cpu,caught:false,hidden:false,x:0,y:0,tunnel:-1,climb:-1,ledge:-1,drop:-1,slow:0,safe:false,finished:null,moving:false,elapsed:0,motion:0,face:1,dropX:0,land:0,step:0};}
const birdPhase=(sec,k)=>(sec+k*2.7)%7.5;
function birdAhead(p){return (TRACK.birds||[]).some(([a,b],k)=>between(p.x,a-28,b)&&birdPhase(p.elapsed,k)>=5.15);}
function advance(p,dt,i,track=TRACK){
 if(p.caught||p.finished!==null)return;
 p.elapsed+=dt;p.slow=Math.max(0,p.slow-dt);p.land=Math.max(0,p.land-dt);p.moving=false;
 if(p.hidden){
  if(i.right&&!i.down){p.hidden=false;}else return;
 }else if(p.tunnel<0&&p.y===0&&i.down&&(track.hides||[]).some(a=>Math.abs(p.x-a)<18)){p.hidden=true;return;}
 if(p.tunnel>=0){
  const [a,b]=track.tunnels[p.tunnel];p.x=Math.min(b,p.x+dt*420);p.y=-46*Math.pow(Math.sin(Math.PI*(p.x-a)/(b-a)),.55);p.moving=true;p.step+=dt*31;
  if(p.x>=b){p.y=0;p.tunnel=-1}return;
 }
 if((track.birds||[]).some(([a,b],k)=>between(p.x,a,b)&&birdPhase(p.elapsed,k)>=6.7&&birdPhase(p.elapsed-dt,k)<6.7)){p.caught=true;return;}
 if(p.climb>=0){
  const [a,,height]=track.ledges[p.climb];
  p.motion=clamp(p.motion+dt/(.48+height/240),0,1);
  p.y=height*ease(p.motion);
  p.x=mix(a-WALL_DISTANCE,a+8,ease(clamp((p.motion-.48)/.52,0,1)));
  p.moving=true;
  if(p.motion>=1){p.ledge=p.climb;p.climb=-1;p.motion=0;}
  return;
 }
 if(p.drop>=0){
  const [,b,height]=track.ledges[p.drop];
  p.motion=clamp(p.motion+dt/(p.safe?.48:.40),0,1);
  p.x=mix(p.dropX,b+(p.safe?42:25),ease(p.motion));
  p.y=height*(1-p.motion*p.motion)+Math.sin(Math.PI*p.motion)*(p.safe?10:4);
  p.moving=true;
  if(p.motion>=1){p.y=0;p.drop=-1;p.motion=0;p.land=.23;if(!p.safe)p.slow=.72;}
  return;
 }
 if(i.down&&p.y===0){
  const t=track.tunnels.findIndex(([a])=>between(p.x,a-13,a+45));
  if(t>=0){p.tunnel=t;p.x=Math.max(p.x,track.tunnels[t][0]);return;}
 }
 const dir=Number(!!i.right)-Number(!!i.left), speed=track.speed*(p.slow?.37:1)*(i.pace||1);
 if(p.ledge>=0){
  const [a,b]=track.ledges[p.ledge];
  if(i.down&&p.x>=b-EDGE_DISTANCE){startDrop(p,true);return;}
  if(dir){
   p.x=clamp(p.x+dir*dt*speed,a,b);p.moving=true;p.face=dir;p.step+=dt*22;
   if(p.x>=b)startDrop(p,false);
  }
  return;
 }
 const next=clamp(p.x+dir*dt*speed,0,track.finish);
 const wall=track.ledges.findIndex(([a])=>p.x<=a-WALL_DISTANCE+.05&&next>=a-WALL_DISTANCE-.05);
 if(wall>=0){
  p.x=track.ledges[wall][0]-WALL_DISTANCE;
  if(i.up)startClimb(p,wall);
  return;
 }
 if(dir<0&&track.ledges.some(([,b])=>p.x>=b&&next<b))return;
 p.moving=next!==p.x;p.x=next;if(p.moving){p.face=dir;p.step+=dt*(p.slow?12:22);}
 if(p.x>=track.finish)p.finished=p.elapsed;
}
function idealTime(level,courseLength){
 const track=courseTrack(level,courseLength);
 if(!track)return null;
 const p=racer('Bobby'), step=.002;
 // Fly through the earliest legal entries and hop at the first safe edge.
 // This is a reproducible clean-run reference, not a certified world record.
 for(let n=0;n<60000&&p.finished===null&&!p.caught;n++){
  const edge=p.ledge>=0&&p.x>=track.ledges[p.ledge][1]-EDGE_DISTANCE;
  const entry=p.ledge<0&&track.tunnels.some(([a])=>between(p.x,a-13,a+45));
  advance(p,step,{right:!edge,up:true,down:edge||entry},track);
 }
 return p.finished;
}
function bot(p){
 const warning=birdAhead(p),atShelter=(TRACK.hides||[]).some(a=>Math.abs(p.x-a)<18);
 const wait=warning&&(atShelter||(TRACK.birds||[]).some(([a])=>between(p.x,a-28,a-1)));
 return {right:p.climb<0&&!wait&&!(p.ledge>=0&&p.x>=TRACK.ledges[p.ledge][1]-EDGE_DISTANCE),
 up:p.climb>=0||TRACK.ledges.some(([a])=>p.x>=a-WALL_DISTANCE-3&&p.x<a),
 down:(wait&&atShelter)||(p.ledge>=0&&p.x>=TRACK.ledges[p.ledge][1]-EDGE_DISTANCE)||TRACK.tunnels.some(([a],i)=>i!==1&&between(p.x,a+6,a+18)),pace:.80};
}
if(typeof module!=='undefined')module.exports={TRACKS,racer,advance,bot,validResume,restoreRacer,TARGETS,difficultyFor,targetTime,meetsTarget,migratePoints,emptyProgress,applyFinish,idealTime,courseTrack,LENGTHS,lengthFor,setCourse(i,courseLength){TRACK=courseTrack(i,courseLength)}};
if(typeof document!=='undefined') {
const $=id=>document.getElementById(id);
const words={

 length:['Streckenlänge','Course length'],short:['Kurz','Short'],regular:['Mittel','Medium'],long:['Lang','Long'],veryLong:['Sehr lang','Very long'],
 lengthHelp:['Kurz ist die ursprüngliche Strecke. Die längeren Varianten hängen neue Abschnitte an. Jede Länge hat eigene Ziel- und Bestzeiten.','Short is the original course. Longer variants add more sections. Each length has its own target and personal best times.'],
 difficulty:['Schwierigkeit','Difficulty'],easy:['Leicht','Easy'],normal:['Mittel','Medium'],hard:['Schwer','Hard'],extreme:['Extrem','Extreme'],
 ideal:['Idealzeit','Ideal time'],about:['ca.','about'],idealHelp:['Die Idealzeit ist eine simulierte Richtzeit ohne Reaktionspausen, mit sicheren Sprüngen und frühen Tunneleinstiegen. Sie ist keine Zeitvorgabe.','The ideal time is a simulated reference with no reaction delays, using safe hops and early tunnel entries. It is not a time limit.'],target:['Zielzeit','Target time'],best:['Bestzeit','Personal best'],goalHit:['Zielzeit geschafft','Target met'],goalMiss:['Zielzeit verpasst','Target missed'],
 nextCourse:['Nächste Strecke','Next course'],
 unlockTime:['Die nächste Strecke wird frei, wenn du die Zielzeit schaffst.','Meet the target time to unlock the next course.'],
 goalHelp:['Wähle Leicht, Mittel, Schwer oder Extrem. Die Schwierigkeit verändert nur die Zielzeit, nicht den Hamster. Erreichst du die Zielzeit, kannst du direkt zur nächsten Strecke. Freigeschaltete Strecken findest du auch später in der Auswahl.','Choose Easy, Medium, Hard or Extreme. Difficulty changes only the target time, not your hamster. Meet the target and you can go straight to the next course. Unlocked courses are also available from the setup screen.'],
 climbing:['Zieht sich hoch …','Climbing …'],descending:['Springt vorsichtig runter …','Hopping down …'],tumbling:['Purzelt …','Tumbling …'],hiddenSpot:['Im Versteck · → zum Weiterlaufen','In hiding · → to continue'],name:['Spielername','Player name'],name2:['Name von Spieler 2','Player 2 name'],course:['Strecke','Course'],course1:['1 · Wiesenrunde','1 · Meadow loop'],course2:['2 · Tunnelpfad','2 · Burrow trail'],course3:['3 · Wurzelwald','3 · Root woods'],points:['Punkte','points'],unlock:['Nächste Strecke ab','Next course at'],allOpen:['Alle Strecken freigeschaltet.','All courses unlocked.'],different:['Bitte gib zwei unterschiedliche Spielernamen ein.','Please choose two different player names.'],caught:['Vom Greifvogel erwischt','Caught by the bird'],bird:['Greifvogel! Warte oder nutze den Tunnel.','Bird of prey! Wait or use the tunnel.'],
 title:['Hamsterrennen','Hamster Race'],intro:['Bobby und Andy laufen freiwillig um die Wette. Über Kisten geht’s kletternd und auf späteren Strecken auch durch den Bau.','Bobby and Andy love to race. Climb over crates and take shortcuts through the burrow on later courses.'],mode:['Spielmodus','Game mode'],runner:['Dein Hamster','Your hamster'],solo:['Zeitrennen','Time trial'],cpu:['Gegen den Computer','Race the computer'],duo:['Zu zweit am selben Gerät','Two players on one device'],start:['Rennen starten','Start race'],end:['Beenden','Exit'],history:['Verlauf','History'],pause:['Pause','Pause'],resume:['Fortsetzen','Resume'],again:['Nochmal','Race again'],side:['2D · Seite','2D · Side'],top:['2D · Oben','2D · Top'],three:['3D','3D'],left:['Zurück','Back'],right:['Rennen','Run'],up:['Klettern','Climb'],down:['Runter','Down'],settings:['Einstellungen','Settings'],help:['Hilfe','Help'],download:['Offline herunterladen','Download offline'],full:['Vollbild','Fullscreen'],exitFull:['Vollbild beenden','Exit fullscreen'],share:['Teilen','Share'],close:['Schließen','Close'],cancel:['Abbrechen','Cancel'],confirm:['Rennen beenden? Der aktuelle Lauf wird verworfen.','Exit the race? This run will be discarded.'],copy:['Link kopieren','Copy link'],copied:['Link kopiert.','Link copied.'],theme:['Farbschema','Theme'],auto:['Wie dein Gerät','Device default'],light:['Hell','Light'],dark:['Dunkel','Dark'],downloadText:['Diese HTML-Datei enthält das Spiel samt Ansichten und lokalem Mehrspieler. Speichere sie und öffne sie im Browser, auch ohne Internet.','This HTML file includes the game, its views and local multiplayer. Save it and open it in a browser, even without internet.'],downloadNow:['Jetzt herunterladen','Download now'],downFail:['Download gerade nicht verfügbar.','Download unavailable right now.'],fullFail:['Vollbild wird hier nicht unterstützt.','Fullscreen is not supported here.'],helpText:['Halte → zum Rennen. Vor einer Holzkiste steht der Hamster von selbst: Tippe einmal ↑. Der Hamster springt an die Kiste und zieht sich hoch. Tippe an der Kante einmal ↓ für einen sicheren kleinen Sprung nach unten. Wer einfach weiterläuft, purzelt und verliert kurz Tempo. Über einem Tunneleingang bringt ↓ dich auf die schnellere Strecke unter der Erde. Im Wurzelwald warnt dich ein Schatten vor dem Greifvogel. Im Tunnel bist du sicher. Bei einer grünen Schutznische bringt ↓ dich ins Versteck, mit → läufst du weiter.','Hold → to run. At a crate the hamster stops: tap ↑ once to grab the crate and climb onto it. Tap ↓ once at the edge for a safe little hop down. Running off the edge causes a harmless tumble that slows you down. Press ↓ over a tunnel entrance to take the faster underground route. In Root woods, a shadow warns you that a bird is about to dive. The tunnel keeps you safe. At a green shelter, press ↓ to hide and → to carry on.'],keys:['Handy: Benutze die Tasten unter der Strecke. Tastatur: Pfeile für Spieler 1 und WASD für Spieler 2. Die Ansicht kannst du jederzeit wechseln.','Phone: use the buttons below the track. Keyboard: arrows for player 1 and WASD for player 2. Switch views at any time.'],soloKeys:['Pfeiltasten am Computer, sichtbare Steuerung am Handy.','Arrow keys on a computer, onscreen controls on a phone.'],duoKeys:['Spieler 1: Pfeiltasten. Spieler 2: WASD. Auf dem Handy hat jeder seine eigene Steuerung.','Player 1: arrow keys. Player 2: WASD. On a phone, each player has their own controls.'],empty:['Noch kein Rennen abgeschlossen.','No races completed yet.'],finished:['Im Ziel','Finished'],wins:['gewinnt!','wins!'],tie:['Gleichstand!','Tie!'],paused:['Pausiert','Paused'],run:['Auf der Strecke','Racing'],tunnel:['Im Tunnel!','In the tunnel!'],wall:['↑ Einmal tippen zum Klettern','↑ Tap once to climb'],edge:['↓ Einmal tippen zum Landen','↓ Tap once to land safely'],stumble:['Gepurzelt, kurz langsamer','Tumbled, briefly slowed'],ground:['Rennstrecke mit Hamstern, Hindernissen und Tunneln','Racecourse with hamsters, obstacles and tunnels'],view:['Ansicht','View'],downloadOffline:['Diese Datei ist bereits offline spielbar.','This file is already playable offline.']
};
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('rennen4m3:'+k))??f}catch{return f}};
const write=(k,v)=>{try{localStorage.setItem('rennen4m3:'+k,JSON.stringify(v))}catch{}};
let lang=['de','en'].includes(new URLSearchParams(location.search).get('lang'))?new URLSearchParams(location.search).get('lang'):read('lang','de');
let view=read('view','side'), level=0, resultFocused=false, players=[], inputs=[new Set,new Set], taps=[new Set,new Set], mode='solo', difficulty='normal', courseLength='short', paused=false, elapsed=0, last=0, savedAt=0, listed=false, ui=[];
const keys={ArrowLeft:[0,'left'],ArrowRight:[0,'right'],ArrowUp:[0,'up'],ArrowDown:[0,'down'],KeyA:[1,'left'],KeyD:[1,'right'],KeyW:[1,'up'],KeyS:[1,'down']};
const names={left:'←',right:'→',up:'↑',down:'↓'};
const colors=['#bb591c','#606e97'];
const t=k=>words[k]?.[lang==='en'?1:0]||k;
const el=(tag,txt,cls)=>{let n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n};
const identity=profileKey;
function loadProgress(){
 const stored=read('goals',null);
 if(stored?.v===1&&Array.isArray(stored.profiles))return new Map(stored.profiles);
 // Preserve courses that were already unlocked under the previous points rule.
 const legacy=migratePoints(read('scores',[]));
 write('goals',{v:1,profiles:[...legacy]});return legacy;
}
const progress=loadProgress();
const progressFor=name=>progress.get(identity(name))||emptyProgress();
function scoreFor(name){return (read('scores',[]).find(e=>e[0]===identity(name))||['',0])[1];}
function setupProgress(){
 const one=$('name1').value.trim()||$('hamster').value, points=scoreFor(one);
 const existing=Number($('course').value), personal=progressFor(one);$('course').replaceChildren();
 for(let i=0;i<TRACKS.length;i++){
  const o=el('option',t('course'+(i+1))+(i>personal.unlocked?' 🔒':''));
  o.value=i;o.disabled=i>personal.unlocked;$('course').append(o);
 }
 $('course').value=existing<=personal.unlocked?existing:0;
 $('progress-note').textContent=one+': '+points+' '+t('points')+'. '+(personal.unlocked===TRACKS.length-1?t('allOpen'):t('unlockTime'));
 $('second-name').hidden=$('mode').value!=='duo';updateSetupTarget();
}
const fmt=v=>(hundredths(v)/100).toFixed(2).replace('.',lang==='de'?',':'.')+' s';
const fmtGoal=s=>String(s).replace('.',lang==='de'?',':'.')+' s';
const idealTimes=new Map;
function idealLabel(course,size){
 const key=course+':'+size;
 if(!idealTimes.has(key))idealTimes.set(key,idealTime(course,size));
 const ideal=idealTimes.get(key);
 return ideal==null?'':t('ideal')+': '+t('about')+' '+fmtGoal(Math.round(ideal*10)/10);
}
function updateSetupTarget(){
 const who=$('name1').value.trim()||$('hamster').value, course=Number($('course').value), key=difficultyFor($('difficulty').value), size=lengthFor($('course-length').value);
 const best=progressFor(who).best[recordKey(key,size)]?.[course];
 $('setup-target').textContent=[t('target')+': '+fmtGoal(targetTime(course,key,size)),idealLabel(course,size),...(best!=null?[t('best')+': '+fmt(best)]:[])].filter(Boolean).join(' · ');
}
function translate(){
 document.documentElement.lang=lang;$('language').value=lang;document.title=t('title')+' | RennenUndSpringen4M3';
 document.querySelectorAll('[data-t]').forEach(n=>n.textContent=t(n.dataset.t));
 for(const [id,k] of Object.entries({settings:'settings',download:'download',full:'full','exit-full':'exitFull',share:'share',close:'close',help:'help',scene:'ground',views:'view',language:lang==='en'?'Language':'Sprache'})){ $(id).setAttribute('aria-label',t(k));$(id).title=t(k); }
 $('setup-controls').textContent=t($('mode').value==='duo'?'duoKeys':'soloKeys');
 for(const b of document.querySelectorAll('[data-drive]')){b.lastElementChild.textContent=t(b.dataset.drive);b.setAttribute('aria-label',`${players[Number(b.dataset.player)]?.name}: ${t(b.dataset.drive)}`);}
 viewButtons();setupProgress();refresh();
}
function viewButtons(){$('game').dataset.view=view;$('game').dataset.lanes=players.length;document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));}
function clearInputs(){for(const s of [...inputs,...taps])s.clear();document.querySelectorAll('[data-held]').forEach(b=>b.removeAttribute('data-held'));}
function running(){return players.length>0&&!paused&&!players.every(p=>p.caught||p.finished!==null)&&!$('dialog').open;}
function save(){if(players.length&&!players.every(p=>p.caught||p.finished!==null))write('current',{v:1,players,mode,elapsed,level,difficulty,courseLength});}
function start(resume){
 clearInputs();mode=resume?.mode||$('mode').value;const first=$('hamster').value,other=first==='Bobby'?'Andy':'Bobby';
 const one=$('name1').value.trim()||first,two=mode==='duo'?$('name2').value.trim()||other:other;
 if(!resume&&mode==='duo'&&identity(one)===identity(two)){$('name2').setCustomValidity(t('different'));$('name2').reportValidity();return;}
 difficulty=difficultyFor(resume?resume.difficulty:$('difficulty').value);
 courseLength=lengthFor(resume?resume.courseLength:$('course-length').value);
 level=resume?.level??Number($('course').value);
 if(!TRACKS[level]||(!resume&&level>progressFor(one).unlocked))level=0;
 TRACK=courseTrack(level,courseLength);
 players=resume?.players.map(restoreRacer)||[racer(one,false,first),...(mode==='solo'?[]:[racer(two,mode==='cpu',other)])];elapsed=resume?.elapsed||0;
 listed=false;resultFocused=false;paused=false;savedAt=elapsed;$('setup').hidden=true;$('game').hidden=false;$('part-actions').hidden=false;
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
    b.addEventListener('pointerdown',e=>{if(!running())return;e.preventDefault();b.setPointerCapture(e.pointerId);press(index,action,e.pointerId);b.dataset.held='';});
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>{inputs[index].delete(action+':'+e.pointerId);delete b.dataset.held;});
    for(const ev of ['keydown','keyup'])b.addEventListener(ev,e=>{if(!['Space','Enter'].includes(e.code))return;e.preventDefault();if(ev==='keydown'&&running()){if(!e.repeat)press(index,action,'button');}else inputs[index].delete(action+':button');b.toggleAttribute('data-held',ev==='keydown'&&running());});
    b.addEventListener('blur',()=>{inputs[index].delete(action+':button');if(![...inputs[index]].some(s=>s.startsWith(action+':')))delete b.dataset.held;});
    controls.append(b);
   }box.append(controls);
  }$('runners').append(box);ui.push(stat);
 });
}
function refresh(){
 if(!players.length)return;
 $('clock').textContent=fmt(elapsed);
 const target=t('target')+': '+fmtGoal(targetTime(level,difficulty,courseLength));
 if($('race-target').textContent!==target)$('race-target').textContent=target;
 $('race-target').classList.toggle('missed',hundredths(elapsed)>hundredths(targetTime(level,difficulty,courseLength)));
 $('progress').value=Math.max(...players.map(p=>p.x))/TRACK.finish;
 players.forEach((p,i)=>{
  const k=p.caught?'caught':p.hidden?'hiddenSpot':p.finished!==null?'finished':p.tunnel>=0?'tunnel':p.slow?'stumble':birdAhead(p)?'bird':p.climb>=0?'climbing':p.drop>=0?(p.safe?'descending':'tumbling'):p.ledge<0&&TRACK.ledges.some(([a])=>Math.abs(p.x-(a-WALL_DISTANCE))<.06)?'wall':p.ledge>=0&&p.x>=TRACK.ledges[p.ledge][1]-EDGE_DISTANCE?'edge':'run';
  const s=t(k)+' · '+(p.finished!==null?fmt(p.finished):Math.floor(p.x/TRACK.finish*100)+' %');
  if(ui[i].textContent!==s)ui[i].textContent=s;
 });
 const done=players.every(p=>p.caught||p.finished!==null), winner=players.filter(p=>p.finished!==null).sort((a,b)=>a.finished-b.finished)[0];
 $('overlay').hidden=!done&&!paused;$('continue').hidden=done;$('again').hidden=!done;$('next-course').hidden=true;
 $('pause').disabled=done;$('pause').textContent=t(paused?'resume':'pause');
 $('overlay-text').textContent=done?(!winner?t('caught'):players.length===1?t('finished')+' · '+fmt(winner.finished):players.every(p=>p.finished!==null)&&Math.abs(players[0].finished-players[1].finished)<.001?t('tie'):winner.name+' '+t('wins')):t('paused');
 const humans=players.filter(p=>!p.cpu), finishDetail=$('finish-detail');
 if(done&&!listed){
  listed=true;write('current',null);
  const scores=new Map(read('scores',[]));
  for(const p of humans.filter(p=>p.finished!==null&&!p.caught)){
   const k=identity(p.name),gain=2+(players.length>1&&p.finished===winner?.finished?1:0);
   scores.set(k,(scores.get(k)||0)+gain);
   progress.set(k,applyFinish(progressFor(p.name),p.finished,level,difficulty,courseLength));
  }
  write('goals',{v:1,profiles:[...progress]});write('scores',[...scores]);setupProgress();
  const h=read('history',[]);write('history',[{mode,level,difficulty,courseLength,players:players.map(({name,finished,caught})=>({name,finished,caught}))},...h].slice(0,20));clearInputs();
 }
 if(done){
  $('next-course').hidden=level>=TRACKS.length-1||!humans.some(p=>progressFor(p.name).unlocked>level);
  const result=humans.map(p=>{
   const note=p.caught?t('caught'):meetsTarget(p.finished,level,difficulty,courseLength)?t('goalHit'):t('goalMiss');
   return humans.length===1?note:p.name+': '+(p.finished!==null?fmt(p.finished)+' · ':'')+note;
  });
  finishDetail.textContent=target+' · '+result.join(' / ');
 }else finishDetail.textContent='';
 if(done&&!resultFocused){
  resultFocused=true;($('next-course').hidden?$('again'):$('next-course')).focus({preventScroll:true});
 }

}
function togglePause(){if(!players.length||players.every(p=>p.caught||p.finished!==null))return;paused=!paused;clearInputs();save();refresh();}
function press(index,action,source){
 inputs[index].add(action+':'+source);
 if(action==='up'||action==='down')taps[index].add(action);
}
function inputFor(i){
 const a=Object.fromEntries([...inputs[i]].map(k=>[k.split(':')[0],true]));
 for(const k of taps[i])a[k]=true;
 taps[i].clear();
 return a;
}
function frame(now){
 const dt=last?Math.min(.035,(now-last)/1000):0;last=now;
 if(running()){
  elapsed+=dt;players.forEach((p,i)=>{const a=p.cpu?bot(p):inputFor(i);advance(p,dt,a)});
  if(elapsed-savedAt>.9){save();savedAt=elapsed;}refresh();
 }
 if(players.length)render();requestAnimationFrame(frame);
}
document.addEventListener('keydown',e=>{const k=keys[e.code];if(!k||!running()||e.altKey||e.ctrlKey||e.metaKey||!players[k[0]]||players[k[0]].cpu)return;e.preventDefault();if(!e.repeat)press(k[0],k[1],'key')});
document.addEventListener('keyup',e=>{const k=keys[e.code];if(k)inputs[k[0]].delete(k[1]+':key')});
function away(){clearInputs();if(running()){paused=true;refresh();}save();}
addEventListener('blur',away);addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden)away()});
$('difficulty').onchange=()=>{write('difficulty',difficultyFor($('difficulty').value));updateSetupTarget();};
$('course').onchange=updateSetupTarget;
$('course-length').onchange=()=>{write('course-length',lengthFor($('course-length').value));updateSetupTarget();};
$('mode').onchange=()=>{write('mode',$('mode').value);translate()};$('hamster').onchange=()=>write('hamster',$('hamster').value);
for(const id of ['name1','name2'])$(id).oninput=()=>{write(id,$(id).value);$('name2').setCustomValidity('');setupProgress();};
$('setup-form').onsubmit=e=>{e.preventDefault();start()};$('resume').onclick=()=>{const x=validResume(read('current',null));if(x)start(x);else $('resume').hidden=true};
$('pause').onclick=togglePause;$('continue').onclick=togglePause;
function raceAgain(course){start({mode,level:course,difficulty,courseLength,players:players.map(p=>racer(p.name,p.cpu,p.fur)),elapsed:0});}
$('again').onclick=()=>raceAgain(level);
$('next-course').onclick=()=>{
 if(!$('next-course').hidden&&level+1<TRACKS.length&&players.some(p=>!p.cpu&&progressFor(p.name).unlocked>level)){
  $('course').value=level+1;raceAgain(level+1);
 }
};
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;write('view',view);viewButtons();});
$('language').onchange=()=>{const open=$('dialog').open, title=dialogKey;lang=$('language').value;write('lang',lang);translate();if(open)renderDialog(title)};
let dialogKey='', trigger;
function openDialog(k,e){trigger=e?.currentTarget||document.activeElement;clearInputs();save();renderDialog(k);$('dialog').showModal();$('close').focus();}
$('dialog').addEventListener('close',()=>trigger?.isConnected&&!trigger.closest('[hidden]')&&trigger.focus());
function renderDialog(k){
 dialogKey=k;const m=$('modal');m.replaceChildren();$('modal-title').textContent=t(k);
 const p=s=>m.append(el('p',s));const button=(key,fn,primary=false)=>{const b=el('button',t(key),primary?'primary':null);b.onclick=fn;m.append(b);return b;}
 if(k==='help'){
  p(t('helpText'));p(t('keys'));p(t('goalHelp'));p(t('lengthHelp'));p(t('idealHelp'));
  const list=el('ul');
  const size=players.length?courseLength:lengthFor($('course-length').value);
  TRACKS.forEach((_,i)=>{const label=idealLabel(i,size);if(label)list.append(el('li',t('course'+(i+1))+' · '+t(size)+' · '+label));});
  m.append(list);
 }
 if(k==='settings'){
  const l=el('label',t('theme')), s=el('select');for(const v of ['auto','light','dark']){const o=el('option',t(v));o.value=v;s.append(o);}s.value=read('theme','auto');s.onchange=()=>setTheme(s.value);l.append(s);m.append(l);
 }
 if(k==='end'){p(t('confirm'));button('end',()=>{players=[];write('current',null);$('game').hidden=true;$('part-actions').hidden=true;$('setup').hidden=false;$('resume').hidden=true;setupProgress();$('dialog').close();$('setup-form').querySelector('button').focus()},true);}
 if(k==='history'){const h=read('history',[]);if(!h.length)p(t('empty'));else for(const r of h)p(t('course'+((r.level||0)+1))+' · '+t(r.mode)+(r.difficulty?' · '+t(r.difficulty):'')+(r.courseLength?' · '+t(r.courseLength):'')+': '+r.players.map(x=>x.name+' '+(x.caught?t('caught'):fmt(x.finished))).join(' · '));}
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
  const response=await fetch('download/hamsterrennen.html?v=7');if(!response.ok)throw Error();
  const url=URL.createObjectURL(await response.blob()),a=el('a');a.href=url;a.download='hamsterrennen.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
 }catch{$('modal').append(el('p',t('downFail')))}finally{b.disabled=false;}
}
$('full').onclick=async ()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{openDialog('full')}};
$('exit-full').onclick=()=>document.exitFullscreen().catch(()=>{});
document.addEventListener('fullscreenchange',()=>{$('exit-full').hidden=!document.fullscreenElement;$('full').setAttribute('aria-pressed',String(!!document.fullscreenElement))});
if(document.documentElement.dataset.offline==='true'||location.protocol==='file:')$('download').hidden=true;
const drawRace=RaceRenderer.create($('scene'),birdPhase);
function render(){drawRace(view,TRACK,level,players,elapsed);}
$('mode').value=read('mode','solo');$('difficulty').value=difficultyFor(read('difficulty','normal'));$('course-length').value=lengthFor(read('course-length','short'));$('hamster').value=read('hamster','Bobby');
for(const id of ['name1','name2'])$(id).value=read(id,'');
$('resume').hidden=!validResume(read('current',null));setTheme(read('theme','auto'));translate();requestAnimationFrame(frame);
}
