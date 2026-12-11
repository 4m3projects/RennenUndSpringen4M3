(function(){
'use strict';
const $=id=>document.getElementById(id),R=window.TierRace,draw=TierScene.create($('scene')),preview=TierScene.create($('animalPreview')),base='https://4m3projects.github.io/rennen-und-springen/',offline=location.protocol==='file:'||document.documentElement.dataset.offline==='true';
const copy={
de:{eyebrow:'4M3 · RENNEN UND SPRINGEN',name:'Tierrennen',crumb:'Rennen und Springen',intro:'Vier Linkskurven durchs Waldoval. Alle Tiere sind gleich schnell.',animal:'Tier',variant:'Spielvariante',trial:'Zeitrennen',cpu:'Gegen Computer',online:'Online-Rennen',onlineBeta:'Online-Rennen (Beta)',onlineInvite:'Online-Einladung',onlineSetup:'Online-Raum für zwei',createRoom:'Raum erstellen',joinRoom:'Rennen beitreten',joinLink:'Einladungslink einfügen',inviteLink:'Einladungslink',copyInvite:'Link kopieren',showQr:'Einladung als QR-Code zeigen',hideQr:'QR-Code ausblenden',qrHelp:'Scanne den Code mit der Kamera des zweiten Geräts.',leaveRoom:'Raum verlassen',onlineWaiting:'Warte, bis dein Mitspieler dem Raum beitritt.',onlineConnecting:'Verbindung zum Mitspieler wird gesucht …',onlineReady:'Verbunden. Der Gastgeber kann starten.',onlineAgain:'Nächstes Rennen starten',onlineWaitNext:'Der Gastgeber startet das nächste Rennen.',onlineConsent:'Ich möchte online spielen und eine Direktverbindung versuchen.',onlineNotice:'Zu zweit versuchen die Geräte zuerst eine Direktverbindung. Dein Mitspieler kann dabei deine technische Netzwerkadresse sehen. Falls das nicht klappt, überträgt Game4M3 die Bewegungen verschlüsselt. Lass beide Spiel-Tabs offen.',onlineStun:'Kostenlose Verbindungshilfe (Cloudflare STUN) nutzen',onlineStunHint:'Nur wenn du das auswählst, erhält Cloudflare technische Verbindungsdaten wie deine IP-Adresse. Cloudflare überträgt keine Rennbewegungen.',onlineDirect:'Direkt verbunden',onlineLive:'Server-Live',onlineRecover:'Verbindung wird gesucht …',onlinePrivacy:'Datenschutzhinweise',onlineUnavailable:'Online-Rennen sind hier nicht verfügbar. Öffne das Spiel über die 4M3-Webseite.',onlineWorking:'Einen Moment …',onlineInvalid:'Das ist kein gültiger Einladungslink für dieses Tierrennen.',onlineFailed:'Die Rennverbindung ist nicht verfügbar oder wurde unterbrochen. Öffnet beide die aktuelle Spielversion und versucht es erneut.',onlineOpenRoom:'Es ist noch ein Raum offen. Du kannst ihn hier verlassen.',onlineLinkReady:'Einladung erkannt. Wähle dein Tier und bestätige den Beitritt.',onlinePending:'Die anderen laufen noch oder das Ergebnis wird übertragen.',onlineRoomGone:'Dieser Raum wurde beendet oder existiert nicht mehr.',onlineError:'Der Spieleserver konnte nicht antworten. Versuche es erneut.',onlineLeft:'Raum verlassen.',bestGhost:'Dein Bestzeit-Geist',ghostMissing:'Für diese Bestzeit gibt es noch keine Aufzeichnung.',firstGhost:'Fahre eine Runde zu Ende, um deinen Geist zu speichern.',savedGhost:'Neue Bestfahrt gespeichert.',ghostDetails:'Der graue Geist zeigt deine beste aufgezeichnete Fahrt und das damalige Tier. Er kann dich nicht blockieren. Gegen Computer zählen Platz und Zielzeit. Tiere können sich berühren und seitlich abdrängen.',record:'Aufzeichnung',place:'Platz',you:'Du',cpuShort:'Computer',racing:'Noch unterwegs',watch:'Zuschauen',following:'Kamera folgt',resultView:'Ergebnis anzeigen',remaining:'bis zum Ziel',raceOver:'Alle im Ziel',fox:'Fuchs',hare:'Hase',dog:'Hund',cat:'Katze',wildcat:'Wildkatze',deer:'Reh',boar:'Wildschwein',laps:'Runden',start:'Start',leave:'Beenden',gas:'Gas',brake:'Bremse',jump:'Springen',finish:'Im Ziel!',again:'Nochmal',menu:'Zur Auswahl',pause:'Pause',resume:'Weiterlaufen',settings:'Einstellungen',help:'Hilfe',download:'Download',full:'Vollbild',exitFull:'Vollbild beenden',share:'Teilen',close:'Schließen',lang:'Sprache',stick:'Joystick',left:'Links',right:'Rechts',lap:'Runde',speed:'Tempo',go:'Los!',tilt:'Durch Kippen lenken',leftHand:'Linkshänder: Fahrsteuerung links',toTilt:'Kippen',toTouch:'Steuerkreuz',waiting:'Sensor wird geprüft …',fallback:'Kein Sensorzugriff. Steuerkreuz ist an.',cal:'Geradeaus neu einstellen',ready:'Halte das Handy so, wie du geradeaus laufen willst.',sensor:'Keine Sensordaten. Du kannst weiterhin mit den Pfeilen und dem Joystick lenken.',denied:'Der Bewegungssensor ist nicht verfügbar oder wurde nicht freigegeben.',how:'Die Kamera folgt deinem Tier. Alle Tiere haben dieselbe Geschwindigkeit, Beschleunigung und Sprungweite. Die Strecke führt von selbst durch die Kurven; du wählst die Spur. Außen ist der Weg länger. Sterne sind freiwillig und ändern deine Zeit nicht.',input:'Handy: Zum Lenken leicht kippen. Der einzelne Knopf unten wechselt zwischen Kippen und Steuerkreuz. In den Einstellungen kannst du die Seiten tauschen. Beim Kippen nutzt du Gas und Bremse; mit dem Stick gibst du nach vorn Gas und bremst nach hinten. Links und rechts gehen auch mit den Pfeiltasten im Bild. Beim Loslassen hält dein Tier sein Tempo. Wische auf der freien Strecke nach links oder rechts zum Lenken, nach oben für Gas oder nach unten zum Bremsen. Lass den Finger auf dem Bildschirm, um die Richtung zu halten. Du kannst direkt in die Gegenrichtung wischen, ohne den Finger abzuheben. Die Pfeile zeigen auch die aktive Kipprichtung. Beim Abheben endet die Geste. Tippe kurz in die Streckenmitte, um zu springen. Beim Start geht das Spiel ins Vollbild, wenn der Browser es unterstützt. Auf dem Computer: Pfeile oder WASD, Leertaste zum Springen.',options:'Wähle auf jeder Strecke ein bis fünf Runden oder Durchläufe. Bei getrenntem Start und Ziel führt jeder Zwischenbogen direkt in den nächsten Durchlauf. Die Uhr stoppt erst am Ende.',dl:'Die HTML-Datei kannst du herunterladen und ohne Internet im Browser öffnen.',dlNow:'Jetzt downloaden',shareHelp:'Kopiere den Link zur Waldrunde.',copied:'Link kopiert',quit:'Diesen Lauf beenden?',cancel:'Zurück',time:'Zeit',best:'Bestzeit',one:'Runde',many:'Runden',starWord:'Sterne'},
en:{eyebrow:'4M3 · RUN AND JUMP',name:'Animal Race',crumb:'Run and Jump',intro:'Four left turns through the forest. All animals are equally fast.',animal:'Animal',variant:'Race mode',trial:'Time trial',cpu:'Computer opponents',online:'Online race',onlineBeta:'Online race (beta)',onlineInvite:'Online invitation',onlineSetup:'Online room for two',createRoom:'Create room',joinRoom:'Join race',joinLink:'Paste invitation link',inviteLink:'Invitation link',copyInvite:'Copy link',showQr:'Show invitation QR code',hideQr:'Hide QR code',qrHelp:'Scan with the camera of the other device.',leaveRoom:'Leave room',onlineWaiting:'Waiting for the other player to join.',onlineConnecting:'Connecting to your opponent …',onlineReady:'Connected. The host can start.',onlineAgain:'Start next race',onlineWaitNext:'The host starts the next race.',onlineConsent:'I want to play online and try a direct connection.',onlineNotice:'The two devices try a direct connection first. Your opponent may see your technical network address. If that does not work, Game4M3 transmits encrypted race movements. Keep both game tabs open.',onlineStun:'Use free connection help (Cloudflare STUN)',onlineStunHint:'Only if you select this, Cloudflare receives technical connection data such as your IP address. Cloudflare does not relay race movements.',onlineDirect:'Direct connection',onlineLive:'Live via server',onlineRecover:'Reconnecting …',onlinePrivacy:'Privacy notice',onlineUnavailable:'Online races are not available here. Open the game on the 4M3 website.',onlineWorking:'One moment …',onlineInvalid:'This is not a valid invitation for this race.',onlineFailed:'The race connection is unavailable or interrupted. Open the latest game version on both devices and try again.',onlineOpenRoom:'A room is still open. You can leave it here.',onlineLinkReady:'Invitation recognized. Choose an animal and confirm to join.',onlinePending:'Another player is still racing or confirming the result.',onlineRoomGone:'This room has ended or no longer exists.',onlineError:'The game server did not respond. Please try again.',onlineLeft:'Left the room.',bestGhost:'Your best-run ghost',ghostMissing:'There is no recording for this best time yet.',firstGhost:'Finish a race to record your ghost.',savedGhost:'New best run saved.',ghostDetails:'The gray ghost replays your best recorded run using the animal you chose then. It cannot block you. Against the computer, place and finish time count. Animals can touch and nudge each other sideways.',record:'Replay',place:'Place',you:'You',cpuShort:'CPU',racing:'Still racing',watch:'Watch',following:'Camera follows',resultView:'Show results',remaining:'to the finish',raceOver:'Everyone has finished',fox:'Fox',hare:'Hare',dog:'Dog',cat:'Cat',wildcat:'Wildcat',deer:'Roe deer',boar:'Wild boar',laps:'Laps',start:'Start',leave:'Quit',gas:'Speed up',brake:'Brake',jump:'Jump',finish:'Finished!',again:'Race again',menu:'Race setup',pause:'Pause',resume:'Resume',settings:'Settings',help:'Help',download:'Download',full:'Fullscreen',exitFull:'Exit fullscreen',share:'Share',close:'Close',lang:'Language',stick:'Joystick',left:'Left',right:'Right',lap:'Lap',speed:'Speed',go:'Go!',tilt:'Steer by tilting',leftHand:'Left-handed: race controls on the left',toTilt:'Tilt',toTouch:'Touch',waiting:'Checking sensor …',fallback:'No motion data. Touch steering is on.',cal:'Recalibrate straight ahead',ready:'Hold your phone where you want straight ahead to be.',sensor:'No sensor readings. You can still steer with the arrows and joystick.',denied:'Motion sensors are unavailable or permission was not granted.',how:'The camera follows your animal. They all have the same speed, acceleration and jump distance. The track guides you through the corners; you control your lane. The outside line is longer. Stars are optional and do not change your time.',input:'Phone: tilt to steer. Use the separate button at the bottom to switch between Touch and Tilt. You can mirror the layout in Settings. In Tilt mode use the pedals. With Touch, push the stick forward to accelerate or back to brake; steer with the stick or arrows. Let go to keep your speed. Swipe left or right on the open track to steer, up to accelerate or down to brake. Hold your finger on the screen to keep that input active or reverse the swipe without lifting. Arrows also show the current tilt direction. Lift to release. Tap the center of the track to jump. The race starts in fullscreen when the browser supports it. Desktop: arrows or WASD and Space to jump.',options:'Choose one to five laps or passes on every course. On point-to-point courses the checkpoint leads straight into the next pass. The clock stops at the final finish.',dl:'Download the HTML file and open it in a browser to play without internet.',dlNow:'Download now',shareHelp:'Copy the link to the forest oval.',copied:'Link copied',quit:'End this race?',cancel:'Back',time:'Time',best:'Best',one:'lap',many:'laps',starWord:'Stars'}
};
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('rennen4m3:tierrennen:'+k))??f;}catch{return f;}};
const save=(k,v)=>{try{localStorage.setItem('rennen4m3:tierrennen:'+k,JSON.stringify(v));}catch{}};
let lang=new URLSearchParams(location.search).get('lang')||read('lang','de');if(!copy[lang])lang='de';
const animalPick=$('animal'),animalIds=new Set([...animalPick.options].map(o=>o.value));
let animalId=read('animal','fox');
if(!animalIds.has(animalId))animalId='fox';
animalPick.value=animalId;
let onlineAnimalId=read('onlineAnimal',animalId);
if(!animalIds.has(onlineAnimalId))onlineAnimalId='fox';
const activeAnimal=()=>variant.value==='online'?onlineAnimalId:animalId;
animalPick.addEventListener('change',()=>{
 if(!R.animalChoices(unlocked,variant.value).includes(animalPick.value))return;
 if(variant.value==='online'){onlineAnimalId=animalPick.value;save('onlineAnimal',onlineAnimalId);}
 else{animalId=animalPick.value;save('animal',animalId);}
 preview.preview(activeAnimal());
});
const courseCopy={
 de:{
  course:'Strecke',nextCourse:'Nächste Strecke',unlock:'Freigeschaltet',locked:'Gesperrt',finishPrevious:'Beende',pointToPoint:'Start bis Ziel',passes:'Durchläufe',pass:'Durchlauf',sound:'Spielgeräusche',
  oval:['Waldoval','Vier Linkskurven, keine Hindernisse.'],
  logs:['Baumstammpfad','Spring über die Stämme oder lauf seitlich vorbei.'],
  pond:['Seeufer','Weiche dem Wasser auf dem trockenen Teil des Weges aus.'],
  ditch:['Grabenrunde','Spring mit Anlauf über Gräben, die den ganzen Weg kreuzen.'],
  ridge:['Höhenpfad','Kurven nach links und rechts, bekannte Hindernisse und ein eigenes Ziel.'],
  ferry:['Floßfähre','Warte am Ufer, spring auf das Floß und lass dich hinüberbringen.'],
  rafts:['Floßsprünge','Spring von jeder Stelle aus. Verfehlst du das Floß, paddelt dein Tier zur letzten sicheren Stelle zurück.'],
  eagle:['Adlerrampe','Lauf die Rampe hoch und spring. Der Adler trägt dich sicher hinüber.'],
  ferryJump:'Floß am Ufer: Jetzt springen!',ferryWait:'Am Ufer aufs Floß warten',ferryRide:'Das Floß bringt dich hinüber',
  raftJump:'Das nächste Floß ist nah: Spring!',raftWait:'Warte, bis das Floß vor dir ist',raftSplash:'Platsch! Dein Tier dreht um.',raftSwim:'Dein Tier paddelt zurück.',raftClimb:'Dein Tier klettert wieder hoch.',raftTurn:'Gleich kannst du erneut springen.',raftAir:'Sprung zum nächsten Floß',raftShore:'Spring ans andere Ufer!',
  eagleJump:'Rampe hochlaufen und oben springen!',eagleCarry:'Der Adler trägt dich hinüber',
  squirrels:['Eichhörnchenwald','Lauf nah an Eichhörnchen vorbei. Sie springen auf deinen Rücken, werfen Nüsse auf vorauslaufende Gegner und hüpfen wieder ab.'],
  squirrelNear:'Lauf dicht am Eichhörnchen vorbei!',squirrelRide:'Eichhörnchen reitet mit!',squirrelOff:'Das Eichhörnchen hüpft ab',squirrelToss:'Nuss unterwegs!',nutAua:'Aua!',nutStop:'Lass das!',
  unlockedAnimal:'Neues Tier',animalTrial:'Im Zeitrennen und gegen den Computer schaltest du Tiere frei. Online sind sie alle sofort wählbar.',
  warningLog:'Baumstamm: Springen oder ausweichen',warningPond:'Wasser: auf der trockenen Spur bleiben',warningDitch:'Graben: mit Anlauf springen',
  hitLog:'Gestrauchelt!',hitWater:'Platsch! Das Wasser bremst.',
  courseHelp:'Sobald du ins Ziel kommst, schaltest du die nächste Strecke frei. Baumstämme und Wasser bremsen dich, aber dein Tier läuft weiter. Bestzeiten und Geister bleiben pro Strecke und Rundenzahl getrennt.'
 },
 en:{
  course:'Course',nextCourse:'Next course',unlock:'Unlocked',locked:'Locked',finishPrevious:'Finish',pointToPoint:'Start to finish',passes:'Passes',pass:'Pass',sound:'Race sounds',
  oval:['Forest Oval','Four left turns, no obstacles.'],
  logs:['Timber Trail','Jump over logs or run around them.'],
  pond:['Lakeside','Stay on the dry side of the trail to avoid the water.'],
  ditch:['Ditch Circuit','Build up speed and jump the ditches that cross the whole trail.'],
  ridge:['Ridge Run','Left and right turns, familiar obstacles, and a separate finish.'],
  ferry:['Raft Ferry','Wait at the bank, jump onto the raft and ride to the other side.'],
  rafts:['Raft Hops','Jump from anywhere on the raft. If you miss, your animal paddles back to the last safe spot.'],
  eagle:['Eagle Ramp','Run up the ramp and jump. The eagle carries you safely across.'],
  ferryJump:'Raft at the bank: jump now!',ferryWait:'Wait for the raft at the bank',ferryRide:'The raft takes you across',
  raftJump:'The next raft is close: jump!',raftWait:'Wait until the next raft is in front',raftSplash:'Splash! Your animal turns around.',raftSwim:'Your animal paddles back.',raftClimb:'Your animal climbs back up.',raftTurn:'Get ready to jump again.',raftAir:'Jumping to the next raft',raftShore:'Jump to the far bank!',
  eagleJump:'Run up the ramp and jump at the top!',eagleCarry:'The eagle carries you across',
  squirrels:['Squirrel Woods','Run close to a squirrel. It rides on your back, tosses nuts at racers ahead, then hops back off.'],
  squirrelNear:'Run close to the squirrel!',squirrelRide:'A squirrel is riding along!',squirrelOff:'The squirrel hops off',squirrelToss:'Nut incoming!',nutAua:'Ouch!',nutStop:'Cut it out!',
  unlockedAnimal:'New animal',animalTrial:'Unlock animals in Time Trial and CPU races. All animals are available online.',
  warningLog:'Log: jump or steer around it',warningPond:'Water: stay on the dry side',warningDitch:'Ditch: jump with a run-up',
  hitLog:'You stumbled!',hitWater:'Splash! Water slows you down.',
  courseHelp:'Finish a course to unlock the next one. Logs and water slow you down, but your animal keeps going. Best times and ghosts are separate for each course and lap count.'
 }
};
for(const id of ['de','en'])Object.assign(copy[id],courseCopy[id],id==='de'?
 {intro:'Neun Strecken. Alle Tiere sind gleich schnell.',shareHelp:'Kopiere den Link zum Tierrennen.'}:
 {intro:'Nine courses. All animals are equally fast.',shareHelp:'Copy the link to Animal Race.'});
const coursePick=$('course'),countPick=$('count');
let unlocked=Math.min(R.courses.length,Math.max(1,Math.trunc(Number(read('unlocked',1)))||1));
let chosen=read('course','oval');
if(R.course(chosen).level>unlocked||!R.courses.some(c=>c.id===chosen))chosen='oval';
let chosenLaps=R.lapCount(read('laps',1),'oval'),unlockedNow=null,animalUnlockedNow=null;
const bestKey=(id,laps)=>id==='oval'?'best'+laps:'best:'+id+(id==='rafts'?':v4':'')+':'+laps;
const titleOf=id=>copy[lang][R.course(id).id][0];
const G=window.TierGhost,variant=$('variant');
function storage(){try{return window.localStorage;}catch{return null;}}
let runoutAt=null;
let raceMode='trial',pack=[],localIndex=0,ghost=null,recorder=null,savedGhost=false,watchIndex=-1,standingsKey='',watchOptionsKey='',nextProgress=0;
const standingNodes=new Map();
// The race stays playable if an optional effect script could not load.
const raceSound=typeof RaceSound==='undefined'?{arm(){},play(){},setEnabled(){}}:RaceSound.create();
const effects=window.TierEffects?.create(R,raceSound,$('tier-confetti'),matchMedia('(prefers-reduced-motion: reduce)'))??
 {reset(){},countdown(){},go(){},step(){},finish(){}};
let soundEnabled=read('sound',true)===true;
raceSound.setEnabled(soundEnabled);
for(const event of ['pointerdown','keydown','click'])document.addEventListener(event,e=>{
 if(soundEnabled&&e.isTrusted&&(e.type==='keydown'||e.target?.closest?.('button,input,[data-input],#stick')))raceSound.arm();
},true);
const initialMode=read('mode','trial');
let online=null,invite=null,lobbyBusy=false,lobbyError='',qrValue='',onlineHadStart=false,lobbyCopyUntil=0;
if(!offline&&window.TierOnline){
 online=window.TierOnline.create({
  onStart(view){
   onlineHadStart=true;lobbyError='';
   if($('onlineLobby').open)$('onlineLobby').close();
   beginRace('online',view.racers,view.index,view.countdown||3);
  },
  onClosed(){onlineHadStart=false;},
  onError(code){lobbyError=mapOnlineError(code);if($('onlineLobby').open)syncLobby();}
 });
 if(!online.available())online=null;
}
if(online)invite=online.readInvite();
$('onlineOption').disabled=!online;$('onlineOption').hidden=!online;
variant.value=invite?'online':initialMode==='cpu'?'cpu':online&&initialMode==='online'?'online':'trial';
const mobile=matchMedia('(pointer: coarse)').matches;
let g=R.create(chosenLaps,chosen),phase='setup',modal=false,modalKind='',lastFocus=null,prior=0,countdown=0,go=0,shownLap=1,input=new Map(),keys=new Set(),leftHand=!!read('leftHand',false),wantTilt=!!read('tilt',mobile),tilt=false,tiltTry=0,tiltPending=false,tiltNote=0,beta=null,gamma=null,zero=null,tiltOK=false,smoothed=0,frame=0,lastPaint=0,jumpQueued=false,fieldGesture=null,heldDirection=null,tiltArrow=null,arrowKey='';
const t=k=>copy[lang][k],time=n=>{let hundredths=Math.floor(n*100+.00001);return Math.floor(hundredths/6000)+':'+String(Math.floor(hundredths/100)%60).padStart(2,'0')+(lang==='de'?',':'.')+String(hundredths%100).padStart(2,'0');};
const labels={leave:'leave',pause:'pause',help:'help',settings:'settings',download:'download',full:'full',exitFull:'exitFull',share:'share',close:'close',lang:'lang',stick:'stick'};
const icons={settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/><circle cx="12" cy="12" r="8"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',full:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m9 10 6-3m-6 7 6 3"/>'};
for(const [id,path] of Object.entries(icons))$(id).innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>';
function translate(){
 document.documentElement.lang=lang;document.title=t('name')+' · 4M3';$('lang').value=lang;$('name').textContent=t('name');$('crumb').textContent=t('crumb');
 document.querySelectorAll('[data-t]').forEach(e=>e.textContent=t(e.dataset.t));
 for(const [id,k] of Object.entries(labels)){$(id).setAttribute('aria-label',t(k));if(id!=='lang'&&id!=='stick')$(id).title=t(k);}
 for(const key of ['left','right'])document.querySelector('[data-input='+key+']').setAttribute('aria-label',t(key));
 if(!offline){$('crumb').href='./?lang='+lang;$('home').href=base+'?lang='+lang;}
 if(phase==='done'){standingsKey='';watchOptionsKey='';updateStandings();syncSpectator();syncOnlineResult();}setupInfo();updateUnlock();syncOnlineRoute(online?.view());if($('onlineLobby').open)syncLobby();
 modeUI();fullUI();status();
}
function resetInput(){jumpQueued=false;tiltArrow=null;clearFieldGesture();renderDriveArrows();keys.clear();for(const id of input.keys()){let e=input.get(id).el;try{if(e.hasPointerCapture(id))e.releasePointerCapture(id);}catch{}}input.clear();document.querySelectorAll('.control.on').forEach(e=>e.classList.remove('on'));$('stick').firstElementChild.style.transform='';}
function phaseTo(v){phase=v;if(v!=='done')clearSpectating();if(v==='setup'||v==='done'){++tiltTry;tiltPending=false;$('steerHint').hidden=true;}const racing=v==='count'||v==='run';$('top').classList.toggle('during',racing);$('brand').hidden=racing;$('leave').hidden=!racing;$('pause').hidden=!racing||raceMode==='online';$('hud').hidden=!racing;$('speed').hidden=!racing;$('controls').hidden=!racing;$('setup').hidden=v!=='setup';$('result').hidden=v!=='done';$('toast').hidden=true;$('dockStart').hidden=v!=='setup';$('again').textContent=t(raceMode==='online'?'onlineAgain':'again');$('menu').textContent=t(raceMode==='online'?'leaveRoom':'menu');$('again').disabled=false;$('again').hidden=false;$('onlineRaceStatus').hidden=raceMode!=='online';syncOnlineRoute(online?.view());modeUI();status();}
function setupInfo(){
 const allowed=R.animalChoices(unlocked,variant.value);
 if(variant.value!=='online'&&!allowed.includes(animalId))animalId='fox';
 for(const option of animalPick.options){
  const id=option.value;option.disabled=!allowed.includes(id);
  option.textContent=t(id)+(option.disabled?' · '+t('finishPrevious')+' '+R.courses[R.animalUnlock[id]-2].level:'');
 }
 animalPick.value=activeAnimal();preview.preview(activeAnimal());
 coursePick.replaceChildren(...R.courses.map(c=>{
  const option=document.createElement('option');
  option.value=c.id;option.disabled=c.level>unlocked;
  option.textContent=c.level+'. '+titleOf(c.id)+(option.disabled?' · '+t('locked'):'');
  return option;
 }));
 coursePick.value=chosen;
 const c=R.course(chosen),next=R.courses[unlocked];
 $('courseHint').textContent=t(c.id)[1]+(next?' '+t('finishPrevious')+' „'+titleOf(R.courses[unlocked-1].id)+'“ → '+titleOf(next.id)+'.':'');
 const laps=R.lapCount(chosenLaps,chosen);countPick.value=String(laps);$('lapCountLabel').textContent=t(c.open?'passes':'laps');
 const record=G?.load(storage(),laps,undefined,chosen),best=read(bestKey(chosen,laps),Infinity);
 const note=$('bestInfo');note.hidden=variant.value!=='trial';
 if(!note.hidden)note.textContent=(Number.isFinite(best)?t('best')+': '+time(best)+' · ':'')+
 (record?t('bestGhost')+': '+t(record.animal)+' ('+time(record.time)+')':Number.isFinite(best)?t('ghostMissing'):t('firstGhost'));
}
function beginRace(mode,states,index=0,seconds=3){
 effects.reset();runoutAt=null;resetInput();unlockedNow=null;animalUnlockedNow=null;updateUnlock();standingsKey='';watchOptionsKey='';standingNodes.clear();$('standings').replaceChildren();raceMode=mode;pack=states;localIndex=index;g=pack[index];shownLap=1;go=0;countdown=seconds;savedGhost=false;
 ghost=mode==='trial'?(G?.load(storage(),g.laps,undefined,g.course)||null):null;
 recorder=mode==='trial'?G?.create(g.laps,animalId,g.course):null;
 if(recorder)G.record(recorder,g);
 phaseTo('count');$('toast').textContent=String(Math.ceil(countdown));$('toast').hidden=false;
 if(wantTilt)enableTilt(false);enterFull();
}
function start(){
 if(soundEnabled)raceSound.arm();
 if(phase!=='setup'&&phase!=='done')return;
 if(phase==='done'&&raceMode==='online'){
  if(online?.view()?.canStart){enterFull();online.start();}
  return;
 }
 const mode=variant.value;
 if(mode==='online'||online?.view()){showLobby();return;}
 const laps=countPick.value;
 if(R.course(chosen).level>unlocked||!R.animalChoices(unlocked,mode).includes(animalId))return;
 if(mode==='cpu'){
  const choices=[...animalIds],i=choices.indexOf(animalId);
  beginRace('cpu',R.createGrid(laps,[animalId,...[1,3,5].map(k=>choices[(i+k)%choices.length])],chosen));
 }else beginRace('trial',[Object.assign(R.create(laps,chosen),{animal:animalId})]);
}
function status(){
 const l=Math.min(g.laps,1+Math.floor(g.s/R.total));
 const open=R.course(g.course).open,p=R.raceProgress(g).percent;
 $('lap').dataset.short=open&&g.laps===1?p+' %':l+'/'+g.laps;
 $('lap').textContent=open?(g.laps===1?p+' %':l+'/'+g.laps+' · '+p+' %'):t('lap')+' '+l+'/'+g.laps;
 const hint=$('obstacleHint'),near=phase==='run'&&R.upcoming(g,0,19).find(h=>h.at>=g.s-.3&&!g.strikes?.has(h.key));
 const special=phase==='run'&&R.featureHint(g),squirrel=phase==='run'&&R.squirrelHint(g);
 const msg=phase==='run'&&g.impact>0?t(g.hit==='nut'?(g.impact>R.nutImpact-.65?'nutAua':'nutStop'):g.hit==='log'?'hitLog':special.startsWith('raft')&&g.recoveryTime!=null?special:'hitWater'):
  special?t(special):near?t(near.kind==='log'?'warningLog':near.kind==='pond'?'warningPond':'warningDitch'):squirrel?t(squirrel):'';
 if(hint.textContent!==msg)hint.textContent=msg;hint.hidden=!msg;hint.dataset.hit=String(g.impact>0);
 $('timer').textContent=time(g.time);$('stars').textContent='★ '+g.stars;$('stars').hidden=raceMode!=='trial';
 const place=$('place');place.hidden=raceMode==='trial';if(!place.hidden){place.textContent=(R.ordered(pack).indexOf(localIndex)+1)+'/'+pack.length;place.title=t('place');}
 $('speed').textContent=t('speed')+' '+Math.round(g.speed/R.maxSpeed*100)+' %';
}
function stillRunning(index){const r=pack[index];return index!==localIndex&&r&&!r.done&&!r.left;}
function progressText(r){
 const x=R.raceProgress(r);return x.percent+' % · '+x.left+' m '+t('remaining');
}
function racerName(index){
 const r=pack[index];return (r?.animal?t(r.animal):'–')+' ('+(index===localIndex?t('you'):t(raceMode==='cpu'?'cpuShort':'online'))+')';
}
function clearSpectating(){
 watchIndex=-1;$('spectator').hidden=true;
}
function syncSpectator(focus=false){
 if(watchIndex<0)return;
 const active=R.ordered(pack).filter(stillRunning);
 if(!active.includes(watchIndex))watchIndex=active[0]??-1;
 if(watchIndex<0){showResults(focus||$('spectator').contains(document.activeElement));return;}
 const choose=$('watchTarget'),key=lang+':'+active.join(',');
 if(key!==watchOptionsKey){
  choose.replaceChildren();
  for(const index of active){const o=document.createElement('option');o.value=String(index);o.textContent=racerName(index);choose.append(o);}
  watchOptionsKey=key;
 }
 if(choose.value!==String(watchIndex))choose.value=String(watchIndex);
 const msg=$('watchProgress'),text=progressText(pack[watchIndex]);if(msg.textContent!==text)msg.textContent=text;
 $('spectator').hidden=false;$('result').hidden=true;
 if(focus)choose.focus();
}
function showResults(focus=true){
 clearSpectating();$('result').hidden=false;updateStandings();
 if(focus){const button=[...standingNodes.values()].map(x=>x.button).find(x=>!x.hidden);(button||$('again')).focus();}
}
function watchRacer(index){
 if(phase!=='done'||!stillRunning(index))return;
 watchIndex=index;syncSpectator(true);enterFull();
}
function updateStandings(){
 const order=$('standings');order.hidden=raceMode==='trial';
 let msg=titleOf(g.course)+' · '+t('time')+': '+time(g.time)+' · '+(R.course(g.course).open?(g.laps===1?t('pointToPoint'):g.laps+' '+t('passes')):g.laps+' '+t(g.laps===1?'one':'many'));
 if(raceMode==='trial')msg+=' · '+t('starWord')+': '+g.stars+' / '+(g.laps*R.stars.length)+' · '+t('best')+': '+time(read(bestKey(g.course,g.laps),g.time))+(savedGhost?' · '+t('savedGhost'):'');
 else{
  const entries=R.ordered(pack),key=entries.join(',');
  msg+=' · '+t('place')+' '+(entries.indexOf(localIndex)+1)+'/'+pack.length;
  if(!entries.some(stillRunning))msg+=' · '+t('raceOver');
  for(const index of entries){
   let row=standingNodes.get(index);
   if(!row){
    const li=document.createElement('li'),labels=document.createElement('span'),name=document.createElement('span'),status=document.createElement('span'),button=document.createElement('button');
    li.dataset.index=String(index);labels.className='racerLabels';status.className='racerStatus';button.type='button';button.className='raceWatch';button.onclick=()=>watchRacer(index);
    labels.append(name,status);li.append(labels,button);row={li,name,status,button};standingNodes.set(index,row);
   }
   const racer=pack[index],name=racerName(index),line=racer.done?time(racer.time):progressText(racer);
   if(row.name.textContent!==name)row.name.textContent=name;
   if(row.status.textContent!==line)row.status.textContent=line;
   if(row.button.textContent!==t('watch'))row.button.textContent=t('watch');
   row.button.setAttribute('aria-label',t('watch')+': '+name);
   const hide=!stillRunning(index);
   if(hide&&document.activeElement===row.button)$('again').focus();
   row.button.hidden=hide;
  }
  if(key!==standingsKey){
   // Move only changed rows, leaving a focused button alone when order stays stable.
   for(let p=0;p<entries.length;p++){const row=standingNodes.get(entries[p]).li;if(order.children[p]!==row)order.insertBefore(row,order.children[p]||null);}
   standingsKey=key;
  }
 }
 if($('resultText').textContent!==msg)$('resultText').textContent=msg;
}
$('watchTarget').onchange=()=>{const index=Number($('watchTarget').value);if(stillRunning(index)){watchIndex=index;syncSpectator();}};
$('watchResults').onclick=()=>showResults();
function updateUnlock(){
 const badge=$('unlockNote');badge.hidden=phase!=='done'||!unlockedNow;
 $('nextCourse').hidden=phase!=='done'||!unlockedNow||raceMode==='online';
 if(unlockedNow)badge.textContent=t('unlock')+': '+titleOf(unlockedNow)+(animalUnlockedNow?' · '+t('unlockedAnimal')+': '+t(animalUnlockedNow):'');
}
function finishAfterLine(){
 if(runoutAt===null){runoutAt=frame;resetInput();$('toast').hidden=true;}
 return matchMedia('(prefers-reduced-motion: reduce)').matches||frame-runoutAt>=R.finishRunoutTime;
}
function finished(){
 const won=raceMode==='trial'||R.ordered(pack)[0]===localIndex;
 if(raceMode==='trial'){
  const key=bestKey(g.course,g.laps);
  if(g.time<read(key,Infinity))save(key,g.time);
  if(recorder&&(!ghost||g.time<ghost.time))savedGhost=G.save(storage(),recorder,g.time);
 }
 const value=raceMode==='online'?unlocked:R.nextUnlock(unlocked,g.course);
 if(value>unlocked){animalUnlockedNow=R.animals.find(a=>R.animalUnlock[a]===value);unlocked=value;save('unlocked',value);unlockedNow=R.courses[value-1].id;}
 resetInput();phaseTo('done');nextProgress=0;updateStandings();updateUnlock();effects.finish(won);$('again').focus();
}
function mapOnlineError(code){
 if(['direct_lost','direct_unavailable','peer_timeout','clock_unreliable'].includes(code))return 'onlineFailed';
 if(['invalid_invite','invalid_join_key'].includes(code))return 'onlineInvalid';
 if(['room_gone','game_not_found','unknown_game','room_full'].includes(code))return 'onlineRoomGone';
 if(code==='room_already_open')return 'onlineOpenRoom';
 return 'onlineError';
}
function syncOnlineRoute(view){
 const badge=$('onlineRoute'),visible=raceMode==='online'&&['count','run'].includes(phase)&&!!view;
 badge.hidden=!visible;
 if(!visible)return;
 const name=t(view.connection==='direct'?'onlineDirect':view.connection==='live'?'onlineLive':'onlineRecover');
 if(badge.textContent!==name)badge.textContent=name;
}
function syncOnlineResult(){
 if(raceMode!=='online'||phase!=='done')return;
 const view=online?.view(),host=view?.seat===1,done=view?.phase==='done';
 $('again').hidden=!host;$('again').disabled=!view?.canStart;
 const note=$('onlineRaceStatus');note.hidden=!!(host&&view.canStart);
 const msg=t(view?.phase==='closed'||!view?lobbyError||'onlineFailed':done&&!host?'onlineWaitNext':'onlinePending');
 if(note.textContent!==msg)note.textContent=msg;
}
function showLobby(){
 if(!online)return;
 if(!$('onlineLobby').open){$('onlineAnimal').value=onlineAnimalId;$('onlineLobby').showModal();}
 syncLobby();
}
function syncLobby(){
 const v=online?.view(),info=$('roomCourse'),id=v?.course??invite?.rules[2]??(invite?'oval':chosen);
 info.hidden=false;info.textContent=t('course')+': '+titleOf(id);
 const consent=$('onlineConsent').checked,room=!!v,saved=online?.hasSaved();
 $('onlineIntro').hidden=room||saved;
 $('onlineRoomActions').hidden=!room;
 $('onlineOldRoom').hidden=room||!saved;
 $('onlinePasteLabel').hidden=!!invite;
 $('onlineCreate').hidden=!!invite;
 $('onlineCreate').disabled=!consent||lobbyBusy;
 $('onlineJoin').disabled=!consent||lobbyBusy;
 $('onlineStart').hidden=v?.seat!==1;
 $('onlineStart').disabled=lobbyBusy||!v?.canStart;
 $('onlineInviteArea').hidden=!v?.invite;
 $('onlineLeave').disabled=lobbyBusy;
 $('onlineDiscard').disabled=lobbyBusy;
 $('onlinePrivacy').href=online?.privacyUrl(lang)||'#';
 if(v?.invite&&$('onlineInviteLink').value!==v.invite){$('onlineInviteLink').value=v.invite;qrValue='';$('onlineQr').hidden=true;}
 $('onlineQrToggle').hidden=!window.VierQr;
 $('onlineQrToggle').textContent=t($('onlineQr').hidden?'showQr':'hideQr');
 const message=t(lobbyError|| (Date.now()<lobbyCopyUntil?'copied':lobbyBusy?'onlineWorking':v?.phase==='closed'?'onlineFailed':v?.connected&&v.peerAnimal?'onlineReady':v?.waitingForPeer?'onlineWaiting':v?'onlineConnecting':saved?'onlineOpenRoom':invite?'onlineLinkReady':''))||'';
 const route=!lobbyError&&v?.connected&&v.peerAnimal?
  (v.connection==='direct'?t('onlineDirect'):v.connection==='live'?t('onlineLive'):''):'';
 const statusText=route?message+' '+route+'.':message;
 if($('onlineStatus').textContent!==statusText)$('onlineStatus').textContent=statusText;
}
async function enterOnline(kind){
 if(!online||lobbyBusy||!$('onlineConsent').checked)return;
 lobbyError='';
 if(kind==='join'&&!invite){invite=online.parseInvite($('onlinePaste').value.trim());if(!invite){lobbyError='onlineInvalid';syncLobby();return;}}
 onlineAnimalId=$('onlineAnimal').value;save('onlineAnimal',onlineAnimalId);setupInfo();
 lobbyBusy=true;syncLobby();
 try{
  if(kind==='create'&&R.course(chosen).level<=unlocked)await online.createRoom({animal:onlineAnimalId,laps:Number(countPick.value),course:chosen,stun:$('onlineStun').checked});
  else if(kind==='join')await online.joinRoom(invite,{animal:onlineAnimalId,stun:$('onlineStun').checked});
  invite=null;
 }catch(e){lobbyError=mapOnlineError(e.code||e.message);}
 finally{lobbyBusy=false;syncLobby();}
}
async function leaveOnline(){
 if(!online||lobbyBusy)return;
 lobbyBusy=true;lobbyError='';syncLobby();
 try{if(!await online.close({discard:true}))lobbyError='onlineError';}
 catch{lobbyError='onlineError';}
 finally{
  lobbyBusy=false;invite=null;lobbyCopyUntil=0;$('onlineConsent').checked=false;$('onlineStun').checked=false;$('onlinePaste').value='';
  $('onlineInviteLink').value='';$('onlineQr').hidden=true;qrValue='';
  if(raceMode==='online'){
   raceMode='trial';g=R.create(chosenLaps,chosen);pack=[];phaseTo('setup');setupInfo();
  }
  if($('onlineLobby').open)$('onlineLobby').close();
 }
}
function drawInviteQr(value){
 if(qrValue===value)return true;
 const table=window.VierQr?.matrix(value);if(!table)return false;
 const canvas=$('onlineQrImage'),q=4,k=4,n=table.length+2*q;
 canvas.width=canvas.height=n*k;const c=canvas.getContext('2d');
 c.fillStyle='#fff';c.fillRect(0,0,n*k,n*k);c.fillStyle='#131b15';
 table.forEach((row,y)=>row.forEach((value,x)=>{if(value)c.fillRect((x+q)*k,(y+q)*k,k,k);}));
 qrValue=value;return true;
}
$('onlineConsent').onchange=syncLobby;
$('onlineCreate').onclick=()=>enterOnline('create');
$('onlineJoin').onclick=()=>enterOnline('join');
$('onlineStart').onclick=()=>{if(online?.view()?.canStart){enterFull();online.start();}};
$('onlineClose').onclick=()=>$('onlineLobby').close();
$('onlineLeave').onclick=$('onlineDiscard').onclick=leaveOnline;
$('onlineInviteCopy').onclick=async()=>{
 const field=$('onlineInviteLink');if(!field.value)return;
 try{await navigator.clipboard.writeText(field.value);lobbyCopyUntil=Date.now()+2400;syncLobby();}
 catch{field.focus();field.select();}
};
$('onlineQrToggle').onclick=()=>{
 const box=$('onlineQr'),value=$('onlineInviteLink').value;
 if(box.hidden&&!drawInviteQr(value))return;
 box.hidden=!box.hidden;$('onlineQrToggle').textContent=t(box.hidden?'showQr':'hideQr');
};
function openModal(kind,el){
 if(modal)return;lastFocus=el;resetInput();modal=true;modalKind=kind;$('modalTitle').textContent=t(kind);const b=$('modalBody');b.replaceChildren();
 const p=txt=>{let e=document.createElement('p');e.textContent=txt;b.append(e);return e;};
 const button=(txt,fn)=>{let e=document.createElement('button');e.textContent=txt;e.onclick=fn;b.append(e);return e;};
 if(kind==='help'){p(t('how'));p(t('input'));p(t('options'));p(t('courseHelp'));p(t('animalTrial'));p(t('ghostDetails'));}
 if(kind==='pause'){p(t('input'));button(t('resume'),()=>{$('modal').close();enterFull();}).className='primary';}
 if(kind==='leave'){p(t('quit'));button(t('leave'),()=>{$('modal').close();if(raceMode==='online'){leaveOnline();return;}g=R.create(chosenLaps,chosen);raceMode='trial';pack=[];ghost=null;recorder=null;phaseTo('setup');setupInfo();$('start').focus();});button(t('cancel'),()=>$('modal').close());}
 if(kind==='settings'){
   const soundLabel=document.createElement('label'),soundBox=document.createElement('input');
   soundBox.type='checkbox';soundBox.id='raceSoundEnabled';soundBox.checked=soundEnabled;
   soundLabel.append(soundBox,document.createTextNode(t('sound')));b.append(soundLabel);
   soundBox.onchange=()=>{soundEnabled=soundBox.checked;save('sound',soundEnabled);raceSound.setEnabled(soundEnabled);
    if(soundEnabled)raceSound.arm();};
   let hand=document.createElement('label'), handBox=document.createElement('input');handBox.type='checkbox';handBox.id='leftHand';handBox.checked=leftHand;hand.append(handBox,document.createTextNode(t('leftHand')));b.append(hand);
   handBox.onchange=()=>{leftHand=handBox.checked;save('leftHand',leftHand);modeUI();};
   let label=document.createElement('label'), box=document.createElement('input');box.type='checkbox';box.checked=wantTilt;label.append(box,document.createTextNode(t('tilt')));b.append(label);const msg=p(t('ready'));
   box.onchange=async()=>{if(box.checked){wantTilt=true;save('tilt',true);const ok=await enableTilt(false);msg.textContent=ok?t('ready'):t('denied');}
    else{disableTilt(true);msg.textContent=t('ready');}};
   button(t('cal'),()=>{zero=beta===null?null:sensorVal();smoothed=0;msg.textContent=beta===null?t('sensor'):t('ready');});
 }
 if(kind==='download'){p(t('dl'));button(t('dlNow'),()=>{const a=document.createElement('a');a.href='download/tierrennen.html';a.download='Tierrennen.html';a.click();});}
 if(kind==='share'){p(t('shareHelp'));const link=document.createElement('input');link.type='text';link.readOnly=true;link.value=base+'tierrennen.html?lang='+lang;link.style.width='100%';b.append(link);const tip=p('');
  button(t('share'),async()=>{try{if(!navigator.clipboard)throw Error();await navigator.clipboard.writeText(link.value);tip.textContent=t('copied');}catch{link.focus();link.select();}});}
 $('modal').showModal();$('close').focus();
}
$('modal').addEventListener('close',()=>{modal=false;modalKind='';if(lastFocus&&!lastFocus.hidden)lastFocus.focus();});
$('close').onclick=()=>$('modal').close();
for(const k of ['pause','leave','settings','help','download','share'])$(k).onclick=()=>openModal(k,$(k));
for(const k of ['start','dockStart','again'])$(k).onclick=start;
$('menu').onclick=()=>{if(raceMode==='online'){openModal('leave',$('menu'));return;}g=R.create(chosenLaps,chosen);raceMode='trial';pack=[];ghost=null;recorder=null;phaseTo('setup');setupInfo();$('start').focus();};
$('download').hidden=offline;$('lang').onchange=()=>{lang=$('lang').value;save('lang',lang);translate();};
coursePick.onchange=()=>{
 const id=coursePick.value;if(R.course(id).level<=unlocked){chosen=id;save('course',id);g=R.create(chosenLaps,id);}setupInfo();
};
$('nextCourse').onclick=()=>{
 if(!unlockedNow||phase!=='done'||raceMode==='online')return;
 chosen=unlockedNow;save('course',chosen);phaseTo('setup');setupInfo();start();
};
countPick.onchange=()=>{chosenLaps=R.lapCount(countPick.value,chosen);save('laps',chosenLaps);setupInfo();};variant.onchange=()=>{save('mode',variant.value);setupInfo();};
let requestingFull=false,lastFullRequest=-Infinity;
function fullUI(){
 const active=!!document.fullscreenElement;
 $('exitFull').hidden=!active;$('full').setAttribute('aria-label',t(active?'exitFull':'full'));$('full').title=t(active?'exitFull':'full');
}
function enterFull(){
 const root=$('app'),now=Date.now();
 if(document.fullscreenElement||requestingFull||now-lastFullRequest<650||
    document.fullscreenEnabled===false||typeof root.requestFullscreen!=='function'||
    window.navigator?.userActivation?.isActive===false)return;
 requestingFull=true;lastFullRequest=now;
 let promise;try{promise=root.requestFullscreen();}catch{requestingFull=false;return;}
 Promise.resolve(promise).catch(()=>{}).finally(()=>{requestingFull=false;fullUI();});
}
$('full').onclick=$('exitFull').onclick=async()=>{
 if(document.fullscreenElement){try{await document.exitFullscreen();}catch{}}
 else{lastFullRequest=-Infinity;enterFull();}
};
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement){resetInput();lastFullRequest=-Infinity;}fullUI();});
function restoreOnRaceInput(e){
 if((phase!=='run'&&phase!=='count')||modal||document.fullscreenElement)return;
 if(e.type==='keydown'){
  const key=e.key.length===1?e.key.toLowerCase():e.key;
  if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,textarea,select')||!(keymap[key]||key===' '))return;
 }else if(!e.target.closest?.('#scene,#controls')||e.target.closest?.('#steerMode'))return;
 enterFull();
}
window.addEventListener('keydown',restoreOnRaceInput,true);
window.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0)restoreOnRaceInput(e);},true);
window.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')restoreOnRaceInput(e);},true);
window.addEventListener('click',restoreOnRaceInput,true);
function sensorVal(){const angle=(screen.orientation?.angle??window.orientation??0)*Math.PI/180;return (gamma||0)*Math.cos(angle)+(beta||0)*Math.sin(angle);}
async function requestTilt(){try{const sensor=window.DeviceOrientationEvent;if(!sensor)return false;if(typeof sensor.requestPermission==='function'&&!tiltOK)tiltOK=(await sensor.requestPermission())==='granted';else tiltOK=true;return tiltOK;}catch{return false;}}
function modeUI(){
 const race=phase==='count'||phase==='run';
 $('controls').dataset.hand=leftHand?'left':'right';
 $('steerSwitch').hidden=!race||!(mobile||wantTilt||tilt||tiltPending);
 $('steerMode').textContent=t((tilt||tiltPending)?'toTouch':'toTilt');
 $('steerMode').setAttribute('aria-pressed',String(tilt));
 $('steerMode').setAttribute('aria-label',t((tilt||tiltPending)?'toTouch':'toTilt'));
 $('touchSteering').hidden=tilt&&mobile;
 $('gas').hidden=$('brake').hidden=mobile&&!tilt;
}
function hint(text){
 const n=++tiltNote;$('steerHint').textContent=text;$('steerHint').hidden=!text;
 if(text)setTimeout(()=>{if(n===tiltNote)$('steerHint').hidden=true;},2800);
}
function disableTilt(remember){
 ++tiltTry;tiltPending=false;tilt=false;zero=null;smoothed=0;resetInput();
 if(remember){wantTilt=false;save('tilt',false);}hint('');modeUI();
}
async function enableTilt(explicit){
 const n=++tiltTry;tiltPending=true;modeUI();
 if(explicit)hint(t('waiting'));
 const allowed=await requestTilt();
 if(n!==tiltTry)return false;
 const seen=allowed&&(beta!==null||await new Promise(resolve=>{
  let timer;function data(e){if(!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;clearTimeout(timer);window.removeEventListener('deviceorientation',data);resolve(true);}
  window.addEventListener('deviceorientation',data,{passive:true});
  timer=setTimeout(()=>{window.removeEventListener('deviceorientation',data);resolve(false);},1250);
 }));
 if(n!==tiltTry)return false;
 tiltPending=false;tilt=seen;zero=seen?sensorVal():null;smoothed=0;
 if(seen){resetInput();if(explicit){wantTilt=true;save('tilt',true);}hint('');}
 else if(explicit)hint(t('fallback'));
 modeUI();return seen;
}
$('steerMode').onclick=()=>{if(tilt||tiltPending)disableTilt(true);else enableTilt(true);};
window.addEventListener('deviceorientation',e=>{if((tilt||tiltPending||wantTilt)&&Number.isFinite(e.beta)&&Number.isFinite(e.gamma)){beta=e.beta;gamma=e.gamma;if(tilt&&zero===null)zero=sensorVal();}},{passive:true});
function orient(){resetInput();zero=null;smoothed=0;fullUI();}
screen.orientation?.addEventListener('change',orient);window.addEventListener('orientationchange',orient);
window.addEventListener('blur',resetInput);document.addEventListener('visibilitychange',()=>{if(document.hidden){resetInput();prior=0;}});
const keymap={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'gas',w:'gas',ArrowDown:'brake',s:'brake'};
window.addEventListener('keydown',e=>{if(phase==='done'&&watchIndex>=0&&!modal&&e.key==='Escape'){e.preventDefault();showResults();return;}let k=e.key.length===1?e.key.toLowerCase():e.key;if((phase!=='run'&&phase!=='count')||modal||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('select,input,textarea')||(k===' '&&e.target.matches('button,a')))return;if(k==='Escape'){openModal(raceMode==='online'?'leave':'pause',$(raceMode==='online'?'leave':'pause'));return;}if(k===' '){e.preventDefault();if(!e.repeat&&phase==='run')jumpQueued=true;}else if(keymap[k]){e.preventDefault();keys.add(k);}});
window.addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));
function stickUpdate(e,state){let b=state.el.getBoundingClientRect(),r=Math.max(16,b.width*.37);let x=(e.clientX-b.left-b.width*.5)/r,y=(e.clientY-b.top-b.height*.5)/r;const v=Math.max(1,Math.hypot(x,y));x/=v;y/=v;state.x=Math.abs(x)>.13?x:0;state.y=Math.abs(y)>.13?y:0;state.el.firstElementChild.style.transform='translate('+x*r+'px,'+y*r+'px)';}
const field=$('scene'),tapRadius=14,tapMax=330,fieldControls=[...document.querySelectorAll('#controls button,#stick')];
const driveArrowPath='M4 12h15m-6-6 6 6-6 6';
function driveArrow(id){
 return '<svg class="driveArrow" data-direction="'+id+'" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="'+driveArrowPath+'"/></svg>';
}
for(const button of document.querySelectorAll('.leftControls .arrow'))button.innerHTML=driveArrow(button.dataset.input);
function renderDriveArrows(){
 const primary=heldDirection||tiltArrow,secondary=heldDirection&&tiltArrow&&heldDirection!==tiltArrow?tiltArrow:null;
 const key=(primary||'')+':'+(secondary||'');if(key===arrowKey)return;
 arrowKey=key;const hint=$('swipeArrow');hint.hidden=!primary;
 hint.innerHTML=primary?driveArrow(primary)+(secondary?driveArrow(secondary):''):'';
}
function setFieldDirection(value){
 if(heldDirection===value)return;
 heldDirection=value;
 if(value==='left'||value==='right')tiltArrow=null;
 renderDriveArrows();
}
function clearFieldGesture(){
 const g=fieldGesture;fieldGesture=null;setFieldDirection(null);
 try{if(g&&field.hasPointerCapture(g.id))field.releasePointerCapture(g.id);}catch{}
}
function fieldRegion(e){
 const b=field.getBoundingClientRect();
 let firstControl=$('controls').getBoundingClientRect().top;
 // A tall joystick can extend above its flex row; reserve space above the actual controls.
 for(const el of fieldControls){const box=el.getBoundingClientRect();if(box.height>0)firstControl=Math.min(firstControl,box.top);}
 const x=e.clientX-b.left,y=e.clientY-b.top,top=firstControl-b.top;
 return {tap:R.inJumpField(x,y,b.width,b.height,top),swipe:R.inSwipeField(x,y,b.width,b.height,top),span:Math.min(b.width,b.height,top)};
}
field.addEventListener('pointerdown',e=>{
 if(phase!=='run'||modal||fieldGesture||(e.pointerType==='mouse'&&e.button!==0))return;
 const region=fieldRegion(e),canSwipe=e.pointerType!=='mouse'&&region.swipe;
 if(!region.tap&&!canSwipe)return;
 fieldGesture={id:e.pointerId,x:e.clientX,y:e.clientY,at:e.timeStamp,tap:region.tap,swipe:canSwipe,span:region.span,turn:{x:e.clientX,y:e.clientY,direction:null}};
 // Keep receiving the held finger even when the swipe crosses a control.
 if(canSwipe)try{field.setPointerCapture(e.pointerId);}catch{}
});
field.addEventListener('pointermove',e=>{
 if(fieldGesture?.id!==e.pointerId)return;
 const start=fieldGesture,dx=e.clientX-start.x,dy=e.clientY-start.y;
 if(Math.hypot(dx,dy)>tapRadius)start.tap=false;
 if(start.swipe){
  const next=R.moveHeldSwipe(start.turn,e.clientX,e.clientY,start.span);
  if(next){start.tap=false;setFieldDirection(next);}
 }
});
field.addEventListener('pointerup',e=>{
 if(fieldGesture?.id!==e.pointerId)return;const start=fieldGesture;clearFieldGesture();
 if(phase!=='run'||modal)return;
 if(start.tap&&fieldRegion(e).tap&&e.timeStamp-start.at<=tapMax&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<=tapRadius)jumpQueued=true;
});
for(const event of ['pointercancel','lostpointercapture'])field.addEventListener(event,e=>{if(fieldGesture?.id===e.pointerId)clearFieldGesture();});
field.addEventListener('pointerleave',e=>{if(fieldGesture?.id===e.pointerId&&!field.hasPointerCapture(e.pointerId))clearFieldGesture();});
$('jump').addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();if(phase==='run'&&!modal)jumpQueued=true;});
$('jump').addEventListener('click',e=>{if(e.detail===0&&phase==='run'&&!modal)jumpQueued=true;});
document.querySelectorAll('[data-input],#stick').forEach(el=>{
 el.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();let state={el,k:el.dataset.input||'stick',x:0,y:0};input.set(e.pointerId,state);el.setPointerCapture(e.pointerId);el.classList.add('on');if(state.k==='stick')stickUpdate(e,state);});
 el.addEventListener('pointermove',e=>{let a=input.get(e.pointerId);if(a&&a.k==='stick')stickUpdate(e,a);});
 function up(e){input.delete(e.pointerId);if(![...input.values()].some(i=>i.el===el)){el.classList.remove('on');if(el.id==='stick')el.firstElementChild.style.transform='';}}
 for(const name of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(name,up);
});
function getInput(dt){
 let l=false,r=false,gas=0,brake=false,sx=0;
 for(const k of keys){let b=keymap[k];if(b==='left')l=true;else if(b==='right')r=true;else if(b==='gas')gas=1;else if(b==='brake')brake=true;}
 for(const a of input.values()){if(a.k==='stick'){sx=a.x;gas=Math.max(gas,-a.y);brake=brake||a.y>.25;}else if(a.k==='left')l=true;else if(a.k==='right')r=true;else if(a.k==='gas')gas=1;else if(a.k==='brake')brake=true;}
 // The touch gesture is a held direction, not a lingering burst on release.
 // Buttons, keyboard and joystick remain available on either axis.
 if(!brake&&gas<=.13){
  if(heldDirection==='gas')gas=1;else if(heldDirection==='brake')brake=true;
 }
 if(!l&&!r&&Math.abs(sx)<=.13){
  if(heldDirection==='left')sx=-1;else if(heldDirection==='right')sx=1;
 }
 const raw=tilt&&zero!==null?(sensorVal()-zero):0, target=Math.abs(raw)>4?Math.sign(raw)*Math.min(1,(Math.abs(raw)-4)/19):0;
 smoothed+=(target-smoothed)*Math.min(1,dt*11);
 const steering=l||r?Number(r)-Number(l):sx||smoothed;
 const tiltSteering=tilt&&!l&&!r&&!sx;
 tiltArrow=tiltSteering&&Math.abs(steering)>.10?(steering<0?'left':'right'):null;
 renderDriveArrows();
 const jump=jumpQueued;jumpQueued=false;return{steer:steering,gas,brake,jump};
}
function tick(now){
 const dt=prior?Math.min((now-prior)*.001,.075):0;prior=now;
 let steer=0;if(!modal&&!document.hidden)frame+=dt;
 if(online?.view()){
  const playing=raceMode==='online'&&phase==='run'&&!modal&&!document.hidden&&!g.done;
  const input=playing?getInput(dt):{};if(playing)steer=input.steer;
  const view=online.tick(document.hidden?0:dt,input);syncOnlineRoute(view);
  if($('onlineLobby').open&&now>=nextProgress){syncLobby();nextProgress=now+180;}
  if(raceMode==='online'&&view?.racers){
   pack=view.racers;localIndex=view.index;g=pack[localIndex];
   if(phase==='count'&&view.phase==='count'){
    $('toast').textContent=String(view.countdown||1);$('toast').hidden=false;effects.countdown(view.countdown||1);
   }else if(phase==='count'&&view.phase==='run'){phase='run';go=.65;$('toast').textContent=t('go');effects.go(g);}
   if(phase==='run'){
    $('jump').classList.toggle('airborne',g.jumpTime>0);
    if(go>0){go-=dt;if(go<=0)$('toast').hidden=true;}
    if(g.done&&finishAfterLine()){finished();syncOnlineResult();}
   }
   if(phase==='done'&&(now>=nextProgress||view.phase==='closed'&&watchIndex>=0)){
    if(view.phase==='closed'&&watchIndex>=0)showResults(false);
    updateStandings();syncSpectator();syncOnlineResult();nextProgress=now+180;
   }
  }
  if(raceMode==='online'&&view?.phase==='closed'&&phase!=='done'&&onlineHadStart){
   onlineHadStart=false;resetInput();raceMode='trial';g=R.create(chosenLaps,chosen);pack=[];phaseTo('setup');showLobby();
  }
 }
 if(raceMode!=='online'&&!modal&&!document.hidden&&phase==='count'){countdown-=dt;if(countdown>0){$('toast').textContent=Math.ceil(countdown);$('toast').hidden=false;effects.countdown(Math.ceil(countdown));}else{phase='run';go=.65;$('toast').textContent=t('go');effects.go(g);}}
 else if(raceMode!=='online'&&!modal&&!document.hidden&&phase==='run'){let v=getInput(dt);steer=v.steer;
 if(raceMode==='cpu')R.stepPack(pack,dt,pack.map((r,i)=>i===localIndex?v:R.botInput(r,pack,i)));
 else{R.step(g,dt,v);if(recorder)G.record(recorder,g);}
 $('jump').classList.toggle('airborne',g.jumpTime>0);let lap=1+Math.floor(g.s/R.total);if(!g.done&&lap>shownLap){shownLap=lap;go=1.1;$('toast').textContent=t(R.course(g.course).open?'pass':'lap')+' '+lap+'/'+g.laps;$('toast').hidden=false;}if(go>0){go-=dt;if(go<=0)$('toast').hidden=true;}if(g.done&&finishAfterLine())finished();}
 if(phase==='done'&&raceMode==='cpu'&&!document.hidden&&pack.some((_,i)=>stillRunning(i))){
  R.stepPack(pack,dt,pack.map((r,i)=>R.botInput(r,pack,i)));
  if(now>=nextProgress||!pack.some((_,i)=>stillRunning(i))){updateStandings();syncSpectator();nextProgress=now+180;}
 }
 if(phase!=='run')$('obstacleHint').hidden=true;
 else if(!modal&&!document.hidden)effects.step(g);
 if(now-lastPaint>29){const replay=raceMode==='trial'&&ghost&&(phase==='run'||phase==='count')?G.at(ghost,g.time):null;
 const focusIndex=phase==='done'&&watchIndex>=0?watchIndex:localIndex,camera=phase==='done'&&watchIndex>=0?pack[focusIndex]:g;
 const rivals=phase==='run'||phase==='count'||watchIndex>=0?(raceMode!=='trial'?pack.filter((_,i)=>i!==focusIndex):replay?[{...replay,ghost:true}]:[]):[];
 const drawn=camera===g&&runoutAt!==null&&!matchMedia('(prefers-reduced-motion: reduce)').matches?
  R.finishView(camera,frame-runoutAt):camera;
 draw(drawn,frame,steer,camera.animal||activeAnimal(),rivals);if(phase==='run')status();lastPaint=now;}
 requestAnimationFrame(tick);
}
if(offline)$('crumb').href=base;translate();phaseTo('setup');if(invite)showLobby();preview.preview(activeAnimal());if(window.ResizeObserver)new ResizeObserver(()=>preview.preview(activeAnimal())).observe($('animalPreview'));requestAnimationFrame(tick);
})();
