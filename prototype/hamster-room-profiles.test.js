'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const localShared=process.env.GAME4M3_SHARED_DIR;
if(!localShared)throw Error('Set GAME4M3_SHARED_DIR to the existing board-game or Vier4m3 shared helper directory.');
const shared=(name)=>require(path.resolve(localShared,name));
const profiles=shared('game4m3-profile.js'),invites=shared('game4m3-invite.js'),relay=shared('game4m3-relay.js');
const {create}=require('./hamster-room-profiles.js');
const mode=create({profiles,invites,figureIds:['jens','dog','hamster','cat']});
const gameId='5108304312',joinKey='a'.repeat(64),url='https://4m3projects.github.io/rennen-und-springen/hamsterrennen.html';
const config={level:14,length:'veryLong',difficulty:'normal'};
const room=(l,seat=1)=>({gameId,playerId:seat,ready:true,gameState:{profileLobby:l}});
const main={name:'Jens',figure:'jens',email:'private@example.test',career:['SECRET-ROSTER'],care:{weight:20},hamster:'not-shared'};

test('takes only a selected display label and an allowed 4M3 figure',()=>{
 assert.deepEqual(mode.project(main),{name:'Jens',figure:'jens'});
 assert.deepEqual(mode.project({name:'  A\u202EB\u0000  ',figure:'https://example.test/no.svg'}),{name:'AB',figure:''});
 assert.deepEqual(mode.project({name:'e\u0301🦊',figure:'cat'}),{name:'é🦊',figure:'cat'});
 assert.equal(mode.project({name:'🐹'.repeat(20)}).name,'🐹'.repeat(13));
 assert.equal(mode.project({figure:'unknown-future-id'}).figure,'');
 assert.throws(()=>mode.host(1,main),/invalid_profile_room/);
 assert.throws(()=>mode.host(9,main),/invalid_profile_room/);
});

test('the standard invitation carries rules in the URL fragment and no profile or personal token',()=>{
 const l=mode.host(8,main), token='f'.repeat(64);
 const link=mode.link({gameId,joinKey,playerId:1,token},l,config,url);
 const address=new URL(link);
 assert.equal(address.pathname,new URL(url).pathname);
 assert.equal(address.search,'');
 assert.match(address.hash,/^#hamster-online=/);
 assert.ok(!link.includes(token));
 const invite=mode.parseInvite(address.hash);
 assert.deepEqual(invite,{gameId,joinKey,roomKey:l.roomKey,rules:[12,14,'veryLong','normal',8]});
 assert.deepEqual(mode.scanInvite(link,[url]),invite);
 assert.equal(mode.scanInvite(link.replace('hamsterrennen.html','not-this-game.html'),[url]),null);
 assert.deepEqual(mode.guest(invite,{name:'Isa',figure:'dog'}).own,{name:'Isa',figure:'dog'});
 assert.throws(()=>mode.link({gameId,joinKey,playerId:2},l,config,url),/invalid_profile_host/);
 assert.throws(()=>mode.link({gameId,joinKey,playerId:1},l,{...config,level:16},url),/invalid_invite/);
});

test('authenticated ciphertext is scoped to the room, game, and authenticated sender seat',async()=>{
 const l=mode.host(2,main), dest=mode.guest(mode.parseInvite(new URL(mode.link({gameId,joinKey,playerId:1},l,config,url)).hash),{name:'Isa',figure:'cat'});
 const c=profiles.create('Game4M3:Hamsterrennen:profile:1','H4P1');
 const otherGame=profiles.create('Game4M3:Vier4m3:profile:1','H4P1');
 const data=await c.sealProfile(l.roomKey,gameId,1,main);
 assert.ok(data.length<2048);
 assert.doesNotMatch(data,/Jens|private@example\.test|SECRET-ROSTER|not-shared/);
 assert.notEqual(await c.sealProfile(l.roomKey,gameId,1,main),data);
 const receiver=room(dest,2);
 const received=await mode.receiveProfile(receiver,{from:1,data});
 assert.deepEqual(mode.playerDisplay({...receiver,gameState:received},1),{name:'Jens',figure:'jens'});
 assert.equal(await mode.receiveProfile(receiver,{from:3,data}),receiver.gameState);
 assert.equal(await mode.receiveProfile(receiver,{from:2,data}),receiver.gameState);
 assert.equal(await mode.receiveProfile({...receiver,gameId:'5108304313'},{from:1,data}),receiver.gameState);
 const changed=room({...dest,roomKey:c.newRoomKey()},2);
 assert.equal(await mode.receiveProfile(changed,{from:1,data}),changed.gameState);
 const foreign=await otherGame.sealProfile(l.roomKey,gameId,1,main);
 assert.equal(await mode.receiveProfile(receiver,{from:1,data:foreign}),receiver.gameState);
 const invalid=data.slice(0,-5)+(data.at(-5)==='A'?'B':'A')+data.slice(-4);
 assert.equal(await mode.receiveProfile(receiver,{from:1,data:invalid}),receiver.gameState);
 assert.equal(await mode.receiveProfile(receiver,{from:1,data:'h1:["w"]'}),receiver.gameState);
 // A later duplicate doesn't replace the selected profile in a running room.
 assert.equal(await mode.receiveProfile({...receiver,gameState:received},{from:1,data}),received);
});

function localStorage(){
 const values=new Map();
 return {getItem:n=>values.get(n),setItem:(n,v)=>values.set(n,v),removeItem:n=>values.delete(n)};
}
function fakeRelay(){
 const calls=[], seats=[], messages=[];
 let lose=false;
 const fetchImpl=async(urlArg,{body,headers})=>{
  assert.equal(urlArg,'https://api.game4m3.net/');
  const request=JSON.parse(body),{action}=request;
  calls.push(request);
  const number=seats.findIndex(t=>t.token===headers['X-Game4M3-Token'])+1;
  const joined=seats.length,expiresAt=2000000000;
  let response={gameId,ready:joined===2,joined,expiresAt};
  if(action==='create'||action==='join'){
   assert.deepEqual(Object.keys(request).sort(),(action==='create'?['action','players']:['action','gameId','joinKey']).sort());
   const playerId=seats.length+1,token=String(playerId).repeat(64);
   const s={playerId,token,clientSeq:1,ack:0};
   seats.push(s);response={...response,playerId,token,ready:seats.length===2,joined:seats.length};
   if(playerId===1)response.joinKey=joinKey;
  }else if(action==='poll'){
   const s=seats[number-1];
   response={...response,playerId:number,nextClientSeq:s.clientSeq,messages:messages.filter(m=>m.from!==number&&m.id>s.ack)};
  }else if(action==='send'){
   const s=seats[number-1],dupe=request.clientSeq<s.clientSeq;
   let m=messages.find(x=>x.from===number&&x.seq===request.clientSeq);
   if(!dupe){s.clientSeq++;m={id:messages.length+1,from:number,seq:request.clientSeq,data:request.data};messages.push(m);}
   response={messageId:m.id,duplicate:dupe};
   if(lose){lose=false;throw Error('simulated lost response');}
  }else if(action==='ack'){
   seats[number-1].ack=request.through;response={through:request.through};
  }else throw Error('unexpected action');
  return new Response(JSON.stringify(response),{headers:{'Content-Type':'application/json'}});
 };
 return {fetchImpl,calls,loseNextSend(){lose=true;}};
}
test('real shared client + simulated relay: no calls before entry, exact retry, reload and ordered ACK',async()=>{
 const net=fakeRelay(), hStore=localStorage(),gStore=localStorage();
 const h=()=>relay.createClient({storageKey:'host',storage:hStore,fetchImpl:net.fetchImpl});
 const g=()=>relay.createClient({storageKey:'guest',storage:gStore,fetchImpl:net.fetchImpl});
 let host=h(),guest=g();
 const l=mode.host(2,main);
 assert.equal(await mode.queueProfile(host),false);
 assert.deepEqual(net.calls,[]);

 const opened=await host.create(2,{profileLobby:l,disconnected:false});
 const i=mode.parseInvite(new URL(mode.link(opened,l,config,url)).hash);
 await guest.join(i.gameId,i.joinKey,{profileLobby:mode.guest(i,{name:'Isa',figure:'dog',other:'FORBIDDEN'}),localNumber:7});
 await host.poll(); // Recognize the now-ready lobby.
 assert.equal(await mode.queueProfile(host),true);
 assert.equal(host.getSession().gameState.profileLobby.sent,true);
 assert.equal(host.getSession().gameState.disconnected,false);
 const first=host.getSession().pending;
 assert.ok(mode.looksLike(first.data));
 assert.equal(await mode.queueProfile(host),false);
 net.loseNextSend();await assert.rejects(host.sendPending(),/network_error/);
 host=h();assert.deepEqual(host.getSession().pending,first);
 await host.sendPending();
 const sends=net.calls.filter(c=>c.action==='send');
 assert.equal(sends.length,2);
 assert.deepEqual(sends[0],sends[1]);

 const r=await guest.poll();
 for(const m of r.messages){
  assert.ok(mode.looksLike(m.data));
  const next=await mode.receiveProfile(guest.getSession(),m);
  guest.accept(m.id,next);
 }
 guest=g(); // Restore before ACK, and only then acknowledge the persisted read.
 assert.equal(guest.getSession().gameState.localNumber,7);
 assert.deepEqual(mode.playerDisplay(guest.getSession(),1),{name:'Jens',figure:'jens'});
 await guest.ackReceived();
 assert.equal(guest.getSession().ackPending,false);
 assert.equal(net.calls.at(-1).action,'ack');
 assert.equal(net.calls.at(-1).through,1);
 assert.deepEqual((await guest.poll()).messages,[]);
 assert.equal(await mode.queueProfile(guest),true);
 await guest.sendPending();
 for(const m of (await host.poll()).messages){
  host.accept(m.id,await mode.receiveProfile(host.getSession(),m));
 }
 assert.deepEqual(mode.playerDisplay(host.getSession(),2),{name:'Isa',figure:'dog'});
 assert.doesNotMatch(JSON.stringify(net.calls),/Jens|Isa|FORBIDDEN|private@example\.test|SECRET-ROSTER|not-shared/);
 assert.ok(!JSON.stringify(net.calls).includes(l.roomKey));
 assert.equal(await mode.queueProfile(guest),false);
});

test('two racing controllers exchange selected profiles, await decryption before ACK, and retain them through a race',async()=>{
 const {createController,timing}=require('../race-online.js');
 const net=fakeRelay(),hStore=localStorage(),gStore=localStorage();
 const hSDK=()=>relay.createClient({storageKey:'host',storage:hStore,fetchImpl:net.fetchImpl});
 const gSDK=()=>relay.createClient({storageKey:'guest',storage:gStore,fetchImpl:net.fetchImpl});
 let time=1780000000000;
 const host=createController(hSDK(),{now:()=>time,roomProfiles:mode});
 let beforeDecrypt,release;
 const decryptEntered=new Promise(resolve=>{beforeDecrypt=resolve;});
 const guestMode={...mode,async receiveProfile(...args){
  if(beforeDecrypt){
   const started=beforeDecrypt;beforeDecrypt=null;
   await new Promise(resolve=>{release=resolve;started();});
  }
  return mode.receiveProfile(...args);
 }};
 let guest=createController(gSDK(),{now:()=>time,roomProfiles:guestMode});
 await host.step();await guest.step();
 assert.equal(host.invitationLink(url),null);
 assert.deepEqual(net.calls,[]);
 await host.create(2,config,main);
 const invite=mode.parseInvite(new URL(host.invitationLink(url)).hash);
 assert.ok(invite);
 assert.equal(host.invitation(),null);
 await guest.join(invite,{name:'Sebastian',figure:'hamster',email:'guest-private@example.test',prefs:['NOT-SHARED']});
 assert.deepEqual(guest.snapshot().profiles[2],{name:'Sebastian',figure:'hamster'});
 assert.equal(guest.snapshot().profiles[1].name,'');
 assert.equal(host.snapshot().canStart,false);
 await host.step(); // Host queues only its profile.
 const gStep=guest.step();
 await decryptEntered;
 assert.equal(gSDK().getSession().receivedThrough,0);
 assert.equal(guest.snapshot().profiles[1].name,'');
 assert.ok(!net.calls.some(c=>c.action==='ack'));
 release();await gStep; // Profile is accepted, persisted, and ACKed, then guest sends own profile.
 assert.deepEqual(guest.snapshot().profiles[1],{name:'Jens',figure:'jens'});
 assert.ok(gSDK().getSession().receivedThrough>0);
 assert.ok(net.calls.some(c=>c.action==='ack'));
 assert.equal(gSDK().getSession().gameState.profileLobby.sent,true);

 time+=timing.POLL_MS;
 await guest.step(); // Ready is queued only after its profile was sent.
 await host.step();  // Receives profile then readiness in order.
 assert.equal(host.snapshot().canStart,true);
 assert.deepEqual(host.snapshot().profiles[2],{name:'Sebastian',figure:'hamster'});
 const go=host.start();
 await host.step();
 time+=timing.POLL_MS;await guest.step();
 assert.deepEqual(guest.snapshot().config,config);
 assert.equal(guest.snapshot().startAt,go);
 assert.deepEqual(guest.snapshot().profiles[1],{name:'Jens',figure:'jens'});

 guest.stop();
 const calls=net.calls.length;
 guest=createController(gSDK(),{now:()=>time,roomProfiles:mode});
 guest.resume();
 assert.equal(net.calls.length,calls);
 assert.deepEqual(guest.snapshot().profiles,{1:{name:'Jens',figure:'jens'},2:{name:'Sebastian',figure:'hamster'}});
 time=go+4000;
 assert.equal(guest.progress({elapsedMs:3900,x:701,y:21,pose:'climb'}),true);
 await guest.step();await host.step();
 assert.deepEqual(host.snapshot().runners[2]?.progress,{elapsedMs:3900,x:701,y:21,pose:'climb'});
 assert.deepEqual(host.snapshot().profiles[2],{name:'Sebastian',figure:'hamster'});
 assert.equal(guest.result(3950,'out'),true);
 await guest.step();
 time+=timing.POLL_MS;await host.step();
 assert.deepEqual(host.snapshot().runners[2]?.result,{elapsedMs:3950,outcome:'out'});
 assert.deepEqual(host.snapshot().profiles[2],{name:'Sebastian',figure:'hamster'});
 assert.doesNotMatch(JSON.stringify(net.calls),/Jens|Sebastian|NOT-SHARED|private@example\.test/);
 assert.ok(!JSON.stringify(net.calls).includes(invite.roomKey));
 assert.ok(!JSON.stringify(guest.snapshot()).includes(invite.roomKey));
 assert.equal(net.calls.filter(c=>c.action==='send'&&mode.looksLike(c.data)).length,2);
});

test('existing v63 rooms still resolve Bachwiese, but cannot invite to the new meadow',()=>{
 const l=mode.host(2,main),session={gameId,joinKey,playerId:1};
 const old=mode.parseInvite(new URL(mode.link(session,l,{...config,level:4},url,false)).hash);
 assert.equal(old.rules[0],6);
 assert.equal(old.rules[1],4);
 assert.equal(mode.meadowRules(old),false);
 const current=mode.parseInvite(new URL(mode.link(session,l,{...config,level:15},url)).hash);
 assert.equal(current.rules[0],12);
 assert.equal(mode.sharperBirds(current),true);
 const v64=mode.parseInvite(new URL(mode.link(session,l,{...config,level:15},url,true,false)).hash);
 assert.equal(v64.rules[0],7);
 assert.equal(mode.sharperBirds(v64),false);
 assert.equal(mode.meadowRules(current),true);
 assert.throws(()=>mode.link(session,l,{...config,level:15},url,false),/invalid_invite/);
});
