'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const Race=require('./tier-rules.js');
globalThis.Game4M3Invite=require('./online/game4m3-invite.js');
const {create,createCipher,rtcConfig,encodePack}=require('./tier-online.js');
const Live=require('./game4m3-live.js');
function network({direct=false,capable=true,legacyGuest=false,course='oval',laps=1}={}){
 let time=0,count=0,sequence=0,finish=0;
 const id='1000009999',joinKey='ae'.repeat(32);
 const href='https://example.test/rennen-und-springen/tierrennen.html';
 const messages=[],net=[],inFlight=new Set(),live=[],latest={},peers=[],contexts=[],log=[],timers=[];
 const disabled=new Set(),background=new Set(),delays=new Map();
 const directActive=seat=>direct&&!disabled.has(seat);
 function receipt(body,status=200,headers={}){return {ok:status<300,status,json:async()=>body,headers:new Headers(headers)};}
 function proxy(seat){
  return async (url,options={})=>{
   assert.equal(new URL(url).hostname,'api.game4m3.net');
   if(options.method!=='POST'){log.push(['capability',seat]);return receipt({ok:true,...(capable?{live:true}:{})});}
   assert.equal(inFlight.has(seat),false,'no concurrent fast requests for one seat');
   inFlight.add(seat);
   const request=JSON.parse(options.body),other=3-seat;
   assert.equal(options.headers['X-Game4M3-Token'],String(seat).repeat(64));
   assert.equal(request.action,'live');assert.equal(request.gameId,id);
   const events={time,seat,data:request.data};live.push(events);
   if(request.data!==undefined){
    assert.ok(new TextEncoder().encode(request.data).length<=512);
    assert.match(request.data,/^TRL1:/);
    assert.throws(()=>JSON.parse(request.data));
    latest[seat]={data:request.data,time};
   }
   const reply=receipt({playerId:seat,stored:!!request.data,live:latest[other]?[{from:other,data:latest[other].data,age:time-latest[other].time}]:[]});
   const pause=delays.get(seat);
   if(pause)await new Promise(resolve=>timers.push({resolve,when:time+pause}));
   inFlight.delete(seat);return reply;
  };
 }
 function relay(seat){
  let s=null;
  function open(p){s={playerId:seat,gameId:id,joinKey:seat===1?joinKey:null,token:String(seat).repeat(64),
   joined:++count,gameState:p,pending:null,receivedThrough:0};return s;}
  return {
   getSession:()=>s,create(n,p){assert.equal(n,2);return open(p);},join(g,k,p){assert.equal(g,id);assert.equal(k,joinKey);return open(p);},
   poll(){s.ready=count===2;s.joined=count;return {joined:count,messages:messages.filter(m=>m.from!==seat&&m.id>s.receivedThrough)};},
   queue(data,p){s.pending={data};s.gameState=p;},sendPending(){const {data}=s.pending;messages.push({from:seat,id:++sequence,data});s.pending=null;},
   accept(n){s.receivedThrough=n;s.ackPending=true;},ackReceived(){s.ackPending=false;},finish(){finish++;s=null;},abort(){s=null;},clear(){s=null;}
  };
 }
 function directTransport(o){
  peers[o.seat]=o;
  let queue=[];
  return {
   begin(){if(direct&&o.seat===1)queue.push('direct-offer');else if(!direct&&o.seat===1)o.onClose();},
   accept(p){if(o.seat===2&&p==='direct-offer')queue.push('direct-answer');else if(o.seat===1&&p==='direct-answer')for(const q of [1,2])peers[q].onOpen();},
   next:()=>queue[0]??null,shift:()=>queue.shift(),close(){queue=[];},
   send(p){if(!directActive(o.seat))return false;if(legacyGuest&&p[0]==='probe')return true;net.push({seat:3-o.seat,at:time+22,packet:JSON.stringify(p)});return true;}
  };
 }
 function controller(seat){
  const c=create({auto:false,clock:()=>time+(seat===1?30000:43000),href,race:Race,relay:relay(seat),transportFactory:directTransport,
   liveFactory:legacyGuest&&seat===2?null:Live.create,liveFetch:proxy(seat),background:()=>background.has(seat)});
  contexts[seat]=c;return c;
 }
 const host=controller(1),guest=controller(2);
 async function step(ms=50,inputs=[{},{}]){
  time+=ms;
  for(let n=timers.length-1;n>=0;n--)if(time>=timers[n].when){timers[n].resolve();timers.splice(n,1);}
  while(net[0]?.at<=time){const x=net.shift();peers[x.seat].onData(x.packet);}
  for(const seat of [1,2]){await contexts[seat].pump();contexts[seat].pumpLive();contexts[seat].tick(ms/1000,inputs[seat-1]);}
  // Real WebCrypto resolves in the libuv pool. Drain before advancing the mock clocks.
  await new Promise(resolve=>setTimeout(resolve,1));
 }
 async function waitFor(pred,ms=16000,inputs=[{},{}]){
  const end=time+ms;
  while(!pred()&&time<end)await step(50,inputs);
  assert.ok(pred(),JSON.stringify([host.view(),guest.view(),time]).slice(0,1200));
 }
 async function enter(){
  const a=await host.createRoom({animal:'cat',laps,course});await guest.joinRoom(guest.parseInvite(a.invite),{animal:'hare'});
 }
 async function start(){
  await waitFor(()=>host.view().canStart);
  assert.ok(host.start());
  await waitFor(()=>host.view().phase==='run'&&guest.view().phase==='run');
 }
 async function completeRound(){
  await waitFor(()=>host.view().finishAck&&guest.view().phase==='done',50000,[{gas:1},{gas:1}]);
  assert.equal(guest.view().racers[1].animal,'hare');
  assert.deepEqual(host.view().results.map(x=>x.seat),guest.view().results.map(x=>x.seat));
  for(let n=0;n<2;n++)assert.ok(Math.abs(host.view().results[n].time-guest.view().results[n].time)<.002);
 }
 return {host,guest,step,enter,start,waitFor,completeRound,live,log,messages,disabled,background,delays,latest,finished:()=>finish};
}
test('fallback streams sealed samples but carries rounds, official results and rematches reliably',async()=>{
 const n=network();
 await n.enter();await n.start();
 assert.equal(n.host.view().connection,'live');assert.equal(n.guest.view().connection,'live');
 await n.completeRound();
 const opener=n.host.view().invite,stale=n.latest[1];
 await n.start();
 // A stored sample from the previous round must not alter the next one.
 if(stale)n.latest[1]=stale;
 await n.completeRound();
 assert.equal(n.host.view().invite,opener);
 assert.equal(n.messages.filter(m=>m.data.startsWith('TRC1:')).length,9);
 assert.ok(n.live.length>25);
 for(const seat of [1,2]){
  const times=n.live.filter(p=>p.seat===seat).map(p=>p.time);
  assert.ok(times.every((t,i)=>!i||t-times[i-1]>=250));
 }
 await n.host.close();assert.equal(n.finished(),1);
});
test('healthy direct uses no live requests; one-way loss falls back and recovers',async()=>{
 const n=network({direct:true});await n.enter();await n.start();
 assert.equal(n.live.length,0);assert.equal(n.log.length,0);
 n.disabled.add(2);
 await n.waitFor(()=>n.host.view().connection==='live'&&n.guest.view().connection==='live',15000,[{gas:1},{gas:1}]);
 assert.equal(n.host.view().phase,'run');
 n.disabled.clear();
 await n.waitFor(()=>n.host.view().connection==='direct'&&n.guest.view().connection==='direct',7000,[{gas:1},{gas:1}]);
 const calls=n.live.length;await n.completeRound();assert.equal(n.live.length,calls);
});
test('background pauses HTTP requests; slow responses never overlap; unsupported endpoint gets no live POST',async()=>{
 const n=network();await n.enter();await n.start();
 n.delays.set(2,700);
 for(let i=0;i<38;i++)await n.step(50,[{gas:1},{gas:1}]);
 const calls=n.live.filter(p=>p.seat===2).length;
 n.background.add(2);
 for(let i=0;i<24;i++)await n.step();
 assert.equal(n.live.filter(p=>p.seat===2).length,calls);
 n.background.delete(2);n.delays.delete(2);
 await n.waitFor(()=>n.live.filter(p=>p.seat===2).length>calls);
 const old=network({capable:false});await old.enter();
 for(let i=0;i<1200;i++)await old.step();
 assert.equal(old.live.length,0);assert.equal(old.host.view().phase,'closed');
});
test('a direct-only peer without the added probes remains compatible',async()=>{
 const n=network({direct:true,legacyGuest:true});await n.enter();await n.start();await n.completeRound();
 assert.equal(n.host.view().connection,'direct');assert.equal(n.guest.view().connection,'direct');
 assert.equal(n.live.length,0);assert.equal(n.log.length,0);
});
test('STUN is opt-in only, and the largest routine live sample fits encrypted',async()=>{
 assert.deepEqual(rtcConfig(false),{iceServers:[]});
 assert.deepEqual(rtcConfig(),{iceServers:[]});
 assert.deepEqual(rtcConfig(true),{iceServers:[{urls:'stun:stun.cloudflare.com:3478'}]});
 const a=createCipher(Buffer.alloc(32,5).toString('base64url'),'1000009999');
 const pack=encodePack([1,2].map(i=>({s:Race.total*5,lane:1.234,speed:14.234,time:3599.912,stars:1000,stride:23990.113,height:1.234,jumpTime:.256,done:true})));
 const clear=[124,213456,604799200,'wildcat',1,['state',213445,pack,[1,2]]];
 const wire=await a.seal('TRL1:',1,clear);
 assert.ok(wire.length<=512);
 assert.deepEqual(await a.open('TRL1:',1,wire),clear);
 assert.equal(await a.open('TRL1:',2,wire),null);
 assert.equal(await a.open('TRC1:',1,wire),null);
});

test('collision cue is optional, bounded and fits encrypted Live frames',async()=>{
 const {decodePack}=require('./tier-online.js');
 const g=Race.createGrid(5,['cat','hare'],'ditch');
 const d=Race.course('ditch').hazards.find(h=>h.kind==='ditch');
 g[1].s=d.at-.04;g[1].speed=8;g[1].lane=1;
 Race.step(g[1],1/60,{gas:1});
 assert.equal(g[1].hit,'ditch');assert.equal(g[1].speed,4);
 const old=encodePack(g),modern=encodePack(g,true);
 assert.equal(old[1].length,9);assert.equal(modern[0].length,9);assert.equal(modern[1].length,10);
 assert.deepEqual(decodePack(old,Race,g).map(x=>[x.speed,x.impact,x.hit]),[[0,0,null],[4,0,null]]);
 assert.deepEqual(decodePack(modern,Race,g).map(x=>[x.speed,x.impact,x.hit]),[[0,0,null],[4,1.15,'ditch']]);
 for(const malformed of [0,751,2048,8193,'750',750.5]){
  const copy=structuredClone(modern);copy[1][9]=malformed;assert.equal(decodePack(copy,Race,g),null);
 }
 const maxPacked=g.map(x=>({...x,s:1555.555,lane:-5.123,speed:19.999,time:3599.999,stars:999,stride:23999.999,height:1.999,jumpTime:.699,impact:1.15,hit:'ditch'}));
 const cipher=createCipher('A'.repeat(43),'1000009999'),sample=[100000,10000000,604799999,'wildcat',1,['state',10000000,encodePack(maxPacked,true),null]];
 const payload=await cipher.seal('TRL1:',1,sample);
 assert.ok(payload&&Buffer.byteLength(payload)<=512);
 assert.deepEqual(await cipher.open('TRL1:',1,payload),sample);
});

test('two full online raft passes replay a genuine second-pass miss on the remote device',async()=>{
 const n=network({course:'rafts',laps:2});
 await n.enter();
 const invite=n.guest.parseInvite(n.host.view().invite);
 assert.deepEqual(invite.rules,[3,2,'rafts']);
 await n.start();
 assert.equal(n.guest.view().laps,2);
 let missed=false,back=false,climb=false,remoteSwim=false,lastS=0;
 for(let i=0;i<3200&&!n.host.view().finishAck;i++){
  const host=n.host.view().racers,guest=n.guest.view().racers;
  if(!host?.length){await n.step(50);continue;}
  const lead=host[0],h=Race.featureAt('rafts',lead.s);
  const local=Race.botInput(lead,host,1),remote=Race.botInput(host[1],host,2);
  if(!missed&&lead.s>Race.total&&lead.feature?.phase==='ride'&&lead.feature.raft===0&&Race.featureHint(lead)==='raftWait'){
   local.jump=true;local.steer=0;missed=true;
  }
  if(missed&&lead.s>Race.total&&lead.recoveryTime!=null){
   back||=lead.s<lastS;climb||=Race.raftRescuePose(h,lead)?.climbing;
  }
  const g=guest?.[0];
  if(g?.s>Race.total&&Race.raftRescuePose(Race.featureAt('rafts',g.s),g)?.swimming)remoteSwim=true;
  lastS=lead.s;
  await n.step(50,[local,remote]);
 }
 assert.ok(missed&&back&&climb&&remoteSwim);
 assert.equal(n.host.view().racers[0].s,2*Race.total);
 assert.equal(n.guest.view().phase,'done');
 assert.ok(n.host.view().finishAck);
 await n.host.close();
});
