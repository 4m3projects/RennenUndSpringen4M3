/* Best-effort transient HTTP samples. No requests on construction and no
   dependency on the reliable queue's lock, sequence, session persistence or ACK. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.Game4M3Live=api;
})(globalThis,()=>{
 'use strict';
 const ENDPOINT='https://api.game4m3.net/', MAX_AGE=5000, encoder=new TextEncoder();
 const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 const textOk=s=>typeof s==='string'&&s.length>0&&s.length<=512&&encoder.encode(s).length<=512;
 function create({fetchFn=(...a)=>globalThis.fetch(...a),now=Date.now,endpoint=ENDPOINT,timeoutMs=2500,onAvailable=()=>{}}={}){
  let room='',job=null,epoch=0,paused=true,nextAt=0,failures=0,supported=null,capabilityAt=0,disabled=false,reported=null;
  function cancel(){
   epoch++;
   job?.abort();
  }
  function suspend(){
   if(paused)return;
   paused=true;cancel();
  }
  function report(value){
   if(reported===value)return;
   reported=value;
   try{onAvailable(value);}catch{}
  }
  function reset(){
   suspend();reported=null;room='';nextAt=0;failures=0;disabled=false;
  }
  function step(info,{enabled=true,write,receive}={}){
   if(!enabled){suspend();return false;}
   if(!/^[1-9][0-9]{9}$/.test(info?.gameId??'')||!/^[a-f0-9]{64}$/.test(info?.token??'')||
      !int(info.seats,2,8)||!int(info.playerId,1,info.seats))return false;
   const fingerprint=info.gameId+':'+info.playerId+':'+info.token;
   if(room!==fingerprint){reset();room=fingerprint;}
   const t=now();
   paused=false;
   if(supported===false&&t<capabilityAt)report(false);
   if(job||disabled||t<nextAt||supported===false&&t<capabilityAt)return false;
   const controller=new AbortController(), signal=controller.signal, run=epoch;
   job=controller;
   const cadence=info.seats>4?500:250;
   nextAt=t+cadence;
   const alive=()=>run===epoch&&!paused&&!signal.aborted;
   const options={cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal};
   function slow(response){
    const value=response?.headers?.get?.('Retry-After');
    const seconds=Number(value);
    const delay=value?(Number.isFinite(seconds)?seconds*1000:Date.parse(value)-now()):0;
    const backoff=Math.min(30000,Math.max(1000,1000*2**Math.min(5,failures++)));
    nextAt=Math.max(nextAt,now()+Math.max(backoff,Number.isFinite(delay)?Math.max(0,delay):0));
   }
   const timeout=setTimeout(()=>controller.abort(),timeoutMs);
   (async()=>{
    if(supported!==true){
     const response=await fetchFn(endpoint,options);
     if(!alive())return;
     if(!response.ok){slow(response);return;}
     supported=(await response.json())?.live===true;
     if(!alive())return;
     if(!supported){capabilityAt=now()+60000;report(false);return;}
    }
    report(true);
    const raw=await write?.();
    if(!alive())return;
    if(raw!==undefined&&!textOk(raw)){slow();return;}
    const started=now();
    nextAt=Math.max(nextAt,started+cadence);
    const response=await fetchFn(endpoint,{...options,method:'POST',
     headers:{'Content-Type':'application/json','X-Game4M3-Token':info.token},
     body:JSON.stringify({action:'live',gameId:info.gameId,...(raw===undefined?{}:{data:raw})})});
    if(!alive())return;
    if(!response.ok){
     // An outdated endpoint or unsupported room needs only the independent
     // reliable channel; a temporary overload follows Retry-After.
     if([400,401,403,404,501].includes(response.status)){disabled=true;report(false);}
     else slow(response);
     return;
    }
    const body=await response.json(), receivedAt=now(), transit=Math.max(0,(receivedAt-started)/2);
    if(!alive())return;
    if(body?.playerId!==info.playerId||typeof body.stored!=='boolean'||!Array.isArray(body.live)||body.live.length>=info.seats){
     slow();return;
    }
    failures=0;
    for(const entry of body.live){
     if(!alive())return;
     if(!int(entry?.from,1,info.seats)||entry.from===info.playerId||!textOk(entry.data)||!int(entry.age,0,MAX_AGE))continue;
     await receive?.({...entry},receivedAt,transit,alive);
    }
   })().catch(()=>{
    if(run===epoch&&!paused)slow();
   }).finally(()=>{
    clearTimeout(timeout);
    if(job===controller)job=null;
   });
   return true;
  }
  return Object.freeze({step,suspend,reset});
 }
 return Object.freeze({create});
});
