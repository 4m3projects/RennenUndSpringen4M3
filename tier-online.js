/* Two-seat race: a direct WebRTC connection when healthy, otherwise encrypted
   latest-state packets on Game4M3 Live. Start and official results always use
   a reliable path. The shared Game4M3Relay and Game4M3Invite stay unchanged. */
;((root)=>{
'use strict';
const RaceRules=root.TierRace??require('./tier-rules.js');
const animals=new Set(['fox','hare','dog','cat','wildcat','deer','boar']);
const animal=v=>animals.has(v)?v:'fox';
const rules=v=>{
 if(Array.isArray(v)&&v.length===3&&v[0]===4&&Number.isInteger(v[1])&&v[1]>=1&&v[1]<=5&&v[2]==='rafts')return [4,v[1],'rafts'];
 if(Array.isArray(v)&&v.length===3&&v[0]===3&&Number.isInteger(v[1])&&v[1]>=1&&v[1]<=5){
  const c=RaceRules.course(v[2]);
  return c?.id===v[2]&&c.open&&(c.id!=='rafts'&&v[1]>1)?[3,v[1],c.id]:null;
 }
 if(!Array.isArray(v)||v[0]!==1||!Number.isInteger(v[1])||v[1]<1||v[1]>5)return null;
 if(v.length===2)return [1,v[1]];
 const c=RaceRules.course(v[2]);
 return v.length===3&&c&&c.id===v[2]&&!['oval','rafts'].includes(c.id)&&(!c.open||v[1]===1)?[1,v[1],c.id]:null;
};
const roomRules=(laps,id)=>id==='rafts'?[4,laps,id]:laps>1&&RaceRules.course(id).open?[3,laps,id]:id&&id!=='oval'?[1,laps,id]:[1,laps];
const onCourse=(a,n,id)=>id==='oval'?a.length===n:a.length===n+1&&a[n]===id;
const withCourse=(a,id)=>id==='oval'?a:[...a,id];
const codec=()=>root.Game4M3Invite?.create({prefix:'tier-online',rules});
const prefix='TRD1:',LIVE_TAG='TRL1:',CONTROL_TAG='TRC1:',PART=850,PARTS=5;
const FREE_STUN='stun:stun.cloudflare.com:3478';
const DIRECT_GRACE=12000,DIRECT_FRESH=1900,LIVE_FRESH=1900,LIVE_START_LEAD=8500;

const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
const b64=b=>btoa(String.fromCharCode(...b)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
const un64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,Number(v)||0));
const nowDefault=()=>performance.now();
function createCipher(secret,gameId){
 const key=crypto.subtle.importKey('raw',un64(secret),{name:'AES-GCM'},false,['encrypt','decrypt']);
 key.catch(()=>{});
 const aad=(tag,seat)=>enc.encode(tag+gameId+':'+seat);
 return {
  async seal(tag,seat,packet){
   const iv=crypto.getRandomValues(new Uint8Array(12));
   const bytes=enc.encode(JSON.stringify(packet));
   const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(tag,seat)},await key,bytes);
   const payload=tag+b64(iv)+'.'+b64(new Uint8Array(cipher));
   return payload.length<=(tag===LIVE_TAG?512:2048)?payload:null;
  },
  async open(tag,seat,value){
   if(typeof value!=='string'||value.length>(tag===LIVE_TAG?512:2048)||!value.startsWith(tag))return null;
   const m=/^([A-Za-z0-9_-]{16})\.([A-Za-z0-9_-]{22,2010})$/.exec(value.slice(tag.length));
   if(!m)return null;
   try{
    const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(m[1]),additionalData:aad(tag,seat)},await key,un64(m[2]));
    return JSON.parse(dec.decode(bytes));
   }catch{return null;}
  }
 };
}
function rtcConfig(stun){return {iceServers:stun===true?[{urls:FREE_STUN}]:[]};}
const empty=()=>({gas:0,brake:false,steer:0,jump:false});
function normalInput(value){
 return {gas:clamp(value?.gas,0,1),brake:value?.brake===true,steer:clamp(value?.steer,-1,1),jump:value?.jump===true};
}
function stripInvite(history=root.history,location=root.location){
 if(!location?.hash)return null;
 const c=codec();
 if(!c?.has(location.hash))return null;
 const invite=c.parse(location.hash);
 try{history.replaceState(null,'',location.pathname+location.search);}catch{}
 return invite;
}
function createTransport({gameId,seat,secret,rtc,clock,onOpen,onClose,onData}){
 const key=crypto.subtle.importKey('raw',un64(secret),{name:'AES-GCM'},false,['encrypt','decrypt']);
 key.catch(()=>{});
 let pc=null,dc=null,nonce='',out=[],inbound=null,closed=false,opened=false;
 const aad=s=>enc.encode(prefix+gameId+':'+s);
 function close(report=false){
  if(closed)return;
  closed=true;out=[];try{dc?.close();pc?.close();}catch{}dc=null;pc=null;
  if(report)onClose();
 }
 function attach(channel){
  if(closed||dc||channel?.label!=='tierrennen-v1'){try{channel?.close();}catch{}return;}
  dc=channel;
  const ready=()=>{if(!closed&&!opened){opened=true;onOpen();}};
  dc.onopen=ready;
  dc.onclose=()=>close(true);
  dc.onerror=()=>close(true);
  dc.onmessage=e=>{if(!closed&&opened&&typeof e.data==='string'&&e.data.length<=600)onData(e.data);};
  if(dc.readyState==='open')ready();
 }
 function makePC(){
  pc=rtc();
  pc.onconnectionstatechange=()=>{if(pc&&['failed','closed'].includes(pc.connectionState))close(true);};
  return pc;
 }
 async function collect(c){
  if(c.iceGatheringState==='complete')return;
  await new Promise(resolve=>{
   let timer;
   const finish=()=>{clearTimeout(timer);c.removeEventListener('icegatheringstatechange',changed);resolve();};
   const changed=()=>{if(c.iceGatheringState==='complete')finish();};
   timer=setTimeout(finish,2600);c.addEventListener('icegatheringstatechange',changed);
  });
 }
 async function signal(c,type){
  await collect(c);
  if(closed||pc!==c)return;
  const s=c.localDescription?.sdp;
  if(typeof s!=='string'||!/^a=candidate:/m.test(s)||s.length>PART*PARTS)throw Error('direct_unavailable');
  const count=Math.ceil(s.length/PART),queued=[];
  for(let i=0;i<count;i++){
   const iv=crypto.getRandomValues(new Uint8Array(12));
   const bytes=enc.encode(JSON.stringify([nonce,type,i,count,s.slice(i*PART,(i+1)*PART)]));
   const sealed=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(seat)},await key,bytes);
   queued.push(prefix+b64(iv)+'.'+b64(new Uint8Array(sealed)));
  }
  if(!closed&&pc===c)out.push(...queued);
 }
 async function begin(){
  if(seat!==1||closed)return;
  try{
   const c=makePC();nonce=b64(crypto.getRandomValues(new Uint8Array(9)));
   attach(c.createDataChannel('tierrennen-v1'));
   await c.setLocalDescription(await c.createOffer());await signal(c,'offer');
  }catch{close(true);}
 }
 async function accept(raw,from){
  if(closed||from!==3-seat||typeof raw!=='string'||!raw.startsWith(prefix))return false;
  const m=/^([A-Za-z0-9_-]{16})\.([A-Za-z0-9_-]{20,1850})$/.exec(raw.slice(prefix.length));
  if(!m)return false;
  let p;
  try{
   const opened=await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(m[1]),additionalData:aad(from)},await key,un64(m[2]));
   p=JSON.parse(dec.decode(opened));
  }catch{return false;}
  if(closed||!Array.isArray(p)||p.length!==5)return false;
  const [id,type,i,n,body]=p,offer=seat===2;
  if(!/^[A-Za-z0-9_-]{12}$/.test(id)||type!==(offer?'offer':'answer')||!Number.isInteger(i)||!Number.isInteger(n)||
     i<0||i>=n||n>PARTS||typeof body!=='string'||body.length>PART||offer&&pc||!offer&&(!pc||id!==nonce||pc.remoteDescription))return false;
  if(!inbound||clock()>inbound.until)inbound={id,parts:Array(n).fill(null),until:clock()+36000};
  if(inbound.id!==id||inbound.parts.length!==n)return false;
  inbound.parts[i]=body;
  if(inbound.parts.some(x=>x===null))return true;
  const sdp=inbound.parts.join('');inbound=null;
  if(!sdp.startsWith('v=0')||!/^a=candidate:/m.test(sdp))return false;
  try{
   const c=offer?makePC():pc;
   if(offer){nonce=id;c.ondatachannel=e=>attach(e.channel);}
   await c.setRemoteDescription({type,sdp});
   if(offer){await c.setLocalDescription(await c.createAnswer());await signal(c,'answer');}
   return true;
  }catch{close(true);return false;}
 }
 function send(packet){
  if(closed||!opened||dc.readyState!=='open'||dc.bufferedAmount>4096)return false;
  try{const msg=JSON.stringify(packet);if(msg.length>600)return false;dc.send(msg);return true;}
  catch{close(true);return false;}
 }
 return {begin,accept,send,close,next:()=>out[0]??null,shift:()=>out.shift()};
}
const STATE_FIELDS=['s','lane','speed','time','stars','stride','height','jumpTime'];
const CUE_TAG='cue-v1', CUE_STEP=2048, CUE_KINDS=['log','pond','ditch','nut'], CUE_LIMIT=[750,1150,1150,1800];
// The new course has no legacy rooms. Pack its visual timers in one optional
// integer (10 ms units), without changing existing tracks or the relay API.
const RIDE_RADIX=64,RIDE_OFF=480,RIDE_MAX=542,NUT_MAX=52;
// 10 ms rescue elapsed, plus one so zero means no marker. One extra number
// only on Raft Hops; the host still owns position and the return trajectory.
const RESCUE_MAX=Math.round(RaceRules.raftRescueTime*100)+1,BOARD_BASE=512,BOARD_MAX=Math.round(RaceRules.raftBoardTime*100);
function encodePack(states,withCue=false){
 return states.map(g=>{
  const a=[...STATE_FIELDS.map(k=>Math.round(g[k]*1000)/1000),g.done===true];
  if((withCue||g.course==='squirrels'||g.course==='rafts')&&!g.done){
   const kind=CUE_KINDS.indexOf(g.hit),ms=Math.round(g.impact*1000);
   if(kind>=0&&Number.isInteger(ms)&&ms>0&&ms<=CUE_LIMIT[kind])a.push(kind*CUE_STEP+ms);
  }
  if(g.course==='rafts'&&!g.done&&(Number.isFinite(g.recoveryTime)||Number.isFinite(g.boardTime))){
   if(a.length===9)a.push(0);
   a.push(Number.isFinite(g.boardTime)?BOARD_BASE+clamp(Math.round(g.boardTime*100),0,BOARD_MAX):clamp(Math.round(g.recoveryTime*100)+1,1,RESCUE_MAX));
  }
  if(g.course==='squirrels'&&!g.done){
   const ride=g.squirrelOff>0?RIDE_OFF+clamp(Math.round(g.squirrelOff*100),1,62):clamp(Math.round((g.squirrelRide||0)*100),0,RIDE_OFF);
   const nut=clamp(Math.round((g.nutTime||0)*100),0,NUT_MAX);
   if(ride||nut){if(a.length===9)a.push(0);a.push(ride*RIDE_RADIX+nut);}
  }
  return a;
 });
}
function decodePack(raw,r,current){
 if(!Array.isArray(raw)||raw.length!==2)return null;
 const limits=[[-12,r.total*5+.02],[-r.width-.1,r.width+.1],[0,r.maxSpeed+.02],[0,3600],[0,1000],[0,24000],[0,2],[0,r.jumpDuration+.001]];
 const out=[];
 for(const [index,a] of raw.entries()){
  const hasSquirrels=current[index]?.course==='squirrels',hasRafts=current[index]?.course==='rafts';
  if(!Array.isArray(a)||!(hasSquirrels||hasRafts?[9,10,11]:[9,10]).includes(a.length)||typeof a[8]!=='boolean'||!limits.every(([lo,hi],i)=>finite(a[i],lo,hi)))return null;
  let impact=0,hit=null,squirrelRide=0,squirrelOff=0,nutTime=0,recoveryTime=null,boardTime=null;
  if(a.length>9){
   if(a[8]||!Number.isSafeInteger(a[9])||a[9]<(a.length===11?0:1))return null;
   if(a[9]){
    const kind=Math.floor(a[9]/CUE_STEP),ms=a[9]%CUE_STEP;
    if(kind>=(hasSquirrels?4:3)||ms<1||ms>CUE_LIMIT[kind])return null;
    hit=CUE_KINDS[kind];impact=ms/1000;
   }
  }
  if(hasRafts&&a.length===11){
   if(!Number.isSafeInteger(a[10])||a[10]<1||a[10]>BOARD_BASE+BOARD_MAX||a[10]>RESCUE_MAX&&a[10]<BOARD_BASE)return null;
   if(a[10]>=BOARD_BASE)boardTime=Math.min((a[10]-BOARD_BASE)/100,r.raftBoardTime-1e-4);
   else recoveryTime=Math.min((a[10]-1)/100,r.raftRescueTime-1e-4);
   const h=r.featureAt('rafts',a[0]);
   if(a[0]<h.gate-.01||a[0]>h.end||a[2]>.01||a[6]>.01||a[7]>.01||(hit&&hit!=='pond'))return null;
  }else if(a.length===11){
   if(!Number.isSafeInteger(a[10])||a[10]<=0)return null;
   const ride=Math.floor(a[10]/RIDE_RADIX),nut=a[10]%RIDE_RADIX;
   if(ride>RIDE_MAX||nut>NUT_MAX)return null;
   if(ride>RIDE_OFF)squirrelOff=(ride-RIDE_OFF)/100;else squirrelRide=ride/100;
   nutTime=nut/100;
  }
  out.push({...Object.fromEntries(STATE_FIELDS.map((k,i)=>[k,a[i]])),done:a[8],impact,hit,
   ...(hasRafts?{recoveryTime,boardTime}:{}),...(hasSquirrels?{squirrelRide,squirrelOff,nutTime,nutTarget:nutTime>0?1-index:-1}:{})});
 }
 if(out.some((p,i)=>p.time<current[i].time-.10||p.s>current[i].laps*r.total+.02))return null;
 return out;
}
function create(options={}){
 const {onState=()=>{},onStart=()=>{},onFinish=()=>{},onClosed=()=>{},onError=()=>{},
  clock=nowDefault,race=RaceRules,rtc=config=>new RTCPeerConnection(config),
  transportFactory=createTransport,background=()=>root.document?.hidden===true,
  liveFactory=root.Game4M3Live?.create,liveFetch=undefined,
  auto=true,relay=root.Game4M3Relay?.createClient({storageKey:'4m3-game4m3-tierrennen-preview-v1'})}=options;
 const href=options.href??root.location?.href;
 const c=codec();
 let room=null,busy=false,opening=false,closing=false,pumpDeadline=0,pollAt=0,retry=0,nextTimer=null;
 let local=empty(),remote=empty(),jumpSeq=0,jumpSeen=0,localJump=false,remoteJump=false;
 let outgoingAt=-Infinity,remoteAt=-Infinity,helloAt=-Infinity,pingN=0,pings=new Map(),bestRTT=Infinity,offset=0,clockReady=false,readyAck=false,startConfirmed=false,lastControl=-Infinity,hostSequence=0,guestSequence=0,official=null,finishAck=false;
 let racers=null,rendered=null,lis=null,previous=null,snapshotAt=0,lastPaintPacket=-Infinity,idleAt=-Infinity;
 let liveTimer=null;
 function directFresh(t=clock()){
  return !!(room?.directOpen&&t-room.lastDirect<DIRECT_FRESH&&(!room.probes||t-room.lastDirectAck<DIRECT_FRESH));
 }
 function liveFresh(t=clock()){return !!(room?.live&&t-room.lastLive<LIVE_FRESH);}
 function route(){return directFresh()?'direct':liveFresh()?'live':'waiting';}
 function roomLiveClient(roomNow){
  if(typeof liveFactory!=='function')return null;
  try{return liveFactory({now:clock,...(liveFetch?{fetchFn:liveFetch}:{}),
   onAvailable(available){if(room===roomNow&&available===false)roomNow.liveUnavailable=true;}
  });}catch{return null;}
 }
 function enqueue(packet,round=room?.round){
  if(!room?.live||!Number.isSafeInteger(round)||round<0||room.controls.length>=12)return false;
  const key=round+':'+packet[0];
  if(!room.controls.some(x=>x.key===key))room.controls.push({key,round,packet});
  // Start, finish and acknowledgement must never be starved by idle poll timing.
  pollAt=Math.min(pollAt,clock());
  return true;
 }
 function movement(packet){
  // Keep the RTC probe running during fallback. Sequence numbers prevent either
  // path from reapplying a packet while the devices agree that direct is healthy.
  if(room.directOpen)room.transport.send(packet);
  if(!directFresh()&&room.live)room.latest=packet;
  return !!(room.directOpen||room.live);
 }
 function probe(t){
  if(!room.directOpen||t-room.probeAt<550)return;
  room.probeAt=t;room.probeId++;
  room.transport.send(['probe',room.probeId,room.lastProbe]);
 }
 function useLive(t,attempt=false){
  if(!room?.live||room.liveUnavailable||room.joined!==2||closing||background()||room.phase==='closed'||directFresh(t))return false;
  if(!room.directFailed&&!room.preferLive&&room.phase==='lobby'&&t-room.joinedAt<DIRECT_GRACE)return false;
  // No high-frequency traffic in the lobby or at the result. A sparse
  // authenticated sample still synchronizes clocks and enables a same-room rematch.
  return !attempt||['count','run'].includes(room.phase)||t-room.liveAttempt>=1000;
 }
 function pumpLive(){
  const r=room,t=clock();
  if(!useLive(t)){r?.live?.suspend?.();return false;}
  if(!useLive(t,true))return false;
  const session=relay.getSession();
  if(!session?.token||session.gameId!==r.gameId)return false;
  const started=r.live.step({gameId:r.gameId,token:session.token,playerId:r.seat,seats:2},{
   enabled:true,
   write:async()=>{
    if(room!==r||!useLive(clock()))return undefined;
    const packet=['count','run'].includes(r.phase)?r.latest:r.seat===2&&r.course!=='oval'?[CUE_TAG]:null;
    return r.cipher.seal(LIVE_TAG,r.seat,[r.round,++r.liveSeq,Math.round(clock()),r.animal,
     r.seat===2&&!!r.other&&clockReady?1:0,packet]);
   },
   receive:async({from,data:value,age},receivedAt,transit=0,alive=()=>true)=>{
    if(room!==r||closing||from!==3-r.seat)return;
    const a=await r.cipher.open(LIVE_TAG,from,value);
    if(room!==r||closing||background()||!alive()||!Array.isArray(a)||a.length!==6)return;
    const [round,sequence,sent,id,ready,packet]=a;
    if(round!==r.round||!Number.isSafeInteger(sequence)||sequence<=r.liveReceived||
      !finite(sent,0,7*86400000)||!animals.has(id)||(r.other&&r.other!==id)||![0,1].includes(ready)||
      !finite(age,0,LIVE_FRESH)||!finite(receivedAt,0,Number.MAX_SAFE_INTEGER)||clock()-receivedAt>LIVE_FRESH)return;
    r.liveReceived=sequence;
    const wasOpen=r.open,hadOther=!!r.other,wasClock=clockReady,wasAck=readyAck;
    r.other=id;r.lastLive=receivedAt;r.open=true;
    if(r.error==='relay_retry')r.error=null;
    if(!directFresh()){
     remoteAt=clock();
     if(!['count','run'].includes(r.phase)){
      if(r.seat===2){
       const estimate=sent+age+Math.min(150,Math.max(0,Number(transit)||0))-receivedAt;
       r.liveOffset=Math.max(r.liveOffset,estimate);
       r.clockSamples++;
       if(!Number.isFinite(bestRTT))offset=r.liveOffset;
       clockReady=clockReady||r.clockSamples>=2;
      }
      if(r.seat===1&&ready===1){clockReady=true;readyAck=true;}
     }
     if(Array.isArray(packet)&&((r.seat===1&&['input',CUE_TAG].includes(packet[0]))||(r.seat===2&&packet[0]==='state')))
      data(JSON.stringify(packet),'live',round,age+Math.min(150,Math.max(0,Number(transit)||0)));
    }
    if(!wasOpen||!hadOther||wasClock!==clockReady||wasAck!==readyAck)emit();
   }
  });
  if(started)r.liveAttempt=t;
  return started;
 }
 function saved(){
  const s=relay?.getSession(),p=s?.gameState;
  return !!(s&&p?.type==='tier-online-v1'&&rules(roomRules(p.laps,p.course))&&/^[A-Za-z0-9_-]{43}$/.test(p.secret)&&animals.has(p.animal)&&s.playerId<=2);
 }
 function relayState(){
  return {type:'tier-online-v1',laps:room.laps,course:room.course,secret:room.secret,animal:room.animal};
 }
 function view(){
  if(!room)return null;
  return {phase:room.phase,laps:room.laps,course:room.course,index:room.seat-1,seat:room.seat,joined:room.joined,invite:room.invite,
   canStart:room.seat===1&&(room.phase==='lobby'||room.phase==='done'&&finishAck)&&room.open&&!!room.other&&clockReady&&readyAck&&(directFresh()||liveFresh())&&clock()-remoteAt<3300,
   waitingForPeer:room.joined<2,connected:room.open,peerAnimal:room.other,error:room.error,
   connection:route(),
   countdown:room.phase==='count'?Math.ceil(Math.max(0,room.startAt-clock())/1000):0,
   racers:room.seat===1?racers:rendered,results:official,finishAck};
 }
 function emit(){onState(view());}
 function issue(code,fatal=false){
  if(!room)return;
  room.error=code;
  if(fatal){room.phase='closed';room.open=false;room.transport?.close();room.live?.reset();}
  onError(code);emit();
 }
 function resetRace(){
  local=empty();remote=empty();localJump=false;remoteJump=false;jumpSeq=0;jumpSeen=0;
  outgoingAt=-Infinity;remoteAt=-Infinity;helloAt=-Infinity;lastControl=-Infinity;hostSequence=0;guestSequence=0;lastPaintPacket=-Infinity;
  pings=new Map();pingN=0;bestRTT=Infinity;offset=0;clockReady=false;readyAck=false;startConfirmed=false;official=null;finishAck=false;
  racers=null;rendered=null;lis=null;previous=null;snapshotAt=0;idleAt=-Infinity;
 }
 function transport(roomNow){
  return transportFactory({gameId:roomNow.gameId,seat:roomNow.seat,secret:roomNow.secret,
   rtc:()=>rtc(rtcConfig(roomNow.stun)),clock,
   onOpen(){if(room!==roomNow)return;room.directOpen=true;room.directFailed=false;room.lastDirect=clock();room.open=true;room.error=null;remoteAt=clock();emit();},
   onClose(){if(room!==roomNow||closing||room.phase==='closed')return;
    room.directOpen=false;room.directFailed=true;
    if(!room.live||room.liveUnavailable)issue('direct_lost',true);
    else {if(room.joined===2)enqueue(['activate-live']);emit();}
   },
   onData(raw){if(room===roomNow&&!closing)data(raw,'direct');}
  });
 }
 function newRound(ids,grid=null){
  official=null;finishAck=false;startConfirmed=false;lis=null;previous=null;rendered=null;lastPaintPacket=-Infinity;
  local=empty();remote=empty();localJump=false;remoteJump=false;lastControl=-Infinity;
  outgoingAt=-Infinity;room.latest=null;room.finishSent=false;room.ackSent=false;
  return grid??createStates(ids);
 }
 function createStates(ids){
  if(!race?.createGrid||!race?.stepPack)throw Error('missing_race_rules');
  const states=race.createGrid(room.laps,ids,room.course);
  if(!Array.isArray(states)||states.length!==2)throw Error('invalid_race_grid');
  return states.map((g,i)=>Object.assign(g,{laps:room.laps,course:room.course,animal:ids[i],seat:i+1}));
 }
 function sync(){
  const t=clock(),z=room.transport;
  if(t-helloAt>=800&&room.phase==='lobby'){
   if(z.send(withCourse(['hello',room.animal,room.laps],room.course)))helloAt=t;
   if(room.seat===2&&room.other&&pings.size<12&&t-remoteAt<2500&&!startConfirmed){
    const id=++pingN;pings.set(id,t);z.send(['ping',id]);
   }
  }
 }
 function updateOfficial(order=null){
  official=racers.map((g,i)=>({seat:i+1,animal:g.animal,time:g.time,stars:g.stars}));
  official=order?order.map(i=>official[i-1]):official.sort((a,b)=>a.time-b.time||a.seat-b.seat);
  room.phase='done';emit();onFinish(official);
 }
 function data(raw,source='direct',round=room.round,sampleAge=0){
  let a;try{a=JSON.parse(raw);}catch{return;}
  if(!Array.isArray(a)||typeof a[0]!=='string')return;
  const [kind,p,q]=a,t=clock(),z=room.transport;
  const touch=()=>{remoteAt=t;if(source==='direct')room.lastDirect=t;};
  if(kind==='probe'&&source==='direct'&&a.length===3&&Number.isSafeInteger(p)&&p>0&&Number.isSafeInteger(q)&&q>=0&&q<=room.probeId){
   room.probes=true;room.lastProbe=Math.max(room.lastProbe,p);
   // A recently echoed nonce proves both directions work; delayed echoes or
   // just receiving traffic on one side must not suppress the fallback.
   if(q>0&&q>room.lastEcho&&room.probeId-q<=2){room.lastEcho=q;room.lastDirectAck=t;}
   room.lastDirect=t;return;
  }
  if(source==='control'&&(!['start','start-ack','final','finish-ack','activate-live'].includes(kind)||
    round!==room.round+(kind==='start'?1:0)))return;
  // An old build ignores this advertisement and keeps receiving the old tuple.
  if(kind===CUE_TAG&&a.length===1&&room.seat===1&&source!=='control'){room.peerCue=true;return;}
  if(kind==='activate-live'&&source==='control'&&a.length===1){room.preferLive=true;return;}
  if(kind==='idle'&&a.length===1&&room.phase==='done'){touch();}else if(kind==='hello'&&onCourse(a,3,room.course)&&animals.has(p)&&q===room.laps){
   if(room.other&&room.other!==p)return;
   touch();
   if(!room.other){room.other=p;z.send(withCourse(['hello',room.animal,room.laps],room.course));emit();}
  }else if(kind==='ping'&&a.length===2&&room.seat===1&&Number.isInteger(p)&&p>0&&p<1000&&room.phase==='lobby'){
   touch();z.send(['pong',p,t]);
  }else if(kind==='pong'&&a.length===3&&room.seat===2&&pings.has(p)&&finite(q,0,7*86400000)&&room.phase==='lobby'){
   touch();const began=pings.get(p);pings.delete(p);
   const rtt=t-began;
   if(rtt>=0&&rtt<=550&&rtt<bestRTT){bestRTT=rtt;offset=q-(t+began)/2;}
   if(bestRTT<Infinity&&pingN>=2){clockReady=true;if(room.course!=='oval')z.send([CUE_TAG]);z.send(['ready']);emit();}
  }else if(kind==='ready'&&a.length===1&&room.seat===1&&room.other&&room.phase==='lobby'){
   touch();clockReady=true;readyAck=true;emit();
  }else if(kind==='start'&&onCourse(a,3,room.course)&&room.seat===2&&['lobby','done'].includes(room.phase)&&room.other&&clockReady&&finite(p,0,7*86400000)&&q===room.laps){
   touch();const startAt=p-offset,nextRound=room.round+1,viaLive=source==='control';
   if(startAt<t+(viaLive?800:2300)||startAt>t+(viaLive?LIVE_START_LEAD+1500:4600)){issue('clock_unreliable',true);return;}
   if(!(viaLive?enqueue(['start-ack',p],nextRound):z.send(['start-ack',p]))){issue('direct_lost',true);return;}
   room.round=nextRound;
   racers=newRound([room.other,room.animal]);rendered=racers;room.startAt=startAt;room.phase='count';startConfirmed=true;
   emit();onStart(view());
  }else if(kind==='start-ack'&&a.length===2&&room.seat===1&&room.phase==='count'&&p===room.startAt){
   touch();startConfirmed=true;
  }else if(kind==='input'&&a.length===6&&room.seat===1&&['count','run','done'].includes(room.phase)){
   const [_,seq,gas,brake,steer,jump]=a;
   if(!Number.isSafeInteger(seq)||seq<=hostSequence||!finite(gas,0,1)||typeof brake!=='boolean'||!finite(steer,-1,1)||!Number.isSafeInteger(jump)||jump<jumpSeen||jump>100000)return;
   hostSequence=seq;touch();lastControl=t;remote=normalInput({gas,brake,steer});remoteJump=remoteJump||jump>jumpSeen;jumpSeen=jump;
  }else if((kind==='state'||kind==='final'&&source==='control')&&a.length===4&&room.seat===2&&['count','run','done'].includes(room.phase)){
   const final=kind==='final';
   if(!Number.isSafeInteger(p)||p<=guestSequence&&!final)return;
   const pack=decodePack(q,race,lis??racers),order=a[3];
   if(!pack||final&&!pack.every(g=>g.done)||pack.every(g=>g.done)&&(!Array.isArray(order)||order.length!==2||![[1,2],[2,1]].some(ids=>ids[0]===order[0]&&ids[1]===order[1]))||pack.some((g,i)=>g.done&&Math.abs(g.s-race.total*room.laps)>.02||lis?.[i].done&&!g.done))return;
   touch();guestSequence=Math.max(guestSequence,p);
   if(room.phase!=='done'){
    // Start from the actually shown position when switching sources.
    previous=rendered??lis??racers;lis=pack.map((g,i)=>({...racers[i],...g,impact:Math.max(0,g.impact-sampleAge/1000)}));snapshotAt=t;
    room.paintWindow=source==='live'?285:105;
    if(lis.every(g=>g.done)&&source!=='live'){
     racers=lis;rendered=lis;updateOfficial(order);
    }
   }
   if(room.phase==='done'){
    if(final){if(!room.ackSent)room.ackSent=enqueue(['finish-ack']);}
    else if(source==='direct')z.send(['finish-ack']);
    emit();
   }
  }else if(kind==='finish-ack'&&a.length===1&&room.seat===1&&room.phase==='done'){
   touch();finishAck=true;emit();
  }
 }
 function start(){
  if(!view()?.canStart)return false;
  let direct=directFresh(),startAt=clock()+(direct?3600:LIVE_START_LEAD);const round=room.round+1;
  const ids=[room.animal,room.other];let grid;
  try{grid=createStates(ids);}
  catch{issue('invalid_race_grid',true);return false;}
  if(direct&&!room.transport.send(withCourse(['start',startAt,room.laps],room.course))){direct=false;startAt=clock()+LIVE_START_LEAD;}
  if(!direct&&(!liveFresh()||!enqueue(withCourse(['start',startAt,room.laps],room.course),round)))return false;
  racers=newRound(ids,grid);room.round=round;room.startAt=startAt;room.phase='count';emit();onStart(view());return true;
 }
 function paintGuest(t){
  if(!lis)return;
  const mix=clamp((t-snapshotAt)/(room.paintWindow||105),0,1);
  rendered=lis.map((g,i)=>{
   const a=previous[i],value={...g,impact:Math.max(0,g.impact-(t-snapshotAt)/1000)};
   for(const k of ['s','lane','speed','stride','height','jumpTime'])value[k]=a[k]+(g[k]-a[k])*mix;
   if(room.course==='squirrels')for(const k of ['squirrelRide','squirrelOff','nutTime']){
    if(a[k]>0&&g[k]>0&&g[k]<=a[k])value[k]=a[k]+(g[k]-a[k])*mix;
    else if(g[k]>0&&mix<1)value[k]=g[k]; // Show a newly observed action as soon as it arrives.
   }
   if(race.course?.(room.course).feature&&!g.done){
    value.time=a.time+(g.time-a.time)*mix;
    const h=race.featureAt?.(room.course,g.s);
    // Both samples are standing on the same board. Evaluate its position at
    // the same smoothed clock the canvas uses instead of lagging behind it.
    if(h?.kind==='rafts')for(const [key,duration] of [['recoveryTime',race.raftRescueTime],['boardTime',race.raftBoardTime]]){
     const x=a[key],y=g[key];
     if(x!=null&&y!=null)value[key]=x+(y-x)*mix;
     else if(y!=null&&g.time-value.time<=y+.01)value[key]=Math.max(0,y-(g.time-value.time));
     else if(x!=null&&x+(value.time-a.time)<duration&&mix<1)value[key]=x+(value.time-a.time);
     else value[key]=null;
    }
    if(h&&h.kind!=='eagle'&&a.recoveryTime==null&&g.recoveryTime==null&&a.boardTime==null&&g.boardTime==null&&!a.jumpTime&&!g.jumpTime&&!a.speed&&!g.speed&&!race.raftWet?.(h,a)&&!race.raftWet?.(h,g)){
     const first=race.platformAt?.(h,a.s,a.lane,a.time),last=race.platformAt?.(h,g.s,g.lane,g.time);
     if(first&&last&&first.index===last.index){
      const deck=h.kind==='ferry'?race.ferryPose(h,value.time):race.raftPose(h,value.time,last.index);
      value.lane=deck.lane+(a.lane-first.lane)*(1-mix)+(g.lane-last.lane)*mix;
      value.s=deck.s+(a.s-first.s)*(1-mix)+(g.s-last.s)*mix;
     }
    }
   }
   return value;
  });
 }
 function tick(dt,input){
  if(input!==undefined)setInput(input);
  if(!room||closing)return view();
  const t=clock();
  if(background()){room.wasHidden=true;return view();}
  if(room.wasHidden||t-room.lastTick>1500)room.recoverUntil=t+4000;
  room.wasHidden=false;room.lastTick=t;probe(t);
  if(room.phase==='lobby'){
   if(t>pumpDeadline&&!clockReady){
    issue(room.open?'clock_unreliable':'direct_unavailable',true);return view();
   }
   if(room.directOpen)sync();
   return view();
  }
  if(!['count','run','done'].includes(room.phase))return view();
  if(room.phase==='done'&&t-idleAt>=950&&room.transport.send(['idle']))idleAt=t;
  if(t>=room.recoverUntil&&t-remoteAt>(room.live&&!room.liveUnavailable?11000:3600)){issue('peer_timeout',true);return view();}
  if(room.phase==='count'&&t>=room.startAt){
   if(!startConfirmed){issue('clock_unreliable',true);return view();}
   room.phase='run';
  }
  if(room.seat===1){
   if(room.phase==='run'&&(directFresh(t)||liveFresh(t))){
    const other=t-lastControl>(directFresh(t)?440:1000)?{...empty(),brake:true}:remote;
    try{race.stepPack(racers,clamp(dt,0,.1),[{...local,jump:localJump},{...other,jump:remoteJump}]);}
    catch{issue('invalid_race_grid',true);return view();}
    localJump=false;remoteJump=false;
    if(racers.every(g=>g.done))updateOfficial();
   }
   if(t-lastPaintPacket>=95&&(room.phase!=='done'||!finishAck)){
    const state=['state',++guestSequence,encodePack(racers,room.peerCue&&room.phase==='run'),official?.map(g=>g.seat)??null];
    if(room.phase==='done'&&!directFresh(t)&&!room.finishSent)room.finishSent=enqueue(['final',...state.slice(1)]);
    if(movement(state))lastPaintPacket=t;
   }
  }else{
   if(room.phase!=='done'&&t-outgoingAt>=70){
    if(movement(['input',++hostSequence,local.gas,local.brake,local.steer,jumpSeq]))outgoingAt=t;
   }
   if(room.phase!=='done')paintGuest(t);
  }
  const v=view();onState(v);return v;
 }
 function setInput(input){
  if(!['count','run'].includes(room?.phase))return;
  local=normalInput(input);
  if(local.jump){localJump=true;jumpSeq++;}
 }
 async function pump(){
  if(!room||busy||closing)return;
  const t=clock();if(t<pollAt||background())return;
  if(room.phase==='lobby'&&t>pumpDeadline&&!room.open&&room.joined===2){issue('direct_unavailable',true);return;}
  if(room.phase==='closed')return;
  busy=true;
  try{
   const session=relay.getSession();
   if(session.pending){await relay.sendPending();}
   const critical=room.controls[0],out=room.transport.next();
   if(critical){
    const sealed=await room.cipher.seal(CONTROL_TAG,room.seat,[critical.round,critical.packet]);
    if(!sealed)throw Error('relay_retry');
    relay.queue(sealed,relayState());room.controls.shift();await relay.sendPending();
   }else if(out){
    relay.queue(out,relayState());room.transport.shift();await relay.sendPending();
   }
   const packet=await relay.poll(),s=relay.getSession();
   room.joined=packet.joined;
   if(s.ready&&!room.startedHandshake){
    room.startedHandshake=true;room.joinedAt=clock();pumpDeadline=clock()+55000;room.transport.begin();
   }
   for(const msg of packet.messages){
    if(msg.from===3-room.seat&&msg.data.startsWith(CONTROL_TAG)){
     const a=await room.cipher.open(CONTROL_TAG,msg.from,msg.data);
     if(Array.isArray(a)&&a.length===2&&Number.isSafeInteger(a[0])&&Array.isArray(a[1]))data(JSON.stringify(a[1]),'control',a[0]);
    }else await room.transport.accept(msg.data,msg.from);
    relay.accept(msg.id,relayState());
   }
   if(relay.getSession().ackPending)await relay.ackReceived();
   pollAt=clock()+(room.controls.length?0:directFresh()?6000:room.open?1200:2200);retry=0;
   if(room.error==='relay_retry'){room.error=null;emit();}
   if(room.phase==='lobby')emit();
  }catch(e){
   if(room.phase==='closed')return;
   if(e?.status===404||e?.status===410||['unknown_game','game_not_found','room_required'].includes(e?.code)){issue('room_gone',true);return;}
   retry=Math.min(30000,Math.max(3000,retry*2,(e?.retryAfter||0)*1000));pollAt=clock()+retry;
   // The direct race can continue even if its signaling relay is temporarily unreachable.
   if(!room.open&&room.error!=='relay_retry')issue('relay_retry');
  }finally{busy=false;}
 }
 function automate(){
  if(!auto||nextTimer!==null)return;
  function loop(){
   nextTimer=null;
   if(!room||closing)return;
   pump().finally(()=>{if(room&&!closing&&room.phase!=='closed')nextTimer=setTimeout(loop,400);});
  }
  nextTimer=setTimeout(loop,0);
  function liveLoop(){
   liveTimer=null;
   if(!room||closing||room.phase==='closed')return;
   pumpLive();
   liveTimer=setTimeout(liveLoop,100);
  }
  if(room.live)liveTimer=setTimeout(liveLoop,100);
 }
 function install(s,p){
  resetRace();
  room={seat:s.playerId,gameId:s.gameId,secret:p.secret,animal:p.animal,laps:p.laps,course:p.course||'oval',joined:s.joined,
   invite:s.playerId===1?c.link(s,p.secret,roomRules(p.laps,p.course),href):null,
   open:false,error:null,phase:'lobby',startAt:0,other:null,startedHandshake:false,transport:null,
   stun:p.stun===true,round:0,joinedAt:Infinity,directOpen:false,directFailed:false,preferLive:false,lastDirect:-Infinity,
   probes:false,probeAt:-Infinity,probeId:0,lastProbe:0,lastEcho:0,lastDirectAck:-Infinity,
   cipher:createCipher(p.secret,s.gameId),controls:[],latest:null,liveSeq:0,liveReceived:0,liveAttempt:-Infinity,
   lastLive:-Infinity,liveUnavailable:false,liveOffset:-Infinity,clockSamples:0,peerCue:false,paintWindow:105,live:null,wasHidden:false,lastTick:clock(),recoverUntil:0};
  room.live=roomLiveClient(room);room.transport=transport(room);
  pumpDeadline=Infinity;pollAt=0;retry=0;emit();automate();return view();
 }
 function allowed(){
  return !!(relay&&c&&race?.createGrid&&race?.stepPack&&href&&root.crypto?.subtle&&
    (options.rtc||root.RTCPeerConnection||options.transportFactory||liveFactory)&&!['file:','null'].includes(root.location?.protocol));
 }
 async function enter(which,invite,settings={}){
  if(!allowed())throw Error('online_unavailable');
  if(room||opening||relay.getSession())throw Error('room_already_open');
  opening=true;
  try{
   if(which==='join'&&(!invite||!rules(invite.rules)||!root.Game4M3Invite.gameIdOk(invite.gameId)||
      !root.Game4M3Invite.joinKeyOk(invite.joinKey)||!root.Game4M3Invite.roomKeyOk(invite.roomKey)))throw Error('invalid_invite');
   const courseId=which==='join'?(invite?.rules[2]||'oval'):(race.course?.(settings.course).id??'oval');
   const p={type:'tier-online-v1',course:courseId,secret:invite?.roomKey??b64(crypto.getRandomValues(new Uint8Array(32))),
    animal:animal(settings.animal),laps:invite?.rules[1]??(race.lapCount?.(settings.laps,courseId)??Math.round(clamp(settings.laps||1,1,5))),stun:settings.stun===true};
   const s=which==='join'?await relay.join(invite.gameId,invite.joinKey,p):await relay.create(2,p);
   return install(s,p);
  }finally{opening=false;}
 }
 async function close({discard=false}={}){
  if(opening||closing)return false;
  closing=true;clearTimeout(nextTimer);nextTimer=null;clearTimeout(liveTimer);liveTimer=null;room?.live?.reset();
  try{
   if(!relay?.getSession())return true;
   // Do not race an in-flight authenticated relay operation.
   for(let i=0;busy&&i<135;i++)await new Promise(r=>setTimeout(r,100));
   if(busy)throw Error('relay_retry');
   const finish=room?.seat===1&&room.phase==='done'&&finishAck;
   if(finish)await relay.finish();
   else await relay.abort();
   return true;
  }catch(e){
   if(discard||[404,410].includes(e?.status)){
    try{relay.clear();}catch{}return true;
   }
   onError(e?.code??'relay_retry');return false;
  }finally{
   room?.transport.close();room=null;closing=false;resetRace();emit();onClosed();
  }
 }
 return Object.freeze({available:allowed,hasSaved:saved,readInvite:stripInvite,
  parseInvite:value=>typeof value==='string'?c?.scan(value,[href])??null:value,
  privacyUrl:lang=>root.Game4M3Invite?.privacyUrl(lang),
  createRoom:settings=>enter('create',null,settings),joinRoom:(invite,settings)=>enter('join',invite,settings),
  setInput,tick,pump,pumpLive,start,close,view});
}
const api=Object.freeze({create,stripInvite,encodePack,decodePack,normalInput,createTransport,createCipher,rtcConfig});
if(typeof module==='object'&&module.exports)module.exports=api;
else root.TierOnline=api;
})(globalThis);
