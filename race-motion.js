/* Ephemeral, render-only positions. The reliable relay still owns starts,
   departures, official results and any deliberately delayed spectator state. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.HamsterRaceMotion=api;
})(globalThis,()=>{
 'use strict';
 const STALE=1250,HORIZON=500, BUFFER=300;
 const enc=new TextEncoder(),dec=new TextDecoder();
 const poses=['run','climb','drop','tunnel','hide','wheel','raft'];
 const tag='HML1:';
 const b64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
 const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
 const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 function sample(v,round){
  if(!Array.isArray(v)||v.length!==5||v[0]!==round||!int(v[1],0,1200000)||
     !int(v[2],0,10000)||!int(v[3],-400,400)||!int(v[4],0,poses.length-1))return null;
  return {elapsedMs:v[1],x:v[2],y:v[3],pose:poses[v[4]]};
 }
 function codec(room,cryptoApi=globalThis.crypto){
  const encrypted=!!room.secret;
  const key=encrypted?Promise.resolve().then(()=>cryptoApi.subtle.importKey('raw',bytes(room.secret),{name:'AES-GCM'},false,['encrypt','decrypt'])):null;
  // We do not downgrade a room that has a profile key to plaintext.
  key?.catch(()=>{});
  const context=seat=>enc.encode(tag+room.gameId+':'+room.round+':'+seat);
  return Object.freeze({
   async write(s){
    const raw=JSON.stringify([room.round,s.elapsedMs,s.x,s.y,poses.indexOf(s.pose)]);
    if(!encrypted)return raw;
    const iv=cryptoApi.getRandomValues(new Uint8Array(12));
    const data=await cryptoApi.subtle.encrypt({name:'AES-GCM',iv,additionalData:context(room.seat)},await key,enc.encode(raw));
    return tag+b64(iv)+'.'+b64(new Uint8Array(data));
   },
   async read(raw,seat){
    if(typeof raw!=='string'||raw.length>512)return null;
    try{
     if(!encrypted)return sample(JSON.parse(raw),room.round);
     const m=/^HML1:([-_A-Za-z0-9]{16})\.([-_A-Za-z0-9]{20,256})$/.exec(raw);
     if(!m)return null;
     const plain=await cryptoApi.subtle.decrypt({name:'AES-GCM',iv:bytes(m[1]),additionalData:context(seat)},await key,bytes(m[2]));
     return sample(JSON.parse(dec.decode(plain)),room.round);
    }catch{return null;}
   }
  });
 }
 // Prefer speed derived from the runner's elapsed time, not packet timing.
 // A capture/reset or major pose change is a discontinuity, not a velocity.
 const blendable=(a,b)=>a.pose===b.pose&&Math.abs(b.x-a.x)<=220&&Math.abs(b.y-a.y)<=140;
 const slowBlendable=(a,b)=>a.pose===b.pose&&Math.abs(b.y-a.y)<=140&&b.x>=a.x-140&&
   b.x-a.x<=Math.min(1350,60+Math.max(0,b.elapsedMs-a.elapsedMs)*.28);
 function create(){
  const peers=new Map(), parking=new Map(), queued=new Map();
  const ready=(seat,t)=>t-(peers.get(seat)?.at??-Infinity)<=STALE;
  const capture=(seat,p,source)=>{if(p&&(p.elapsedMs>=(parking.get(seat)?.frame.elapsedMs??-1)))parking.set(seat,{frame:p,source});};
  function insert(seat,p,at,receivedAt,maxElapsed){
   if(!p||!Number.isFinite(at)||p.elapsedMs>maxElapsed||receivedAt-at>STALE)return;
   const frames=peers.get(seat);
   if(frames&&p.elapsedMs<=frames.last.elapsedMs)return;
   const frame={...p,at:Math.max(at,frames?.at??at)};
   const history=(frames?.history??[]).concat(frame).slice(-5);
   peers.set(seat,{at:frame.at,last:frame,history});
  }
  function livePosition(seat,t){
   const flags=peers.get(seat);
   if(!flags)return null;
   const last=flags.last, frames=flags.history, when=t-BUFFER;
   let a=frames[0],b=null;
   for(let i=1;i<frames.length;i++){
    if(when<frames[i].at){b=frames[i];break;}
    a=frames[i];
   }
   if(b){
    const ratio=Math.max(0,Math.min(1,(when-a.at)/Math.max(1,b.at-a.at)));
    const same=blendable(a,b);
    return {...a,elapsedMs:last.elapsedMs,x:same?a.x+(b.x-a.x)*ratio:a.x,
     y:same?a.y+(b.y-a.y)*ratio:a.y,moving:same&&(a.x!==b.x||a.y!==b.y)};
   }
   const prev=frames.at(-2);
   const elapsed=Math.max(0,when-last.at);
   if(!prev||!blendable(prev,last)||elapsed===0)return {...last,moving:false};
   const dt=last.elapsedMs-prev.elapsedMs;
   if(dt<60||dt>900)return {...last,moving:false};
   const future=Math.min(elapsed,HORIZON), vx=Math.max(-.48,Math.min(.48,(last.x-prev.x)/dt)),vy=Math.max(-.35,Math.min(.35,(last.y-prev.y)/dt));
   return {...last,x:Math.max(0,Math.min(10000,last.x+vx*future)),y:Math.max(-400,Math.min(400,last.y+vy*future)),
    moving:elapsed<HORIZON&&(vx!==0||vy!==0)};
  }
  function slowPosition(seat,p,t){
   if(!p)return null;
   let pair=queued.get(seat);
   const displayed=parking.get(seat);
   if(!pair||p.elapsedMs>pair.last.elapsedMs||displayed&&displayed.source!=='slow'){
    // Queue updates resume from the position actually shown, even if the
    // last queue packet was rendered earlier under another transport.
    pair={last:p,previous:displayed?.frame??null,at:t};
    queued.set(seat,pair);
   }
   const {last,previous,at}=pair;
   if(!previous||!slowBlendable(previous,last))return {...last,moving:false};
   const ratio=Math.min(1,Math.max(0,(t-at)/320));
   return {...last,x:previous.x+(last.x-previous.x)*ratio,y:previous.y+(last.y-previous.y)*ratio,
    moving:ratio<1&&(previous.x!==last.x||previous.y!==last.y)};
  }
  function position(seat,baseline,t,direct=null){
   const parked=parking.get(seat)?.frame;
   const newest=Math.max(baseline?.elapsedMs??-1,parked?.elapsedMs??-1);
   if(direct&&direct.elapsedMs>=newest){capture(seat,direct,'direct');return direct;}
   const fast=livePosition(seat,t);
   // Freeze a disconnected runner rather than snapping back to an old queue
   // packet. A sufficiently recent queue packet takes over normally.
   if(fast&&fast.elapsedMs>=newest&&(ready(seat,t)||fast.elapsedMs>(baseline?.elapsedMs??-1))){
    capture(seat,fast,'fast');return fast;
   }
   if((parked?.elapsedMs??-1)>(baseline?.elapsedMs??-1))return {...parked,moving:false};
   const slow=slowPosition(seat,baseline,t);
   if(slow)capture(seat,slow,'slow');
   return slow;
  }
  return Object.freeze({insert,ready,position,clear(){peers.clear();parking.clear();queued.clear();}});
 }
 return Object.freeze({codec,create});
});
