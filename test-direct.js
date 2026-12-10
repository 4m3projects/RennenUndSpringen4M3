'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {setTimeout:pause}=require('node:timers/promises');
const {create,isSignal}=require('./race-direct');
const secret=Buffer.alloc(32,7).toString('base64url');
const info=(seat,over={})=>({gameId:'1000000099',seat,seats:2,ready:true,secret,...over});
const sdp='v=0\r\na=candidate:1 1 UDP 1 192.0.2.1 6789 typ host\r\n'+'a=note:'.padEnd(720,'a')+'\r\n'+'a=note:'.padEnd(720,'b')+'\r\n';
function peers(){
 const offers=[],answers=[];
 const channel=()=>({label:'hamster-motion-v1',readyState:'connecting',bufferedAmount:0});
 function rtc(role){return {
  iceGatheringState:'complete',
  async createOffer(){return {type:'offer',sdp};},
  async createAnswer(){return {type:'answer',sdp};},
  async setLocalDescription(d){this.localDescription=d;if(d.type==='answer')answers.push(this);},
  async setRemoteDescription(d){
   assert.equal(d.sdp,sdp);this.remoteDescription=d;
   if(d.type==='offer'){
    assert.equal(role,2);this.chan=channel();this.ondatachannel({channel:this.chan});
   }else{
    assert.equal(role,1);const q=answers[0];for(const [a,b] of [[this,q],[q,this]]){a.chan.send=data=>b.chan.onmessage?.({data});a.chan.readyState='open';a.chan.onopen?.();}
   }
  },
  createDataChannel(label,opts){assert.equal(label,'hamster-motion-v1');assert.deepEqual(opts,{ordered:false,maxRetransmits:0});offers.push(this);return this.chan=channel();},
  close(){if(this.chan){this.chan.readyState='closed';this.chan.onclose?.();}}
 };}
 return {rtc,offers,answers};
}
async function drain(sender,recipient,from){
 for(let i=0;i<50&&!sender.next();i++)await pause(5);
 const seen=[];while(sender.next()){
  const raw=sender.next();assert.ok(isSignal(raw));assert.ok(raw.length<2048);
  assert.doesNotMatch(raw,/candidate|192\.0\.2\.1|1000000099/);
  sender.shift();await recipient.accept(raw,from);seen.push(raw);
 }
 assert.equal(seen.length,2);
 return seen;
}
test('two peers negotiate encrypted, bounded signaling and feed fresh motion with fallback',async()=>{
 const net=peers(),time={value:0},now=()=>time.value;
 const h=create({rtc:()=>net.rtc(1),now,enabled:true}),g=create({rtc:()=>net.rtc(2),now,enabled:true});
 h.prepare(info(1));g.prepare(info(2));
 const wrong=create({rtc:()=>{throw Error('wrong room');},now,enabled:true});wrong.prepare(info(2,{gameId:'1000000011'}));
 const offers=await drain(h,g,1);for(const data of offers)await wrong.accept(data,1);
 assert.equal(wrong.next(),null);
 await drain(g,h,2);
 const p=(elapsedMs,x,pose='run')=>({elapsedMs,x,y:0,pose});
 h.send(p(10,10));assert.equal(g.position(null).x,10);
 time.value=150;h.send(p(150,30));assert.equal(g.position(null).x,10);
 time.value=200;assert.equal(g.position(null).x,20);
 h.send(p(200,40));assert.equal(g.position(null).x,20,'sample limit');
 time.value=250;h.send(p(250,40,'climb'));assert.equal(g.position(null).x,40,'do not blend pose changes');
 net.answers[0].chan.onclose();
 assert.equal(g.position(p(100,15)).x,40,'never jump back to an old fallback update');
 assert.deepEqual(g.position(p(300,45)),p(300,45),'resume on server update');
 h.reset();g.reset();assert.equal(g.position(null),null);
});
test('unavailable or incomplete transport is optional and does not start for larger rosters',async()=>{
 const fallback={elapsedMs:10,x:42,y:0,pose:'run'};
 const disabled=create({enabled:false,rtc:()=>assert.fail('native unavailable')});
 disabled.prepare(info(1));assert.equal(disabled.position(fallback),fallback);
 let made=0,closed=0,t=0;
 const host=create({enabled:true,now:()=>t,rtc:()=>{made++;return {
   iceGatheringState:'complete',createDataChannel(){return {label:'hamster-motion-v1'};},
   async createOffer(){return {type:'offer',sdp:'v=0\r\n'};},
   async setLocalDescription(d){this.localDescription=d;},
   close(){closed++;}
 };}});
 host.prepare(info(1,{seats:8}));assert.equal(made,0);
 host.prepare(info(1));await pause(20);assert.equal(made,1);assert.equal(closed,1);
 t=30000;host.prepare(info(1));assert.equal(made,1,'no reconnect storm');
 assert.equal(host.next(),null);assert.equal(host.position(fallback),fallback);
});
test('STUN is opt-in per device, accepts only the free STUN address and never configures TURN',async()=>{
 const net=peers(),time={value:0},now=()=>time.value;
 const hostConfigs=[],guestConfigs=[];
 const h=create({stun:true,enabled:true,now,rtc:cfg=>{hostConfigs.push(cfg);return net.rtc(1);}});
 const g=create({enabled:true,now,rtc:cfg=>{guestConfigs.push(cfg);return net.rtc(2);}});
 assert.deepEqual(hostConfigs,[]);assert.deepEqual(guestConfigs,[]);
 h.prepare(info(1,{ready:false}));h.prepare(info(1,{seats:3}));assert.deepEqual(hostConfigs,[]);
 h.prepare(info(1));g.prepare(info(2));assert.equal(h.status(),'connecting');
 await drain(h,g,1);await drain(g,h,2);
 assert.deepEqual(hostConfigs,[{iceServers:[{urls:'stun:stun.cloudflare.com:3478'}]}]);
 assert.deepEqual(guestConfigs,[{iceServers:[]}]);
 h.send({elapsedMs:100,x:20,y:0,pose:'run'});assert.equal(g.status(),'direct');
 time.value=901;assert.equal(g.status(),'fallback');
 h.reset();g.reset();
});
