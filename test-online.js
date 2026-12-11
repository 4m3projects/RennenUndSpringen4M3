'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {encode,decode,createController,timing}=require('./race-online.js');
const config={level:5,length:'regular',difficulty:'hard'};
const copy=x=>JSON.parse(JSON.stringify(x));
function fakeRelay({current=false}={}){
 let count=0, planned=0, joined=0, id=1, deleted=false, startedEarly=false;
 const messages=[], calls=[];
 const makeError=(code,status=0,retryAfter=0)=>Object.assign(Error(code),{code,status,retryAfter});
 function client() {
  let s=null, next=1, offered=0;
  let nextFault=null;
  const status=()=>{if(deleted)throw makeError('game_or_access_unknown',404);
    s.ready=joined===count;s.joined=joined;return {ready:s.ready,joined,players:count,startedEarly};};
  const enter=(playerId,state)=>{
   s={playerId,gameId:'test-room',joinKey:playerId===1?'join-secret':null,...(current&&playerId===1?{watchKey:'a'.repeat(64)}:{}),
    token:'seat-secret-'+playerId,gameState:copy(state),receivedThrough:0,ackPending:false,pending:null};
   status();return copy(s);
  };
  return {
   getSession:()=>s&&copy(s),
   async create(seats,state){calls.push('create');count=planned=seats;return enter(++joined,state);},
   async join(room,key,state){calls.push('join');assert.equal(room,'test-room');assert.equal(key,'join-secret');
    if(joined>=count)throw makeError('game_or_access_unknown',404);
    return enter(++joined,state);},
   async startWithJoined(){
    assert.ok(current);assert.equal(s.playerId,1);
    calls.push('start');count=joined;startedEarly=count<planned;
    const r=status();
    if(nextFault){const e=nextFault;nextFault=null;throw e;}return r;
   },
   async poll(){calls.push('poll');const current=status();
    const available=messages.filter(m=>m.from!==s.playerId&&m.id>s.receivedThrough).slice(0,16);
    if(available.length)offered=available.at(-1).id;
    return {...current,messages:copy(available)};},
   saveGameState(state){s.gameState=copy(state);},
   queue(data,state){assert.equal(s.pending,null);
    s.pending={data,clientSeq:next};s.gameState=copy(state);},
   async sendPending(){
    calls.push('send');assert.ok(status().ready);
    const prev=messages.find(m=>m.from===s.playerId&&m.clientSeq===s.pending.clientSeq);
    if(prev)assert.equal(prev.data,s.pending.data);
    else messages.push({id:id++,from:s.playerId,...s.pending});
    if(nextFault){const e=nextFault;nextFault=null;throw e;}
    const messageId=prev?.id??id-1;next++;s.pending=null;return {messageId,duplicate:!!prev};
   },
   accept(n,state){assert.ok(n> s.receivedThrough && n<=offered);
    s.gameState=copy(state);s.receivedThrough=n;s.ackPending=true;},
   async ackReceived(){calls.push('ack');status();s.ackPending=false;},
   async finish(){calls.push('finish');deleted=true;s=null;},
   async abort(){calls.push('abort');deleted=true;s=null;},
   clear(){calls.push('clear');s=null;},
   failAfterNextSend(seconds){nextFault=makeError('rate_limited',429,seconds);}
  };
 }
 return {client,messages,calls,inject: (from,data)=>messages.push({from,data,id:id++})};
}
test('wire is compact, validates bounds and does not project any private input',()=>{
 const start={type:'start',startAt:1780000000000,seats:8,config:{...config,name:'Jens'},skin:'private'};
 assert.deepEqual(decode(encode(start)),{type:'start',startAt:start.startAt,seats:8,config});
 assert.match(encode({type:'ready',name:'Jens'}),/^h1:\["w"\]$/);
 for(const raw of ['h1:bad','h2:["w"]','h1:["w","Alice"]','h1:["p",0,10001,0,0]',
  'h1:["f",0,"out"]','h1:["p",0,1,1,9]','h1:["s",100,2,"0",0,0]',
  'h1:["s",100,2,16,0,0]','h1:{"type":"ready"}']) assert.equal(decode(raw),null,raw);
 assert.throws(()=>encode({type:'progress',x:10,y:2,elapsedMs:0,pose:'invalid'}),/race_invalid_message/);
});
test('eight-seat host, anonymous progress and persistent spectator state without live calls',async()=>{
 const net=fakeRelay(), time={value:1780000000000}, now=()=>time.value;
 const h=createController(net.client(),{now}), peers=Array.from({length:7},()=>{
  const sdk=net.client();return {sdk,r:createController(sdk,{now})};
 });
 assert.equal((await h.step()).phase,'closed');
 assert.equal(h.invitation(),null);
 assert.deepEqual(net.calls,[]);
 await h.create(8,{...config,profile:'Name'});
 for(const p of peers)await p.r.join(h.invitation());
 assert.equal(h.snapshot().canStart,false);
 assert.throws(()=>h.start(),/race_not_ready/);
 for(const p of peers)await p.r.step();
 // Neither unrecognized packets nor a start from a guest changes the host state.
 net.inject(2,encode({type:'start',startAt:now(),seats:8,config:{...config,level:2}}));
 net.inject(4,'h1:["bad","profile data"]');
 await h.step();time.value+=timing.POLL_MS;await h.step();
 assert.equal(h.snapshot().canStart,true);
 const start=h.start();
 assert.equal(start,now()+timing.START_DELAY);
 await h.step();
 time.value+=timing.POLL_MS;
 for(const p of peers)await p.r.step();
 time.value+=timing.POLL_MS;
 for(const p of peers) {
  await p.r.step();assert.equal(p.r.snapshot().startAt,start);
  assert.deepEqual(p.r.snapshot().config,config);
  assert.equal(p.r.progress({elapsedMs:0,x:0,y:0,pose:'run'}),false);
 }
 time.value=start+1000;
 assert.ok(h.progress({elapsedMs:1000,x:123.9,y:5.2,pose:'run',name:'Private'}));
 assert.ok(h.progress({elapsedMs:1000,x:135.9,y:22.2,pose:'tunnel'}));
 await h.step();
 assert.ok(h.progress({elapsedMs:1001,x:137,y:22,pose:'tunnel'}));
 await h.step();
 assert.equal(net.messages.filter(m=>decode(m.data)?.type==='progress').length,1);
 await peers[0].r.step();
 assert.deepEqual(peers[0].r.snapshot().runners[1],{progress:{elapsedMs:1000,x:136,y:22,pose:'tunnel'}});
 // Stale movement, invalid poses, or a duplicate finish don't replace the display.
 net.inject(1,encode({type:'progress',elapsedMs:0,x:1,y:0,pose:'run'}));
 assert.ok(h.result(1100,'finished'));
 await h.step();
 time.value+=timing.POLL_MS;
 await peers[0].r.step();
 assert.deepEqual(peers[0].r.snapshot().runners[1].result,{elapsedMs:1100,outcome:'finished'});
 assert.deepEqual(peers[0].r.snapshot().runners[1].progress,{elapsedMs:1000,x:136,y:22,pose:'tunnel'});
 const resumed=createController(peers[0].sdk,{now});
 const before=net.calls.length;
 resumed.resume();
 assert.equal(resumed.snapshot().seat,2);
 assert.deepEqual(resumed.snapshot().runners,peers[0].r.snapshot().runners);
 assert.equal(net.calls.length,before);
 assert.equal(JSON.stringify(resumed.snapshot()).includes('secret'),false);
 assert.equal(net.messages.filter(m=>m.data.includes('Private')).length,0);
 await assert.rejects(h.finish(),/race_results_pending/);
 await h.abort();
 time.value+=timing.POLL_MS;
 assert.equal((await resumed.step()).issue,'game_or_access_unknown');
 assert.equal(resumed.snapshot().active,false);
 assert.equal(peers[0].sdk.getSession(),null);
});
test('lost send response uses the exact saved message and honours Retry-After',async()=>{
 const net=fakeRelay(), t={value:1780000000000}, now=()=>t.value;
 const sdk=net.client(), h=createController(sdk,{now}), p=createController(net.client(),{now});
 await h.create(2,config);
 await p.join(h.invitation());await p.step();await h.step();h.start();
 sdk.failAfterNextSend(43);
 await h.step();
 const pending=sdk.getSession().pending, requestCount=net.calls.length;
 assert.equal(h.snapshot().retryAt,now()+43000);
 t.value+=42999;await h.step();
 assert.deepEqual(sdk.getSession().pending,pending);
 assert.equal(net.calls.length,requestCount);
 t.value++;await h.step();
 assert.equal(net.messages.filter(m=>decode(m.data)?.type==='start').length,1);
 assert.equal(sdk.getSession().pending,null);
});
test('background polls less often and never sends cosmetic progress',async()=>{
 const net=fakeRelay(), t={value:1780000000000}, now=()=>t.value;
 const h=createController(net.client(),{now}), p=createController(net.client(),{now});
 await h.create(2,config);await p.join(h.invitation());await p.step();await h.step();
 t.value=h.start()+100;
 assert.ok(h.progress({elapsedMs:100,x:20,y:10,pose:'climb'}));
 await h.step({hidden:true}); // reliable start still sent
 const polls=net.calls.filter(c=>c==='poll').length;
 t.value+=timing.POLL_MS;
 await h.step({hidden:true});
 assert.equal(net.calls.filter(c=>c==='poll').length,polls);
 assert.equal(net.messages.filter(m=>decode(m.data)?.type==='progress').length,0);
 h.stop();
 await h.step();assert.equal(net.calls.filter(c=>c==='poll').length,polls);
 h.leave();assert.equal(h.invitation(),null);
});
test('a participant can finish whilst awaiting a poll',async()=>{
 const net=fakeRelay(), t={value:1780000000000}, now=()=>t.value;
 const sdk=net.client(), originalPoll=sdk.poll;
 let release;
 sdk.poll=async()=>{
  if(release!==false)await new Promise(r=>{release=r;});
  return originalPoll();
 };
 release=false;
 const h=createController(sdk,{now}), p=createController(net.client(),{now});
 await h.create(2,config);await p.join(h.invitation());await p.step();await h.step();
 t.value=h.start()+4000;release=null;
 const polling=h.step();
 // The reliable start is sent before polling; wait up to one event-loop tick
 // for the pending poll and then finish without waiting for the network.
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(typeof release,'function');
 assert.equal(h.result(3999,'finished'),true);
 assert.equal(sdk.getSession().gameState.localResult.elapsedMs,3999);
 release();await polling;
 assert.equal(net.messages.filter(m=>decode(m.data)?.type==='result').length,1);
});

test('a full eight-seat race retains terminal positions and waits for every delivery receipt',async()=>{
 const net=fakeRelay(), t={value:1780000000000}, now=()=>t.value;
 const players=Array.from({length:8},()=>createController(net.client(),{now}));
 const [host,...guests]=players;
 const pump=async(list,count=1)=>{for(let i=0;i<count;i++){for(const r of list)await r.step();t.value+=2500;}};
 await host.create(8,config);
 for(const r of guests)await r.join(host.invitation());
 await pump(players,3);assert.equal(host.snapshot().canStart,true);
 t.value=host.start();await pump(players,3);
 for(let i=0;i<8;i++){
  const out=i===7;
  assert.ok(players[i].result(5300+i*100,out?'out':'finished',{x:out?317:2200,points:i}));
 }
 await pump(players,1);await assert.rejects(host.finish(),/race_results_pending/);
 await pump(players.slice(0,7),6);
 assert.equal(host.snapshot().allResults,true);
 assert.equal(host.snapshot().canFinish,false);
 assert.deepEqual(host.snapshot().runners[8].result,{elapsedMs:6000,outcome:'out',x:317,points:7});
 await pump(players,6);
 assert.ok(guests.every(r=>r.snapshot().allResults&&r.snapshot().receiptSent));
 assert.equal(host.snapshot().canFinish,true);
 await host.finish();assert.ok(net.calls.includes('finish'));
});

test('a 3-of-4 start closes the roster before exchange; lost reply recovers from poll',async()=>{
 const net=fakeRelay({current:true}),t={value:1780000000000},now=()=>t.value;
 const sdk=net.client(),h=createController(sdk,{now}),p=createController(net.client(),{now}),q=createController(net.client(),{now});
 const pump=async(count=1)=>{for(let i=0;i<count;i++){for(const r of [h,p,q])await r.step();t.value+=2500;}};
 await h.create(4,config);const invite=h.invitation();
 await p.join(invite);await q.join(invite);
 await pump(2);
 assert.equal(h.snapshot().canStart,true);
 assert.equal(net.calls.includes('send'),false,'no pre-start packets');
 sdk.failAfterNextSend(43);
 await assert.rejects(h.start(),{code:'rate_limited'});
 assert.equal(h.snapshot().startAt,0);
 await assert.rejects(createController(net.client(),{now}).join(invite),{status:404});
 await pump(6);
 assert.ok([h,p,q].every(r=>r.snapshot().seats===3&&r.snapshot().startAt===h.snapshot().startAt));
 assert.equal(net.calls.filter(x=>x==='start').length,1);
 t.value=Math.max(t.value,h.snapshot().startAt+6000);
 await Promise.all([h,p,q].map((r,i)=>r.result(5300+i*100,'finished',{x:1120,points:i})));
 await pump(9);
 assert.equal(h.snapshot().canFinish,true);
 assert.ok([p,q].every(r=>r.snapshot().allResults&&r.snapshot().receiptSent));
 await h.finish();assert.ok(net.calls.includes('finish'));
});

test('two-player direct extension is cosmetic and cannot replace relay progress or results',async()=>{
 const net=fakeRelay(), hostSdk=net.client(), guestSdk=net.client(),time={value:1780000000000};
 const now=()=>time.value,key='a'.repeat(43),calls=[];
 const roomProfiles={restoreLobby:l=>l,looksLike:()=>false,playerDisplay:()=>null};
 const direct={
  prepare(info){assert.equal(info.seats,2);assert.equal(info.secret,key);},
  async accept(raw,from){calls.push([raw,from]);},
  send(p){calls.push(p);},position:p=>p,reset(){},next:()=>null,shift(){}
 };
 const started={version:1,seats:2,config,startAt:now()-1000,profileLobby:{roomKey:key,seatCount:2,sent:true}};
 await hostSdk.create(2,started);await guestSdk.join('test-room','join-secret',started);
 const host=createController(hostSdk,{now,roomProfiles,direct}),guest=createController(guestSdk,{now,roomProfiles});
 host.resume();guest.resume();
 net.inject(2,'HRD1:opaque-signal');
 assert.equal(host.progress({elapsedMs:1000,x:100,y:0,pose:'run'}),true);
 await host.step();await guest.step();
 assert.deepEqual(calls, [{elapsedMs:1000,x:100,y:0,pose:'run'},['HRD1:opaque-signal',2]]);
 assert.equal(guest.snapshot().runners[1].progress.x,100);
 assert.equal(host.result(1000,'finished',{x:120,points:3}),true);
 await host.step();time.value+=timing.POLL_MS;await guest.step();
 assert.equal(guest.snapshot().runners[1].result.points,3);
});
test('a completed race can repeat and change course in the same room, isolating every round',async()=>{
 const net=fakeRelay(),clock={t:1780000000000},now=()=>clock.t;
 const hs=net.client(),gs=net.client(), h=createController(hs,{now});
 let g=createController(gs,{now,courseLimit:()=>8});
 await h.create(2,config);await g.join(h.invitation());await g.step();await h.step();
 const start=h.start();await h.step();clock.t=start;await g.step();
 async function run(round,level){
  assert.equal(h.snapshot().round,round);assert.equal(g.snapshot().round,round);
  assert.equal(g.snapshot().config.level,level);
  assert.equal(h.snapshot().allResults,false);assert.equal(g.snapshot().localResult,null);
  assert.equal(g.snapshot().runners[1],undefined);
  await assert.rejects(h.repeat(level),/race_not_ready/);
  if(round===2){
   net.inject(2,encode({type:'result',outcome:'out',elapsedMs:100,x:99,points:5}));
   net.inject(1,encode({type:'progress',elapsedMs:100,x:999,y:0,pose:'run'}));
   clock.t+=3000;await h.step();await g.step();
   assert.deepEqual(h.snapshot().runners,{});assert.deepEqual(g.snapshot().runners,{});
  }
  assert.ok(h.result(200,'finished',{x:3500,points:1}));
  if(round===1){
   // A previous position can be ahead of the time on a recovered terminal state.
   assert.ok(g.progress({elapsedMs:240,x:1000,y:0,pose:'run'}));
   await g.step();clock.t+=3000;await h.step();
  }
  assert.ok(g.result(220,round===1?'out':'finished',{x:round===1?950:3500,points:2}));
  for(let i=0;i<4;i++){clock.t+=3000;await h.step();await g.step();}
  assert.equal(h.snapshot().canRepeat,true);
  assert.equal(h.snapshot().closeAfterResults,false);
 }
 await run(1,config.level);
 assert.equal(h.snapshot().runners[2].result.outcome,'out');
 assert.equal(h.snapshot().somebodyLeft,false);
 assert.equal(h.snapshot().courseLimit,8);
 await assert.rejects(h.repeat(9),/race_not_ready/);
 const second=await h.repeat(config.level);
 assert.equal(h.snapshot().round,1);
 assert.equal(h.snapshot().startPending,true);
 hs.failAfterNextSend(4); // Relay accepted the packet, but response was lost.
 await h.step();
 assert.equal(h.snapshot().round,1);
 assert.equal(h.snapshot().startPending,true);
 clock.t=second;await h.step();await g.step();
 assert.equal(net.messages.filter(m=>decode(m.data)?.type==='start'&&decode(m.data).round===2).length,1);
 await run(2,config.level);
 clock.t=await h.repeat(8);await h.step();await g.step();
 g.stop();g=createController(gs,{now,courseLimit:()=>8});g.resume();
 await run(3,8);
 assert.equal(net.calls.filter(x=>x==='create').length,1);assert.equal(net.calls.filter(x=>x==='join').length,1);
 assert.equal(g.depart(),true);
 clock.t+=3000;await g.step();
 // A stale host result screen still offers repeat: the fresh poll must
 // observe the real departure before scheduling another round.
 assert.equal(h.snapshot().canRepeat,true);
 await assert.rejects(h.repeat(8),/race_not_ready/);
 assert.equal(g.snapshot().departureSent,true);
 assert.equal(h.snapshot().canRepeat,false);
 assert.equal(h.snapshot().closeAfterResults,true);
 await h.finish();assert.ok(net.calls.includes('finish'));
});
test('a legacy or unannounced seat does not unlock higher courses for the room',async()=>{
 const net=fakeRelay(),now=()=>1780000000000;
 const host=createController(net.client(),{now,courseLimit:()=>8}),old=net.client();
 await host.create(2,{...config,level:2});
 const i=host.invitation();await old.join(i.gameId,i.joinKey,null);
 old.queue(encode({type:'multi'}),null);await old.sendPending();
 old.queue(encode({type:'ready'}),null);await old.sendPending();
 await host.step();
 assert.equal(host.snapshot().courseLimit,0);
 assert.equal(host.snapshot().courseLocked,true);
 assert.equal(host.snapshot().canStart,false);
 assert.throws(()=>host.start(),/race_not_ready/);
 assert.equal(decode('h1:["u",16]'),null);
});

test('online access follows the displayed order, not the stable course IDs',async()=>{
 const net=fakeRelay(),now=()=>1780000000000;
 const host=createController(net.client(),{now,courseLimit:()=>15});
 await assert.rejects(async()=>host.create(2,{...config,level:5}),/race_course_locked/);
 await host.create(2,{...config,level:15});
 const peer=createController(net.client(),{now,courseLimit:()=>6});
 await peer.join(host.invitation());
 await peer.step();await host.step();
 assert.equal(host.snapshot().courseLimit,15);
 assert.equal(host.snapshot().config.level,15);
 assert.ok(host.snapshot().meadowEdition);
});

test('version 12 adds spaced shelters; older invitations keep their previous layout and flax rules',()=>{
 const p=require('./prototype/hamster-room-profiles.js').create({
  profiles:require('./online/game4m3-profile.js'),invites:require('./online/game4m3-invite.js'),figureIds:[]
 });
 const lobby=p.restoreLobby({version:2,roomKey:Buffer.alloc(32,3).toString('base64url'),seatCount:2,own:{name:'Flocke'}},1);
 const session={gameId:'1200000042',playerId:1,joinKey:'a'.repeat(64)};
 for(const [version,m,b,v,h,f,spaced] of [[6,false,false,false,false,false,false],[7,true,false,false,false,false,false],[8,true,true,false,false,false,false],[9,true,true,true,false,false,false],[10,true,true,true,true,false,false],[11,true,true,true,true,true,false],[12,true,true,true,true,true,true]]){
  const url=p.link(session,lobby,config,'https://4m3projects.github.io/rennen-und-springen/hamsterrennen.html',m,b,v,h,f,spaced);
  const invite=p.parseInvite(new URL(url).hash);
  assert.equal(invite.rules[0],version);
  assert.equal(p.meadowRules(invite),m);assert.equal(p.sharperBirds(invite),b);assert.equal(p.variedCourses(invite),v);assert.equal(p.hostChooses(invite),h);assert.equal(p.longFlax(invite),f);assert.equal(p.spacedShelters(invite),spaced);
 }
});

test('fast rendering is separate from results and pauses during verified duplex direct or when hidden',async()=>{
 const net=fakeRelay(), time={value:1780000000000}, now=()=>time.value;
 const host=net.client(), guest=net.client(), steps=[];let healthy=true,awaiting;
 const live={
  step(info,callbacks){steps.push([info.seats,callbacks]);if(!awaiting)awaiting=new Promise(()=>{});},
  reset(){},suspend(){}
 };
 const direct={duplex:()=>healthy,status:()=>healthy?'direct':'fallback',position:()=>({elapsedMs:1000,x:100,y:0,pose:'run'}),reset(){},prepare(){},send(){},next:()=>null,shift(){}};
 const state={version:1,seats:2,config,startAt:now()-1000};
 await host.create(2,state);await guest.join('test-room','join-secret',state);
 const h=createController(host,{now,live,direct});
 h.resume();
 const p=elapsedMs=>({elapsedMs,x:23,y:0,pose:'run'});
 h.progress(p(1000));await h.step();
 assert.equal(steps.length,0);assert.equal(h.motionStatus(),'direct');
 assert.equal(h.motionPosition(2,null).x,100);
 healthy=false;time.value+=250;h.progress(p(1250));
 assert.equal(steps.length,1);const [seats,c]=steps[0];assert.equal(seats,2);
 assert.deepEqual(JSON.parse(await c.write()),[1,1250,23,0,0]);
 await c.receive({from:2,data:'[1,1250,200,0,0]',age:0},now(),0,()=>true);
 assert.equal(h.motionStatus(),'live');assert.equal(h.motionPosition(2,null).x,200);
 assert.equal(h.snapshot().runners[2],undefined,'live positions are never persisted');
 h.progress(p(1250),{hidden:true});assert.equal(steps.length,1);
 assert.equal(h.result(1250,'finished'),true);await h.step();
 assert.equal(steps.length,1);
 assert.equal(net.messages.filter(m=>decode(m.data)?.type==='result').length,1,'finish is independent of the live request');
});
