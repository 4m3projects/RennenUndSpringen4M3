/* Optional motion channel for two players. Game4M3 always retains the baseline
   progress, countdown and official results. Cloudflare STUN is opt-in only; TURN is never configured. */
const HamsterRaceDirect=(()=>{
'use strict';
const FREE_STUN='stun:stun.cloudflare.com:3478';
const TAG='HRD1:',PART=850,MAX_PARTS=5,WAIT=24000,FRESH=850;
const poses=new Set(['run','climb','drop','tunnel','wheel','raft','hide']);
const encoder=new TextEncoder(),decoder=new TextDecoder();
const b64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const finite=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
const sampleOk=a=>Array.isArray(a)&&a.length===4&&finite(a[0],0,1200000)&&finite(a[1],0,10000)&&finite(a[2],-400,400)&&poses.has(a[3]);
function create({stun=false,rtc=config=>new RTCPeerConnection(config),now=()=>performance.now(),enabled=!!globalThis.RTCPeerConnection&&!!globalThis.crypto?.subtle}={}){
 let room=null,key=null,pc=null,channel=null,deadline=0,id='',attempted=false,opened=false,sentAt=-Infinity;
 let outgoing=[],inbound=null,previous=null,latest=null,ownElapsed=-1,ackSentAt=-Infinity,peerEchoAt=-Infinity;
 const aad=(room,seat)=>encoder.encode(TAG+room.gameId+':'+seat);
 function closeTransport(){
  const old=pc;pc=null;channel=null;deadline=0;opened=false;outgoing=[];inbound=null;peerEchoAt=-Infinity;
  try{old?.close();}catch{}
 }
 function reset(){closeTransport();room=null;key=null;id='';attempted=false;sentAt=-Infinity;ackSentAt=-Infinity;ownElapsed=-1;previous=null;latest=null;}
 function bind(c,connection){
  if(pc!==connection||c.label!=='hamster-motion-v1')return;
  channel=c;
  c.onopen=()=>{if(channel===c){opened=true;outgoing=[];}};
  c.onclose=()=>{if(channel===c)closeTransport();};
  c.onmessage=e=>{
   if(channel!==c||typeof e.data!=='string'||e.data.length>100)return;
   try{
    const a=JSON.parse(e.data);
    if(Array.isArray(a)&&a.length===2&&a[0]==='a'&&finite(a[1],0,1200000)&&a[1]<=ownElapsed&&a[1]>=ownElapsed-1000){
     peerEchoAt=now();return;
    }
    if(!sampleOk(a)||latest&&a[0]<=latest.elapsedMs)return;
    previous=latest;latest={elapsedMs:a[0],x:a[1],y:a[2],pose:a[3],at:now()};
   }catch{}
  };
 }
 function connect(){
  const c=rtc({iceServers:stun===true?[{urls:FREE_STUN}]:[]});
  pc=c;deadline=now()+WAIT;
  c.onconnectionstatechange=()=>{if(pc===c&&['failed','closed'].includes(c.connectionState))closeTransport();};
  return c;
 }
 async function gathered(c){
  if(c.iceGatheringState==='complete')return;
  await new Promise(resolve=>{
   let timer;
   const done=()=>{clearTimeout(timer);c.removeEventListener('icegatheringstatechange',changed);resolve();};
   const changed=()=>{if(c.iceGatheringState==='complete')done();};
   timer=setTimeout(done,2800);
   c.addEventListener('icegatheringstatechange',changed);
  });
 }
 async function offerParts(c,type){
  await gathered(c);
  if(pc!==c)return;
  const sdp=c.localDescription?.sdp;
  if(typeof sdp!=='string'||!/^a=candidate:/m.test(sdp)||sdp.length>PART*MAX_PARTS){closeTransport();return;}
  const target=room,count=Math.ceil(sdp.length/PART),next=[];
  for(let i=0;i<count;i++){
   const iv=crypto.getRandomValues(new Uint8Array(12));
   const part=encoder.encode(JSON.stringify([id,type,i,count,sdp.slice(i*PART,(i+1)*PART)]));
   const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(target,target.seat)},await key,part);
   next.push(TAG+b64(iv)+'.'+b64(new Uint8Array(encrypted)));
  }
  if(pc===c&&room===target)outgoing.push(...next);
 }
 function prepare(info){
  if(!enabled)return;
  if(!info||!info.ready||info.seats!==2||!/^[-_A-Za-z0-9]{43}$/.test(info.secret)){
   if(room)reset();
   return;
  }
  if(room&&room.gameId!==info.gameId)reset();
  if(!room){
   room=info;
   key=crypto.subtle.importKey('raw',bytes(info.secret),{name:'AES-GCM'},false,['encrypt','decrypt']);
   // Install a rejection handler even when the remote browser never joins.
   key.catch(()=>{});
  }
  if(pc&&!opened&&now()>=deadline)closeTransport();
  if(info.seat!==1||attempted)return;
  attempted=true;
  const target=room;
  (async()=>{
   const c=connect();id=b64(crypto.getRandomValues(new Uint8Array(9)));
   bind(c.createDataChannel('hamster-motion-v1',{ordered:false,maxRetransmits:0}),c);
   await c.setLocalDescription(await c.createOffer());await offerParts(c,'offer');
  })().catch(()=>{if(room===target)closeTransport();});
 }
 async function accept(raw,from){
  const target=room;
  if(!target||!raw.startsWith(TAG)||from!==3-target.seat)return;
  const m=/^HRD1:([-_A-Za-z0-9]{16})\.([-_A-Za-z0-9]{20,1850})$/.exec(raw);
  if(!m)return;
  try{
   const dec=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(m[1]),additionalData:aad(target,from)},await key,bytes(m[2]));
   if(room!==target)return;
   const [nonce,type,i,n,part]=JSON.parse(decoder.decode(dec));
   if(!/^[-_A-Za-z0-9]{12}$/.test(nonce)||type!==(target.seat===1?'answer':'offer')||
      !Number.isInteger(i)||!Number.isInteger(n)||i<0||i>=n||n>MAX_PARTS||typeof part!=='string'||part.length>PART)return;
   if(target.seat===1&&(!pc||id!==nonce||pc.remoteDescription)||target.seat===2&&attempted)return;
   if(!inbound)inbound={nonce,parts:Array(n).fill(null),until:now()+12000};
   if(inbound.nonce!==nonce||inbound.parts.length!==n||now()>inbound.until)return;
   inbound.parts[i]=part;
   if(inbound.parts.some(p=>p===null))return;
   const sdp=inbound.parts.join('');inbound=null;
   if(!sdp.startsWith('v=0')||!/^a=candidate:/m.test(sdp))return;
   if(type==='offer'){attempted=true;id=nonce;}
   (async()=>{
    const c=type==='offer'?connect():pc;
    if(!c)return;
    if(type==='offer')c.ondatachannel=e=>bind(e.channel,c);
    await c.setRemoteDescription({type,sdp});
    if(type==='offer'){await c.setLocalDescription(await c.createAnswer());await offerParts(c,'answer');}
   })().catch(()=>{if(room===target)closeTransport();});
  }catch{}
 }
 function send(p){
  const t=now();
  if(!opened||channel?.readyState!=='open'||channel.bufferedAmount>4096||t-sentAt<100)return;
  try{
   ownElapsed=p.elapsedMs;
   channel.send(JSON.stringify([p.elapsedMs,p.x,p.y,p.pose]));sentAt=t;
   // Old clients ignore this additional packet and still receive the same
   // four-element motion frames. Echo proves the opposite path is live.
   if(latest&&t-latest.at<=FRESH&&t-ackSentAt>=250){channel.send(JSON.stringify(['a',latest.elapsedMs]));ackSentAt=t;}
  }catch{closeTransport();}
 }
 function position(relay=null,maxElapsed=1200000){
  if(!latest||latest.elapsedMs>maxElapsed||relay&&relay.elapsedMs>=latest.elapsedMs)return relay;
  const t=now();
  if(!opened||t-latest.at>FRESH||!previous||latest.pose!==previous.pose)return latest;
  const mix=Math.min(1,Math.max(0,(t-latest.at)/100));
  return {...latest,x:previous.x+(latest.x-previous.x)*mix,y:previous.y+(latest.y-previous.y)*mix};
 }
 function status(){
  if(opened&&channel?.readyState==='open'&&latest&&now()-latest.at<=FRESH)return 'direct';
  return pc&&!opened?'connecting':'fallback';
 }
 return Object.freeze({prepare,accept,send,position,status,duplex:()=>status()==='direct'&&now()-peerEchoAt<=FRESH,reset,next:()=>outgoing[0]??null,shift:()=>outgoing.shift()});
}
return {create,isSignal:s=>typeof s==='string'&&s.startsWith(TAG)};
})();
if(typeof module!=='undefined')module.exports=HamsterRaceDirect;
