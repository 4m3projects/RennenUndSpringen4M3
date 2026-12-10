'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {setTimeout:pause}=require('node:timers/promises');
const Race=require('./tier-rules.js');
globalThis.Game4M3Invite=require('./online/game4m3-invite.js');
const {create,createTransport}=require('./tier-online.js');

function simulation(){
 let tick=0,joined=0,seq=0,requests=0,finished=0,linkOn=true;
 const log=[],mail=[],states=[],transports=[],wire=[];
 const href='https://example.test/rennen-und-springen/tierrennen.html';
 const gameId='1000000099',joinKey='ae'.repeat(32);
 function fakeRelay(seat){
  let s=null;const open=value=>{requests++;s={playerId:seat,gameId,joinKey:seat===1?joinKey:null,joined:++joined,gameState:value,clientSeq:1,receivedThrough:0,pending:null};return s;};
  return {getSession:()=>s,
   create(n,d){assert.equal(n,2);return open(d);},
   join(id,key,d){assert.equal(id,gameId);assert.equal(key,joinKey);return open(d);},
   poll(){requests++;s.ready=joined===2;s.joined=joined;return {joined,messages:mail.filter(m=>m.from!==seat&&m.id>s.receivedThrough)};},
   queue(data,d){s.pending={data};s.gameState=d;},
   sendPending(){requests++;log.push(s.pending.data);mail.push({id:++seq,from:seat,data:s.pending.data});s.pending=null;},
   accept(id,d){assert.ok(id>s.receivedThrough);s.receivedThrough=id;s.gameState=d;s.ackPending=true;},
   ackReceived(){requests++;s.ackPending=false;},
   finish(){requests++;assert.equal(seat,1);finished++;s=null;},
   abort(){requests++;s=null;},clear(){s=null;}
  };
 }
 function transport(o){
  let out=[],open=false;transports[o.seat]=o;
  function enable(){for(const q of [1,2]){transports[q].enable();transports[q].onOpen();}}
  o.enable=()=>{open=true;};
  return {begin(){if(o.seat===1)out.push('encrypted-offer');},
   accept(p){if(o.seat===2&&p==='encrypted-offer')out.push('encrypted-answer');else if(o.seat===1&&p==='encrypted-answer')enable();},
   next:()=>out[0]??null,shift:()=>out.shift(),close:()=>{open=false;},
   send(p){if(!open||!linkOn)return false;wire.push({at:tick+24,dst:3-o.seat,p:JSON.stringify(p)});return true;}
  };
 }
 const make=seat=>create({race:Race,href,relay:fakeRelay(seat),transportFactory:transport,auto:false,
  clock:()=>tick+(seat===1?30000:43000),onState:s=>{states[seat]=s;},
 });
 const host=make(1),guest=make(2);
 async function step(dt=1/60,inputs=[{},{}]){
  tick+=dt*1000;
  while(wire[0]?.at<=tick){const m=wire.shift();transports[m.dst].onData(m.p);}
  await host.pump();await guest.pump();
  host.tick(dt,inputs[0]);guest.tick(dt,inputs[1]);
 }
 async function start(){
  assert.equal(requests,0);
  const a=await host.createRoom({animal:'cat',laps:1});
  assert.equal(host.start(),false);
  const inv=guest.parseInvite(a.invite);assert.equal(inv.rules[1],1);
  assert.equal(guest.parseInvite(a.invite.replace('example.test','evil.test')),null);
  await guest.joinRoom(inv,{animal:'hare'});
  for(let i=0;i<200&&!host.view().canStart;i++)await step(.1);
  assert.equal(host.view().canStart,true);
  assert.equal(guest.view().connected,true);
  assert.equal(host.start(),true);
  assert.equal(host.view().phase,'count');
  assert.equal(host.view().racers[1].animal,'hare');
  let first=[null,null];
  for(let i=0;i<300&&first.some(t=>t===null);i++){
   await step();
   if(first[0]===null&&host.view().phase==='run')first[0]=tick;
   if(first[1]===null&&guest.view().phase==='run')first[1]=tick;
  }
  assert.ok(first.every(t=>t!==null));assert.ok(Math.abs(first[0]-first[1])<35);
 }
 return {host,guest,step,start,log,states,finished:()=>finished,cut:()=>{linkOn=false;}};
}
test('consented two-player run uses host collision simulation and shares official standings',async()=>{
 const net=simulation(),{host,guest,step}=net;
 await net.start();
 let pushed=false;
 for(let i=0;i<5000&&(!host.view().finishAck||guest.view().phase!=='done');i++){
  const inputs=[{gas:1},{gas:1,steer:i<100?.7:i<155?-.8:0,jump:i===180}];
  await step(1/60,inputs);
  const [a,b]=host.view().racers;
  if(!a.done&&!b.done){
   const lateral=Math.abs(a.lane-b.lane);
   const along=Math.abs(Race.relative(a.s,b.s));
   assert.ok(lateral>=Race.bodyWidth-1e-6||along>=Race.bodyGap-1e-6);
   pushed=pushed||a.lane>.15;
  }
 }
 assert.equal(pushed,true);
 assert.equal(guest.view().phase,'done');assert.equal(host.view().finishAck,true);
 assert.deepEqual(host.view().results.map(p=>p.seat),guest.view().results.map(p=>p.seat));
 assert.ok(Math.abs(host.view().results[0].time-guest.view().results[0].time)<.001);
 assert.deepEqual(net.log,['encrypted-offer','encrypted-answer']);
 await guest.close();await host.close();assert.equal(net.finished(),1);
});
test('one room can start two races after waiting at the result',async()=>{
 const net=simulation(),{host,guest,step}=net;
 await net.start();
 const url=host.view().invite;
 for(let round=0;round<2;round++){
  for(let i=0;i<650&&!host.view().finishAck;i++)await step(.06,[{gas:1},{gas:1}]);
  assert.equal(guest.view().phase,'done');
  assert.equal(host.view().finishAck,true);
  assert.equal(host.view().invite,url);
  if(round===0){
   for(let i=0;i<90;i++)await step(.06);
   assert.equal(host.view().canStart,true);
   assert.equal(host.start(),true);
   assert.equal(host.view().racers[0].s,0);
  }
 }
 assert.deepEqual(net.log,['encrypted-offer','encrypted-answer']);
 await host.close();assert.equal(net.finished(),1);
});
test('failed direct channel stops competition rather than simulating a stale opponent',async()=>{
 const net=simulation();await net.start();net.cut();for(let i=0;i<120;i++)await net.step(.05,[{gas:1},{gas:1}]);
 assert.equal(net.host.view().phase,'closed');assert.equal(net.guest.view().phase,'closed');
 assert.equal(net.host.view().error,'peer_timeout');
 assert.deepEqual(net.log,['encrypted-offer','encrypted-answer']);
});
test('production transport joins matching encrypted SDP but rejects ciphertext from other room',async()=>{
 const secret=Buffer.alloc(32,7).toString('base64url'),gameId='1000000099';
 const sdp='v=0\r\na=candidate:1 1 UDP 1 192.0.2.1 6789 typ host\r\n'+'a=note:'.padEnd(720,'a')+'\r\n'+'a=note:'.padEnd(720,'b')+'\r\n';
 let answer=null,opens=0,heard=null;
 const chan=label=>({label,readyState:'connecting',bufferedAmount:0});
 function rtc(role){return {
  iceGatheringState:'complete',
  async createOffer(){return {type:'offer',sdp};},async createAnswer(){return {type:'answer',sdp};},
  async setLocalDescription(d){this.localDescription=d;if(d.type==='answer')answer=this;},
  async setRemoteDescription(d){
   assert.equal(d.sdp,sdp);this.remoteDescription=d;
   if(d.type==='offer'){assert.equal(role,2);this.chan=chan('tierrennen-v1');this.ondatachannel({channel:this.chan});}
   else for(const [a,b] of [[this,answer],[answer,this]]){
    a.chan.send=data=>b.chan.onmessage?.({data});a.chan.readyState='open';a.chan.onopen?.();
   }
  },
  createDataChannel(label){assert.equal(label,'tierrennen-v1');return this.chan=chan(label);},
  close(){if(this.chan){this.chan.readyState='closed';this.chan.onclose?.();}}
 };}
 const opts=seat=>({gameId,seat,secret,rtc:()=>rtc(seat),clock:()=>0,onClose(){},onOpen(){opens++;},onData(raw){heard=JSON.parse(raw);}});
 const h=createTransport(opts(1)),g=createTransport(opts(2));
 const wrong=createTransport({...opts(2),gameId:'1000000098',rtc:()=>assert.fail('wrong room decrypted')});
 await h.begin();let parts=0;
 while(h.next()){
  const raw=h.next();assert.ok(raw.length<2048);assert.doesNotMatch(raw,/candidate|192\.0\.2\.1/);
  assert.equal(await wrong.accept(raw,1),false);assert.equal(await g.accept(raw,1),true);h.shift();parts++;
 }
 assert.equal(parts,2);
 while(g.next()){assert.equal(await h.accept(g.next(),2),true);g.shift();}
 assert.equal(opens,2);assert.equal(h.send(['hello','hare',1]),true);assert.deepEqual(heard,['hello','hare',1]);
 assert.equal(h.send(['x'.repeat(1000)]),false);h.close();g.close();wrong.close();await pause(1);
});
