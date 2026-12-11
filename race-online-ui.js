/* Hamsterrennen browser adapter. Only confirmed actions enter the relay. */
'use strict';
const HamsterOnlineUI=(()=>{
 const PAGE='https://4m3projects.github.io/rennen-und-springen/hamsterrennen.html';
 const KEY='4m3-hamster-online-run-v2';
 const text={
  online:['Online spielen','Play online'],resume:['Online-Rennen fortsetzen','Resume online race'],
  title:['Online-Rennen','Online race'],setup:['Rennen eröffnen','Create race'],join:['Online beitreten','Join online'],
  seats:['Spielerzahl','Number of players'],name:['Name für dieses Rennen (optional)','Name for this race (optional)'],
  profile:['Eigene 4M3-Spielfigur mitgeben','Share my 4M3 profile picture'],invite:['Einladungslink','Invitation link'],
  copy:['Einladung kopieren','Copy invitation'],copied:['Link kopiert.','Link copied.'],
  send:['Einladung teilen','Share invitation'],paste:['Einladung einfügen','Paste invitation'],options:['Strecke und Schwierigkeit legst du vorher auf der Spielseite fest.','Pick the course and difficulty on the game page first.'],
  notice:['Ihr lauft gleichzeitig, jede Person auf ihrem Gerät. Ein Konto ist nicht nötig. Name und gewählte Profilfigur sehen nur Mitspielende; beides wird verschlüsselt übertragen. Teilt die Einladung nur mit der Gruppe.','Everyone races at the same time on their own device. You do not need an account. Only the other players see your name and selected character; both are encrypted. Share the invitation only with your group.'],
  directNote:['Im Rennen zu zweit versuchen die Geräte eine Direktverbindung. Dabei können Mitspielende die technischen Netzwerkadressen der Gegenseite erfahren. Gelingt sie nicht, läuft das Rennen weiter über Game4M3.','In two-player races, your devices try to connect directly. Other players may see your device’s network addresses. If a direct connection fails, the race continues over Game4M3.'],
  privacy:['Datenschutzhinweis zu Game4M3','Game4M3 privacy notice'],
  stunChoice:['Kostenlose Verbindungshilfe (Cloudflare STUN) nutzen','Use free connection assistance (Cloudflare STUN)'],
  stunInfo:['Optional für zwei Geräte in unterschiedlichen Netzen. Cloudflare erhält beim Verbindungsaufbau deine IP-Adresse und technische Verbindungsdaten, aber keine Rennbewegungen. Ohne Häkchen wird Cloudflare dafür nicht kontaktiert.','Optional for two devices on different networks. Cloudflare receives your IP address and technical connection data during setup, but no race movement. Leave this unchecked to avoid contacting Cloudflare for this purpose.'],
  directStatus:['Direkt verbunden','Direct connection'],
  liveStatus:['Schneller Serverkanal','Fast server connection'],
  connectingStatus:['Direktverbindung wird gesucht','Trying a direct connection'],
  fallbackStatus:['Server-Zwischenstände','Server progress updates'],
  fair:['Alle laufen mit gleich schnellen Hamstern. Nutzt die automatische Gerätezeit. Zwischenstände können ein paar Sekunden verzögert sein.','All hamsters run at the same speed. Use automatic device time. Progress can be a few seconds behind.'],
  waiting:['Warte auf die anderen …','Waiting for the others …'],
  start:['Rennen starten','Start race'],startEarly:['Jetzt starten','Start now'],earlyHint:['Ihr könnt ab zwei Personen starten. Freie Plätze werden geschlossen.','You can start with two or more players. Empty seats are closed.'],
  startFailed:['Der Start wurde nicht bestätigt. Versuch es noch einmal.','The start was not confirmed. Try again.'],
  earlyWaiting:['Plätze geschlossen. Warte auf die teilnehmenden Geräte …','Seats closed. Waiting for the participating devices…'],
  allowWatch:['Zuschauen erlauben','Allow spectators'],watchCreate:['Zuschauerlink erzeugen','Create spectator link'],
  watchTitle:['Zuschauerlink','Spectator link'],watchCopy:['Link kopieren','Copy link'],watchNote:['Wer den Link erhält, kann das Rennen leicht verzögert verfolgen, aber nicht mitspielen. Namen und Profilbilder werden nicht gezeigt. Der Link bleibt bis zum Schließen oder Ablauf des Raums gültig.','People with the link can watch the race with a slight delay, but cannot take part. Names and profile pictures are not shown. The link stays valid until the room closes or expires.'],
  watchShare:['Teile den Zuschauerlink nur mit Personen, die zuschauen dürfen.','Only share the spectator link with people you want to let watch.'],
  watchFailed:['Der Zuschauerlink ist gerade nicht verfügbar.','The spectator link is currently unavailable.'],
  showInviteQr:['Einladung als QR-Code zeigen','Show invitation QR code'],
  hideInviteQr:['Einladungs-QR-Code ausblenden','Hide invitation QR code'],
  inviteQr:['Beitritts-QR-Code für dieses Online-Rennen','QR code to join this online race'],
  inviteQrHint:['Mit der Kamera auf dem zweiten Gerät scannen. Danach „Online beitreten“ wählen.','Scan with the camera on the other device, then select “Join online”.'],
  qr:['QR-Code','QR code'],qrFailed:['QR-Code konnte nicht angezeigt werden. Kopiere stattdessen den Link.','The QR code could not be displayed. Copy the link instead.'],
  leave:['Rennen verlassen','Leave race'],abort:['Raum für alle schließen','Close room for everyone'],
  leaveAsk:['Wenn du gehst, bleibt dein Platz belegt. Ein angefangener Lauf wird als ausgeschieden gewertet.','If you leave, your seat stays occupied. A run that has already started counts as withdrawn.'],
  abortAsk:['Damit brichst du das Rennen für alle ab.','This cancels the race for everyone.'],
  confirm:['Jetzt bestätigen','Confirm'],back:['Zurück','Back'],you:['Du','You'],seat:['Platz','Seat'],player:['Spieler','Player'],
  error:['Die Verbindung ist gestört. Wir versuchen es erneut.','Connection interrupted. Retrying.'],
  gone:['Das Online-Rennen ist nicht mehr verfügbar.','This online race is no longer available.'],
  invalid:['Die Einladung ist ungültig oder stammt aus einer anderen Spielversion.','The invitation is invalid or from a different game version.'],
  failed:['Der Server hat den Raum nicht bestätigt. Nichts wurde automatisch wiederholt.','The server did not confirm the room. Nothing was retried automatically.'],
  openRoom:['In diesem Tab ist schon ein Raum gespeichert. Setze ihn fort oder verlasse ihn zuerst.','This tab already has a saved room. Resume or leave it first.'],
  savedRace:['In diesem Tab ist noch ein Online-Rennen gespeichert.','This tab still has a saved online race.'],
  resumeSaved:['Altes Rennen fortsetzen','Resume saved race'],
  replaceRace:['Altes Rennen abbrechen und neues starten','End the saved race and start a new one'],
  replaceJoin:['Altes Rennen abbrechen und beitreten','End the saved race and join this one'],
  replaceConfirm:['Ja, für alle abbrechen und weiter','Yes, end it for everyone and continue'],
  replaceWarning:['Das alte Rennen wird für alle Mitspielenden beendet.','This ends the saved race for everyone in it.'],
  closeFailed:['Der alte Raum wurde nicht bestätigt geschlossen. Es wurde kein neuer Raum eröffnet. Versuch es noch einmal.','Closing the saved room was not confirmed. No new room was created. Try again.'],
  newTab:['Neues Rennen in einem neuen Tab','New race in a new tab'],
  joinTab:['Einladung in einem neuen Tab öffnen','Open the invitation in a new tab'],
  guestSaved:['Du bist dort Mitspieler. In einem neuen Tab kannst du ein anderes Rennen öffnen, ohne das laufende zu beenden.','You are a guest in that race. You can open another race in a new tab without ending it.'],
  again:['Dieselbe Strecke noch mal','Race this course again'],chooseCourse:['Andere Strecke','Change course'],
  courseTitle:['Strecke für die nächste Runde','Course for the next round'],
  courseNote:['Zur Auswahl stehen nur Strecken, die alle Mitspielenden freigeschaltet haben.','Only courses unlocked by everyone are available.'],
  hostChoice:['Nur die Spielleitung muss die Strecke freigeschaltet haben. Gäste können mitlaufen, ohne sie lokal freizuschalten.','Only the host needs to have unlocked the course. Guests can race without unlocking it locally.'],
  hostCourseNote:['Zur Auswahl stehen die Strecken, die du freigeschaltet hast. Alle Gäste können mitlaufen.','Choose from the courses you have unlocked. All guests can race.'],
  unlockNotice:['Für die Streckenwahl teilen die Geräte nur die Nummer der höchsten freigeschalteten Strecke. Lokale Punkte und der Spielverlauf bleiben auf dem Gerät.','For course selection, devices only share the highest unlocked course number. Local scores and game history stay on the device.'],
  lockedInvite:['Diese Strecke hast du noch nicht freigeschaltet. Bitte die Spielleitung um eine Einladung für eine Strecke, die ihr beide freigeschaltet habt.','You have not unlocked this course. Ask the host for an invitation to a course you have both unlocked.'],
  lockedLobby:['Nicht alle Geräte haben diese Strecke freigeschaltet oder bestätigt. Startet einen neuen Raum mit einer gemeinsamen Strecke.','Not every device has unlocked or confirmed this course. Create a new room for a course you can all play.'],
  round:['Runde','Round'],
  againWait:['Du bist noch im Online-Raum. Die nächste Runde startet automatisch, wenn die Spielleitung sie beginnt.','You are still in the online room. The next round starts automatically when the host starts it.'],
  waitHere:['Dein Lauf ist vorbei. Bleib hier, wenn du in der nächsten Runde mitlaufen willst.','Your run has ended. Stay here to join the next round.'],
  leaveRoom:['Online-Raum verlassen','Leave online room'],
  leaveAfter:['Damit verlässt du den Online-Raum und startest nicht in der nächsten Runde. Dein Ergebnis bleibt erhalten.','You will leave this room and will not join the next round. Your result will be kept.'],
  backToRoom:['Im Raum bleiben','Stay in the room'],
  repeatSending:['Nächste Runde wird übertragen …','Sending the next round…'],
  repeatRetry:['Verbindung unterbrochen. Der Start wird erneut gesendet.','Connection interrupted. Retrying the start.'],
  repeatFailed:['Die nächste Runde konnte nicht gestartet werden. Versuch es noch einmal.','Could not start the next round. Try again.'],
  repeatLeft:['Jemand hat den Online-Raum verlassen. Startet für ein weiteres Rennen einen neuen Raum.','Someone left the online room. Create a new room for another race.'],
  done:['Ergebnis','Results'],out:['Ausgeschieden','Out'],points:['Punkte','points'],
  adjusted:['Wertungszeit','Adjusted time'],raw:['Laufzeit','Run time'],updating:['Zwischenstand','Latest positions'],
  receipt:['Ergebnis wird an alle übermittelt …','Delivering results to everyone …'],
  closed:['Raum geschlossen. Das Ergebnis bleibt hier sichtbar.','Room closed. The results are still shown here.'],
  waitingResults:['Dein Lauf ist vorbei. Warte auf die Ergebnisse der anderen.','Your run has ended. Waiting for the other results.'],
  backgroundResult:['Du kannst zurück ins Menü. Bei offenem Tab versucht das Spiel weiter zu senden.','You can return to the menu. The game keeps trying to send while this tab stays open.'],
  resetRoom:['Zum Menü','Back to menu'],leavePending:['Dein Ausscheiden wird zuerst übermittelt.','Sending your withdrawal first.']
 };
 const colors=['Flocke','Pünktchen','Kiesel','Ähre'];
 function create(h){
  if(location.protocol==='file:'||!globalThis.isSecureContext||!globalThis.crypto?.subtle||!window.HamsterOnlineEnabled)return null;
  const $=h.get,el=h.element,S=(k)=>text[k][h.lang()==='en'?1:0];
  const relay=Game4M3Relay.createClient({storageKey:Game4M3Relay.sessionKey('hamsterrennen-v2')});
  let controller=null,view=null,busy=false,pending=false,openKind='',dialogRefs=null,quitAfter=false,finishRetry=0,ended=false,startQueued=false,leftRaceView=false;
  let repeatQueued=null,exitQueued=false,repeatError=false;
  let invited=null, invalid=false, overlayKey='', boardKey='', roomId=null,watchLink='',watchLast='',watchAt=0,watchPending=false,watchScope=0;
  const OFF='hamster-online=';
  if(location.hash.startsWith('#'+OFF)){
   invited=location.hash;history.replaceState(null,'',location.pathname+location.search);
  }
  function adapter(figureIds=[]){
   return HamsterRoomProfiles.create({profiles:Game4M3Profiles,invites:Game4M3Invite,figureIds,levelCount:h.trackCount});
  }
  if(invited&&!adapter().parseInvite(invited)){invalid=true;invited=null;}
  const saved=()=>relay.getSession();
  const available=()=>!!saved();
  const ends=()=>view?.allResults||ended;
  const person=seat=>{const p=view?.profiles?.[seat];return {name:p?.name||S('player')+' '+seat,figure:p?.figure||''};};
  const page=()=>{const u=new URL(PAGE);if(h.release&&/^\d+$/.test(h.release))u.searchParams.set('v',h.release);u.searchParams.set('lang',h.lang());return u.href;};
  const notice=()=>{const a=el('a',S('privacy'));a.href=Game4M3Invite.privacyUrl(h.lang());a.target='_blank';a.rel='noopener noreferrer';return a;};
  const btn=(label,fn,primary=false)=>{const b=el('button',S(label),primary?'primary':null);b.type='button';b.onclick=fn;return b;};
  const describe=c=>c?h.describe(c):'';
  function updateEntry(){
   $('online-option').hidden=false;$('online-option').disabled=false;$('online-option').textContent=S('online');
   $('online-resume').hidden=!available();$('online-resume').textContent=S('resume');
  }
  function open(kind='entry'){
   openKind=kind;dialogRefs=null;h.dialog();
  }
  function renderQr(raw,target,label){
   try{
    const matrix=globalThis.VierQr.matrix(raw),size=matrix.length+8;
    const node=(name,attrs)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;};
    const svg=node('svg',{viewBox:'0 0 '+size+' '+size,role:'img','aria-label':label,'shape-rendering':'crispEdges'});
    const commands=[];matrix.forEach((row,y)=>row.forEach((v,x)=>{if(v)commands.push('M'+(x+4)+' '+(y+4)+'h1v1h-1z');}));
    svg.append(node('rect',{width:size,height:size,fill:'#fff'}),node('path',{d:commands.join(''),fill:'#000'}));target.append(svg);
   }catch{target.append(el('p',S('qrFailed')));}
  }
  function publishWatch(track){
   const Sdk=globalThis.Game4M3Spectator,s=controller?.watchState(),now=Date.now();
   if(!Sdk||!s||watchPending||now<watchAt||!track||document.hidden)return;
   const data={...s.data,finish:track.finish},key=JSON.stringify([s.through,data]);
   if(key===watchLast)return;
   const scope=watchScope;watchPending=true;watchAt=now+4500;
   Sdk.host({game:'hamster',...s}).publish(s.through,data).then(()=>{
    if(watchScope===scope)watchLast=key;
   }).catch(e=>{if(watchScope===scope)watchAt=Math.max(watchAt,Date.now()+(e.retryAfter||0)*1000);}).finally(()=>{if(watchScope===scope)watchPending=false;});
  }
  const courses=HamsterCourseOrder;
  const ownCourseCap=()=>Math.min(h.trackCount-1,Math.max(0,Number(h.courseLimit?.())||0));
  const courseCap=()=>courses.min(ownCourseCap(),view?.courseLimit??0);
  const repeatAllowed=level=>courses.atMost(level,courseCap())&&(level!==courses.meadow||view?.meadowEdition);
  function build(kind,m,title){
   title.textContent=S('title');dialogRefs=null;
   if(kind==='watch-confirm'){
    title.textContent=S('allowWatch');
    const status=el('p');status.setAttribute('role','status');
    m.append(el('p',S('watchNote')),notice(),status,btn('watchCreate',()=>{
     if(pending||!controller)return;
     try{
      const url=new URL('zuschauen.html',PAGE);url.searchParams.set('lang',h.lang());
      watchLink=controller.allowWatch({module:globalThis.Game4M3Spectator,base:url.href});
      open('watch-link');
     }catch{status.textContent=S('watchFailed');}
    },true),btn('back',()=>open('room')));
    return;
   }
   if(kind==='watch-link'){
    title.textContent=S('watchTitle');
    const label=el('label',S('watchTitle')),input=el('input');input.type='url';input.readOnly=true;input.value=watchLink;label.append(input);
    const status=el('p'),box=el('div',null,'game4m3-room-qr');status.setAttribute('role','status');
    m.append(el('p',S('watchShare')),label,btn('watchCopy',async()=>{try{await navigator.clipboard.writeText(input.value);status.textContent=S('copied');}catch{input.focus();input.select();}},true),box,status,btn('back',()=>open('room')));
    renderQr(input.value,box,S('qr'));return;
   }
   if(kind==='course'){
    title.textContent=S('courseTitle');
    const label=el('label',S('chooseCourse')),select=el('select');select.id='online-next-level';
    for(const i of courses.ids.filter(repeatAllowed)){const o=el('option',h.courseLabel(i));o.value=String(i);select.append(o);}
    select.value=String(repeatAllowed(view?.config?.level)?view.config.level:0);label.append(select);
    m.append(el('p',S(view?.hostChooses?'hostCourseNote':'courseNote')),label,btn('start',()=>queueRepeat(Number(select.value)),true));
    return;
   }
   if(kind==='close'){
    const finishedGuest=view?.seat>1&&localResultSaved();
    m.append(el('p',S(view?.seat===1?'abortAsk':finishedGuest?'leaveAfter':'leaveAsk')));
    if(finishedGuest)m.append(btn('backToRoom',()=>h.closeDialog(),true));
    m.append(btn('confirm',async e=>{const b=e.currentTarget;b.disabled=true;await exitOnline();if(b.isConnected)b.disabled=false;},true));
    return;
   }
   if(kind==='room'){
    if(!view||ended){m.append(el('p',S('gone')),btn('resetRoom',()=>{h.closeDialog();updateEntry();},true));return;}
    const summary=el('p',describe(view.config)),status=el('p');status.setAttribute('role','status');
    const list=el('ul',null,'online-seats');m.append(summary,status,list);
    let controls=null;
    if(view.seat===1){
     const label=el('label',S('invite')),input=el('input');input.type='text';input.readOnly=true;input.value=controller.invitationLink(page());label.append(input);
     const inviteBox=el('section',null,'race-invite-qr');
     inviteBox.id='online-invite-qr';inviteBox.hidden=true;
     const qr=btn('showInviteQr',()=>{
      const show=inviteBox.hidden;
      if(show&&!inviteBox.firstChild){
       const code=el('div',null,'game4m3-room-qr');
       renderQr(input.value,code,S('inviteQr'));
       inviteBox.append(code,el('p',S('inviteQrHint')));
      }
      inviteBox.hidden=!show;qr.setAttribute('aria-expanded',String(show));
      qr.textContent=S(show?'hideInviteQr':'showInviteQr');
     },true);
     qr.setAttribute('aria-expanded','false');qr.setAttribute('aria-controls',inviteBox.id);
     m.prepend(qr,inviteBox);
     const copy=btn('copy',async()=>{try{await navigator.clipboard.writeText(input.value);status.dataset.copied='yes';status.textContent=S('copied');}catch{input.focus();input.select();}});
     const actions=el('div',null,'actions');actions.append(copy);
     if(navigator.share)actions.append(btn('send',()=>navigator.share({title:S('title'),url:input.value}).catch(()=>{})));
     if(view.canWatch)actions.append(btn('allowWatch',()=>open('watch-confirm')));
     m.append(label,actions);
     controls=btn('start',()=>{if(pending||startQueued)return;startQueued=true;paintLobby();startRequested();},true);
     const early=el('p',S('earlyHint'),'race-lobby-early');early.hidden=!view.earlyAvailable;
     m.append(early,controls);
    }
    m.append(btn(view.seat===1?'abort':'leave',()=>open('close')));
    dialogRefs={list,status,controls,labels:''};paintLobby();return;
   }
   const parsed=invited?adapter().parseInvite(invited):null, continuing=openKind==='resume';
   const list=el('div',null,'online-entry');
   const stored=saved(),oldCard=stored&&!continuing?el('section',null,'house-status'):null;
   const status=el('p');status.setAttribute('role','status');status.tabIndex=-1;status.hidden=true;
   const announce=(message,focus=false)=>{status.hidden=false;status.textContent=S(message);if(focus)status.focus();};
   if(oldCard){oldCard.id='online-saved-room';list.append(oldCard);}
   list.append(status,el('p',S('notice')),el('p',S('fair')),el('p',S(parsed&&!adapter().hostChooses(parsed)?'unlockNotice':'hostChoice')),el('p',S('directNote')),notice());
   if(invalid)list.append(el('p',S('invalid')));
   if(parsed)list.append(el('p',describe({level:parsed.rules[1],length:parsed.rules[2],difficulty:parsed.rules[3]})+' · '+parsed.rules[4]+' '+S('seats')));
   else if(!continuing)list.append(el('p',S('options')));
   const p=h.selected();
   const label=el('label',S('name')),name=el('input');name.id='online-name';name.type='text';name.maxLength=26;name.autocomplete='off';name.value=p.name||'';label.append(name);
   const pick=el('label',null,'online-profile'),check=el('input');check.type='checkbox';check.id='online-profile';check.checked=!!p.figure;pick.append(check,document.createTextNode(S('profile')));
   const count=el('select');count.id='online-seats';for(let i=2;i<=8;i++){const o=el('option',String(i));o.value=String(i);count.append(o);}
   count.value=String(h.defaultCount());
   const amounts=el('label',S('seats'));amounts.append(count);
   if(!continuing){list.append(label);if(p.figure)list.append(pick);if(!parsed)list.append(amounts);}
   const stunBox=el('section'),stunLabel=el('label',null,'online-profile'),stun=el('input');
   stun.id='online-stun';stun.type='checkbox';stun.checked=false;stun.setAttribute('aria-describedby','online-stun-info');
   stunLabel.append(stun,document.createTextNode(S('stunChoice')));
   const stunHint=el('p',S('stunInfo'));stunHint.id='online-stun-info';stunBox.append(stunLabel,stunHint);list.append(stunBox);
   const partySize=()=>continuing?Number(stored?.gameState?.seats):parsed?parsed.rules[4]:Number(count.value);
   const syncStun=()=>{stunBox.hidden=partySize()!==2||typeof globalThis.RTCPeerConnection!=='function';stun.disabled=stunBox.hidden;if(stun.disabled)stun.checked=false;};
   count.addEventListener('change',syncStun);syncStun();
   const startEntry=()=>connect(parsed,continuing,{name:name.value,figure:check.checked?p.figure:''},Number(count.value),stun.checked&&!stun.disabled&&partySize()===2);
   const entryError=e=>e?.message==='race_course_locked'?'lockedInvite':e?.message==='room_already_open'||e?.code==='room_already_open'?'openRoom':e?.status===404?'gone':'failed';
   const inviteLocked=!!(parsed&&!adapter().hostChooses(parsed)&&!courses.atMost(parsed.rules[1],ownCourseCap()));
   const go=btn(continuing?'resume':parsed?'join':'setup',async()=>{
    go.disabled=true;announce('waiting');
    try{await startEntry();}
    catch(e){announce(entryError(e),true);}
    finally{go.disabled=false;}
   },true);
   go.id='online-connect';
   if(inviteLocked){go.disabled=true;announce('lockedInvite');}
   if(oldCard){
    const choices=el('div',null,'actions'),warn=el('div');
    warn.hidden=true;
    const resume=btn('resumeSaved',()=>open('resume'),true);resume.id='online-resume-saved';
    choices.append(resume);oldCard.append(el('strong',S('savedRace')),choices,warn);
    if(stored.playerId===1&&!inviteLocked){
     const replace=btn(parsed?'replaceJoin':'replaceRace',()=>{warn.hidden=false;confirm.focus();});
     replace.id='online-replace';choices.append(replace);
     const confirm=btn('replaceConfirm',async()=>{
      if(pending||busy||saved()?.gameId!==stored.gameId)return;
      for(const b of [confirm,cancel,resume,replace,go])b.disabled=true;
      announce('waiting');
      try{await abortSavedRace(stored.gameId);}
      catch{announce('closeFailed',true);return;}
      finally{for(const b of [confirm,cancel,resume,replace,go])b.disabled=false;}
      oldCard.remove();
      go.disabled=true;try{await startEntry();}
      catch(e){announce(entryError(e),true);}
      finally{go.disabled=false;}
     },true);
     confirm.id='online-replace-confirm';
     const cancel=btn('back',()=>{warn.hidden=true;replace.focus();});
     const actions=el('div',null,'actions');actions.append(confirm,cancel);
     warn.append(el('p',S('replaceWarning')),actions);
    }else if(!inviteLocked){
     const fresh=el('a',S(parsed?'joinTab':'newTab'),'action');
     const url=new URL(page());if(parsed)url.hash=invited;
     fresh.href=url.href;fresh.target='_blank';fresh.rel='noopener noreferrer';
     oldCard.append(el('p',S('guestSaved')));choices.append(fresh);
    }
   }
   const actions=el('div',null,'actions');actions.append(go);
   if(!continuing&&!parsed){
    const l=el('label',S('paste')),i=el('input');i.type='url';i.maxLength=2000;i.id='online-invite';l.append(i);
    const paste=btn('join',()=>{const exact=adapter().scanInvite(i.value.trim(),[PAGE]);if(!exact){status.textContent=S('invalid');return;}invited=new URL(i.value.trim()).hash;invalid=false;open('entry');});
    list.append(actions,l,paste);
   }else list.append(actions);

   if(available()&&continuing)list.append(btn('leave',()=>{if(controller?.snapshot().active){open('close');return;}relay.clear();forgetRun();h.closeDialog();updateEntry();}));
   m.append(list);
  }
  function paintLobby(){
   if(!dialogRefs||!view||openKind!=='room'||!h.dialogOpen())return;
   const {list,status,controls}=dialogRefs;
   if(!status.dataset.copied||view.issue)status.textContent=view.issue?S('error'):view.joined+' / '+view.seats+' · '+S(view.courseLocked?'lockedLobby':view.earlyLocked?'earlyWaiting':'waiting');
   if(controls){controls.disabled=!view.canStart||pending||startQueued;controls.textContent=S(view.earlyAvailable?'startEarly':'start');}
   const early=h.get('modal')?.querySelector('.race-lobby-early');if(early)early.hidden=!view.earlyAvailable;
   const data=Array.from({length:view.joined},(_,i)=>person(i+1));
   const key=JSON.stringify(data)+h.lang();
   if(key===dialogRefs.labels)return;dialogRefs.labels=key;
   list.replaceChildren(...data.map((p,i)=>{
    const l=el('li');l.append(h.badge(p.name,p.figure),document.createTextNode((i+1)+'. '+p.name+(i+1===view.seat?' · '+S('you'):'')));return l;
   }));
  }
  async function abortSavedRace(gameId){
   const s=saved();
   if(busy||pending||s?.gameId!==gameId||s.playerId!==1)throw Error('room_not_replaceable');
   pending=true;
   try{
    if(controller?.snapshot().active)await controller.abort();
    else await relay.abort();
   }catch(e){
    if(e?.status!==404&&e?.code!=='game_or_access_unknown')throw e;
    relay.clear();
   }finally{pending=false;}
   clear();
  }
  async function connect(parsed,resume,profile,count,stun=false){
   if(parsed&&!adapter().hostChooses(parsed)&&!courses.atMost(parsed.rules[1],ownCourseCap()))throw Error('race_course_locked');
   if(busy||pending)return;
   pending=true;
   try{
    if(available()&&!resume){
     // An expired room must not trap this tab. Preserve a still active room
     // and never discard it on a timeout or temporary network error.
     if(view?.active&&!ended)throw Error('room_already_open');
     let gone=false;
     try{await relay.poll();}
     catch(e){if(e?.status!==404&&e?.code!=='game_or_access_unknown')throw e;gone=true;}
     if(!gone)throw Error('room_already_open');
     relay.clear();forgetRun();
    }
    const catalog=await h.catalog();
    const figures=Object.keys(catalog||{}).filter(id=>h.figureFile(catalog[id]?.file));
    controller=HamsterRaceOnline.createController(relay,{roomProfiles:adapter(figures),live:globalThis.Game4M3Live?.create(),direct:typeof HamsterRaceDirect==='undefined'?null:HamsterRaceDirect.create({stun:stun===true}),courseLimit:ownCourseCap});
    roomId=null;view=null;ended=false;quitAfter=false;startQueued=false;overlayKey='';boardKey='';resetWatch();
    const next=resume?controller.resume():parsed?await controller.join(parsed,profile):await controller.create(count,h.config(),profile);
    if(!resume)forgetRun();
    leftRaceView=false;invited=null;invalid=false;
    adopt(next);
    if(next.phase==='lobby')open('room');
   }finally{pending=false;updateEntry();}
  }
  function loadRun(startAt){
   try{const a=JSON.parse(sessionStorage.getItem(KEY));return a?.startAt===startAt&&a.gameId===roomId?a:null;}catch{return null;}
  }
  function forgetRun(){try{sessionStorage.removeItem(KEY);}catch{}}
  function save(p,elapsed){
   if(!view?.startAt||!roomId)return;
   try{sessionStorage.setItem(KEY,JSON.stringify({startAt:view.startAt,gameId:roomId,p,elapsed}));}catch{}
  }
  function adopt(next){
   if(!next.active){
    if(view?.allResults){ended=true;}
    else if(view){ended=true;if(!leftRaceView){if(h.active())h.exit();open('gone');}}
    updateEntry();return;
   }
   const changedRound=!!view?.startAt&&next.startAt!==view.startAt;
   view=next;roomId=saved()?.gameId??roomId;
   if(view.startAt&&(!h.active()||changedRound)&&!leftRaceView){
    if(changedRound){overlayKey='';boardKey='';quitAfter=false;repeatError=false;}

    if(h.dialogOpen())h.closeDialog();
    h.start(view,person(view.seat),colors[(view.seat-1)%colors.length],loadRun(view.startAt));
   }
   paintLobby();
  }
  async function startRequested(){
   if(!startQueued||busy||pending||ended||!controller)return;
   startQueued=false;pending=true;paintLobby();
   let failed=false;
   try{
    await controller.start();
    if(dialogRefs?.status)delete dialogRefs.status.dataset.copied;
    adopt(controller.snapshot());
   }catch{failed=true;}
   finally{pending=false;paintLobby();}
   if(failed&&dialogRefs?.status)dialogRefs.status.textContent=S('startFailed');
  }
  function queueRepeat(level){
   if(!view?.canRepeat||pending||exitQueued||repeatQueued!==null||!repeatAllowed(level))return;
   repeatError=false;repeatQueued=level;h.closeDialog();startRepeat();
  }
  async function startRepeat(){
   if(repeatQueued===null||busy||pending||ended||!controller)return;
   const level=repeatQueued;repeatQueued=null;
   if(!view?.canRepeat||!repeatAllowed(level))return;
   pending=true;
   try{await controller.repeat(level);}
   catch{repeatError=true;}
   finally{pending=false;adopt(controller.snapshot());}
  }
  async function tick(){
   if(!controller||busy||pending||ended)return;
   busy=true;
   try{
    const next=await controller.step({hidden:document.hidden});
    adopt(next);
    if(!next.active)return;
    const withdrawalSent=next.seat!==1&&quitAfter&&next.localResult&&!saved()?.pending&&saved()?.gameState?.resultQueued;
    if(next.closeAfterResults&&Date.now()>=finishRetry){try{await controller.finish();ended=true;forgetRun();}catch{finishRetry=Date.now()+6000;}}
    if(withdrawalSent)quitAfter=false;
    if(next.departureSent&&leftRaceView){controller.leave();clear();}
   }finally{
    busy=false;paintLobby();
    if(exitQueued){exitQueued=false;await exitOnline();}
    else if(repeatQueued!==null)await startRepeat();
    else if(startQueued)await startRequested();
   }
  }
  function resetWatch(){watchScope++;watchLink='';watchLast='';watchAt=0;watchPending=false;}
  function clear(){try{controller?.stop();}catch{}view=null;controller=null;ended=false;quitAfter=false;startQueued=false;leftRaceView=false;repeatQueued=null;exitQueued=false;repeatError=false;roomId=null;resetWatch();forgetRun();updateEntry();}
  const localResultSaved=()=>!!(view?.localResult||saved()?.gameState?.localResult);
  async function exitOnline(){
   // Returning to the menu does not cancel a queued guest result, even if a
   // poll/send is in flight. The controller continues running in this tab.
   if(view?.seat>1&&!ended&&view.startAt&&h.active()&&localResultSaved()){
    controller.depart();
    leftRaceView=true;h.closeDialog();h.exit();updateEntry();return;
   }
   if(view?.seat>1&&!ended&&view.startAt&&h.active()&&!view.allResults){
    quitAfter=true;h.withdraw();controller.depart();h.closeDialog();return;
   }
   if(busy){exitQueued=true;return;}
   if(pending)return;
   if(!view||ended){if(available())relay.clear();h.closeDialog();h.exit();clear();return;}
   if(view.seat===1){
    pending=true;
    try{if(view.canFinish)await controller.finish();else await controller.abort();clear();h.closeDialog();h.exit();}
    catch{open('room');}finally{pending=false;}
   }else{
    if(view.allResults&&!view.receiptSent){h.closeDialog();return;}
    controller.leave();clear();h.closeDialog();h.exit();
   }
  }
  function rows(selfX){
   if(!view)return[];
   return Array.from({length:view.seats},(_,i)=>{
    const seat=i+1,own=seat===view.seat,r=own?{result:view.localResult,progress:{x:selfX}}:view.runners[seat]||{},p=person(seat);
    const progress=!own&&!r.result?controller?.motionPosition(seat,r.progress??null):r.progress;
    return {seat,own,...p,result:r.result,progress,x:r.result?.x??progress?.x??0};
   });
  }
  function ghosts(track,elapsed,ownX){
   const sorted=rows(ownX).sort((a,b)=>Number(a.result?.outcome==='out')-Number(b.result?.outcome==='out')||b.x-a.x||a.seat-b.seat);
   return sorted.filter(r=>!r.own&&(r.progress||r.result)).map(r=>{
    const f=r.progress||{};
    return {name:r.name,fur:colors[(r.seat-1)%colors.length],bib:r.seat,place:sorted.indexOf(r)+1,x:Math.min(track.finish,r.x),y:r.result?0:f.y??0,elapsed,face:1,step:elapsed*15,climb:f.pose==='climb'?0:-1,drop:f.pose==='drop'?0:-1,tunnel:f.pose==='tunnel'?0:-1,wheel:f.pose==='wheel'?0:-1,bridge:f.pose==='raft'?0:-1,hidden:f.pose==='hide'&&!r.result,moving:!r.result&&f.moving!==false,ghostOut:r.result?.outcome==='out'};
   });
  }
  function paint(p,track){
   if(!view)return;
   if(!ended)publishWatch(track);
   const rs=rows(p.x),done=!!view.localResult||quitAfter,all=view.allResults;
   const live=rs.slice().sort((a,b)=>Number(a.result?.outcome==='out')-Number(b.result?.outcome==='out')||b.x-a.x||a.seat-b.seat);
   const pct=x=>Math.round(Math.max(0,Math.min(x,track.finish))/track.finish*100)+' %';
   const status=$('online-race-status');
   const mode=controller?.motionStatus?.()??'fallback';
   const note=ended||done?'':view.issue?S('error'):view.startAt?S(mode==='direct'?'directStatus':mode==='live'?'liveStatus':mode==='connecting'?'connectingStatus':'fallbackStatus'):'';
   status.hidden=!note;
   if(status.textContent!==note)status.textContent=note;
   const compare=$('race-compare');
   compare.hidden=done||!view.startAt;
   const labels=live.map((r,i)=>[r,r.result?.outcome==='out'?'×':i+1,pct(r.x)]);
   const next=JSON.stringify(labels.map(([r,n,perc])=>[r.seat,r.name,r.figure,n,perc]))+h.lang();
   if(next!==boardKey){
    boardKey=next;
    compare.replaceChildren(...labels.map(([r,n,perc])=>{
     const node=el('span'),strong=el('strong');strong.append(h.badge(r.name,r.figure),document.createTextNode(n+'. '+r.name));
     node.append(strong,el('small',(r.own?S('you')+' · ':'')+perc));return node;
    }));
   }
   if(!done)return;
   $('overlay').hidden=false;$('finish-care').hidden=true;
   const canRepeat=view.canRepeat&&!ended;
   $('again').hidden=!canRepeat;$('next-course').hidden=!canRepeat;
   if(canRepeat){
    $('again').textContent=S('again');$('next-course').textContent=S('chooseCourse');
    $('again').disabled=$('next-course').disabled=repeatQueued!==null||exitQueued||pending;
   }
   const backgroundExit=!ended&&view.seat>1&&localResultSaved()&&(!all||!view.receiptSent);
   $('finish-exit').hidden=!backgroundExit&&!ended&&(view.seat===1?!all||!view.canFinish:!view.receiptSent);
   $('overlay-text').textContent=all?S('done')+' · '+S('round')+' '+view.round:quitAfter?S('leavePending'):S('waitingResults');
   const ready=ended||(view.seat===1?view.canFinish:view.receiptSent);
   const detail=view.startPending?S(view.issue?'repeatRetry':'repeatSending'):
    view.somebodyLeft&&view.seat===1?S('repeatLeft'):repeatError&&canRepeat?S('repeatFailed'):
    all&&ended?S('closed'):backgroundExit?S(view.departing?'backgroundResult':'waitHere'):
    all&&!ready?S('receipt'):all&&view.seat>1&&!view.departing?S('againWait'):view.issue&&!ended?S('error'):'';
   if($('finish-detail').textContent!==detail)$('finish-detail').textContent=detail;
   $('finish-exit').textContent=S(canRepeat?'abort':!ended&&view.seat>1?'leaveRoom':'resetRoom');
   $('duel-rank').hidden=!all;
   if(!all)return;
   const result=rs.map(r=>({...r,adjusted:r.result.outcome==='out'?Infinity:Math.round(Math.max(10,r.result.elapsedMs-(r.result.points||0)*500)/10)}))
    .sort((a,b)=>a.adjusted-b.adjusted||((!Number.isFinite(a.adjusted)&&!Number.isFinite(b.adjusted))?(b.x-a.x||(b.result.points||0)-(a.result.points||0)):0)||a.seat-b.seat);
   const key=JSON.stringify(result)+h.lang();if(key===overlayKey&&$('duel-rank-list').children.length)return;overlayKey=key;
   let place=0,previous=-1;
   $('duel-rank-list').replaceChildren(...result.map((r,i)=>{
    if(!Number.isFinite(r.adjusted)||r.adjusted!==previous)place=i+1;previous=r.adjusted;
    const li=el('li');li.value=place;
    const title=el('strong');title.append(h.badge(r.name,r.figure),document.createTextNode(r.name));li.append(title);
    li.append(el('small',(Number.isFinite(r.adjusted)?S('adjusted')+' '+h.format(r.adjusted/100)+' · '+S('raw')+' '+h.format(r.result.elapsedMs/1000):S('out')+' · '+pct(r.x))+' · '+(r.result.points||0)+' '+S('points')));
    return li;
   }));
  }
  function report(p,elapsed,track,points){
   if(!view||ended||view.localResult||!view.startAt)return;
   const ms=Math.min(1200000,Math.max(0,Math.round((p.finished??elapsed)*1000)));
   if(p.caught||p.finished!==null||elapsed>=1200){
    controller.result(ms,p.caught||p.finished===null?'out':'finished',{x:Math.min(10000,Math.max(0,Math.round(p.caught?(p.failedAt||p.x):p.x))),points});
   }else{
    const pose=p.hidden?'hide':p.tunnel>=0?'tunnel':p.wheel>=0?'wheel':p.bridge>=0?'raft':p.climb>=0?'climb':p.drop>=0?'drop':'run';
    controller.progress({elapsedMs:ms,x:Math.min(10000,Math.max(0,Math.round(p.x))),y:Math.max(-400,Math.min(400,p.y)),pose},{hidden:document.hidden});
   }
  }
  $('online-resume').onclick=()=>open(view?.phase==='lobby'&&!ended?'room':'resume');
  updateEntry();if(invited||invalid)queueMicrotask(()=>open('entry'));
  document.addEventListener('visibilitychange',()=>controller?.stepLive({hidden:document.hidden}));
  setInterval(()=>{tick().catch(()=>{});},280);
  return {open,build:(m,title)=>openKind==='gone'?(title.textContent=S('title'),m.append(el('p',S('gone')),btn('resetRoom',()=>{clear();h.closeDialog();}))):build(openKind,m,title),updateEntry,save,roomOpen:()=>!!view?.active&&!ended&&!leftRaceView,clock:()=>view?.startAt??0,round:()=>view?.round??1,ghosts,paint,report,repeat:()=>queueRepeat(view?.config?.level),chooseCourse:()=>{if(view?.canRepeat)open('course');},exit:()=>{if(!ended&&(view?.canRepeat||view?.seat>1&&!view.departing))open('close');else exitOnline();},hasResults:ends};
 }
 return {create};
})();
