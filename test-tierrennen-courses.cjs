'use strict';
const test=require('node:test');
const a=require('node:assert/strict');
const R=require('./tier-rules.js'),G=require('./tier-ghost.js');
function segment(id,at,lane,input,{speed=20,before=5.8,until=at+18}={}){
 const g=R.create(1,id);Object.assign(g,{s:at-before,lane,speed});
 for(let i=0;i<1000&&g.s<until;i++)R.step(g,1/60,{gas:1,...input(i)});
 return g;
}
test('levels are ordered, and only the latest unlocked finish opens the next',()=>{
 a.deepEqual(R.courses.map(c=>c.id),['oval','logs','pond','ditch','ridge','ferry','rafts','eagle','squirrels']);
 a.equal(R.nextUnlock(1,'oval'),2);a.equal(R.nextUnlock(2,'oval'),2);
 a.equal(R.nextUnlock(1,'ridge'),1);a.equal(R.nextUnlock(5,'ridge'),6);a.equal(R.nextUnlock(8,'eagle'),9);a.equal(R.nextUnlock(9,'squirrels'),9);
 a.equal(R.upcoming({...R.create(1),s:40}).length,0);
});
test('a tree trunk can be jumped, avoided or hit once',()=>{
 const hit=segment('logs',44,0,()=>({}));
 a.equal(hit.hit,'log');a.equal(hit.hitSerial,1);a.equal(hit.strikes.size,1);
 a.equal(segment('logs',44,0,i=>({jump:i===0})).hitSerial,0);
 a.equal(segment('logs',44,3,()=>({})).hitSerial,0);
});
test('pond has a dry path; full-width ditch can be jumped including at outer edges',()=>{
 a.equal(segment('pond',130,-2,()=>({})).hit,'pond');
 a.equal(segment('pond',130,3,()=>({})).hitSerial,0);
 for(const l of [-4.6,0,4.6]){
  a.equal(segment('ditch',124,l,()=>({})).hit,'ditch');
  a.equal(segment('ditch',124,l,i=>({jump:i===0})).hitSerial,0);
 }
});
test('open trail has a separate finish, both curve directions and no wrapped collisions',()=>{
 const s=R.track(0,0,'ridge'),e=R.track(R.total,0,'ridge');
 a.ok(Math.hypot(s.x-e.x,s.z-e.z)>250);
 a.ok(R.track(20,0,'ridge').curve*R.track(55,0,'ridge').curve<0);
 a.equal(R.relative(4,R.total-4,'ridge'),R.total-8);
 const r=R.create(1,'ridge');a.equal(r.laps,1);
 for(let i=0;i<1800&&!r.done;i++)R.step(r,1/60,{gas:1});
 a.ok(r.done);a.equal(r.s,R.total);
});
test('bot pack completes all layouts without deadlocks',()=>{
 for(const course of R.courses){
  const grid=R.createGrid(2,['fox','hare','dog','cat'],course.id);
  for(let i=0;i<6400&&!grid.every(g=>g.done);i++)R.stepPack(grid,1/60,grid.map((r,j)=>R.botInput(r,grid,j+1)));
  a.ok(grid.every(g=>g.done),course.id+': '+grid.map(g=>g.s));
  if(course.id==='ditch')a.ok(grid.some(g=>g.hitSerial===0),'some bots clear all obstacles');
 }
});
test('course ghost never crosses course keys and keeps original oval recordings',()=>{
 const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 for(const id of ['oval','ridge']){
  const g=R.create(1,id),rec=G.create(1,'hare',id);
  for(let i=0;i<4000&&!g.done;i++){R.step(g,1/60,{gas:1});G.record(rec,g);}
  a.ok(G.save(storage,rec,g.time));a.ok(G.load(storage,1,g.time,id));
  a.equal(G.load(storage,1,g.time,'pond'),null);
 }
 a.equal(store.size,2);a.ok(G.load(storage,1));
});

test('fox first locally, one animal after each of levels 1–6, every animal online',()=>{
 a.deepEqual(R.animalChoices(1,'trial'),['fox']);
 a.deepEqual(R.animalChoices(2,'trial'),['fox','hare']);
 a.deepEqual(R.animalChoices(2,'cpu'),['fox','hare']);
 for(let i=1;i<=8;i++)a.equal(R.animalChoices(i,'trial').length,Math.min(i,7));
 a.deepEqual(R.animalChoices(1,'online'),R.animals);
});
test('ferry requires a jump while docked and then carries the rider all the way',()=>{
 const g=R.create(1,'ferry'),h=R.featureAt(g.course);
 Object.assign(g,{s:h.gate-.2,speed:14,time:3});
 for(let i=0;i<5;i++)R.step(g,1/60,{gas:1});
 a.equal(g.s,h.gate);a.equal(R.featureHint(g),'ferryWait');
 R.step(g,1/60,{jump:true});a.equal(g.feature,null);
 while(!R.ferryPose(h,g.time).docked)R.step(g,1/60,{gas:1});
 R.step(g,1/60,{jump:true});a.equal(g.feature.phase,'jump');
 let boarded=false,travelled=false;
 for(let i=0;i<260;i++){R.step(g,1/60,{});boarded||=g.feature?.phase==='ride';travelled||=g.s>h.at+8&&g.s<h.end;}
 a.ok(boarded&&travelled&&g.s>h.end&&g.hitSerial===0);
});
test('a water miss returns to the previous safe location without ending the race',()=>{
 const g=R.create(1,'rafts'),h=R.featureAt(g.course);
 Object.assign(g,{s:h.gate,lane:-4,time:.9});
 R.step(g,1/60,{jump:true});a.equal(g.feature.phase,'raftJump');
 for(let i=0;i<60&&!R.raftWet(h,g);i++)R.step(g,1/60,{});
 a.ok(R.raftWet(h,g));a.equal(g.feature.phase,'rescue');a.equal(R.featureHint(g),'raftSplash');
 const missed=g.time;
 for(let i=0;i<170&&g.feature;i++)R.step(g,1/60,{});
 a.equal(g.s,h.gate);a.ok(g.time>missed+2.6);a.equal(g.done,false);
 const stages=[];
 for(let i=0;i<2000&&g.s<=h.end;i++){
  R.step(g,1/60,R.botInput(g,[g],1));
  if(g.feature?.phase==='ride'&&!stages.includes(g.feature.raft))stages.push(g.feature.raft);
 }
 a.deepEqual(stages,[0,1,2]);a.ok(g.s>h.end);a.equal(g.hitSerial,1);
});
test('eagle requires jumping at the ramp, follows a visible arc and returns the runner safely',()=>{
 const g=R.create(1,'eagle'),h=R.featureAt(g.course);
 Object.assign(g,{s:h.at-2,speed:20,lane:1.55});
 for(let i=0;i<100;i++)R.step(g,1/60,{gas:1});
 a.equal(g.s,h.gate);a.equal(R.featureHint(g),'eagleJump');
 R.step(g,1/60,{jump:true});a.equal(g.feature.phase,'eagle');
 let altitude=0;
 for(let i=0;i<210;i++){R.step(g,1/60,{});altitude=Math.max(altitude,R.featureRise(h,g.s));}
 a.ok(altitude>5);a.ok(g.s>h.end);a.equal(g.feature,null);a.equal(g.hitSerial,0);
});
test('advanced replay keeps samples and its original animal through assisted crossings',()=>{
 const m=new Map(),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
 for(const id of ['ferry','rafts','eagle']){
  const g=R.create(1,id),rec=G.create(1,'deer',id);
  for(let i=0;i<4600&&!g.done;i++){R.step(g,1/60,R.botInput(g,[g],1));G.record(rec,g);}
  a.ok(g.done,id);a.ok(G.save(storage,rec,g.time),id);
  a.equal(G.load(storage,1,g.time,id).animal,'deer');
 }
});

test('all animals land securely on the moving deck from either side or center',()=>{
 for(const id of ['ferry','rafts']){
  const h=R.featureAt(id);
  for(const animal of R.animals)for(const origin of [-4.6,-2.5,0,2.5,4.6]){
   const g=Object.assign(R.create(1,id),{animal,s:h.gate,lane:origin,time:id==='ferry'?1.31:origin>0?1.32:3.88});
   const names=new Set();let rides=0,steps=0;
   while(g.s<h.end+.8&&steps++<1200){
    const from=g.feature?.raft;
    const next=from==null?0:from+1;
    const target=id==='ferry'?R.ferryPose(h,g.time):next===3?{lane:g.lane}:R.raftPose(h,g.time,next);
    const inputs=id==='ferry'?{gas:1,jump:!g.jumpTime&&g.s===h.gate&&target.docked}:R.botInput(g,[g],1);
    const before=g.s;R.step(g,1/60,inputs);
    a.ok(g.s+1e-7>=before,'a good jump never slides backwards');
    if(g.feature?.phase==='ride'){
     rides++;names.add(g.feature.raft);
     const deck=R.platformAt(h,g.s,g.lane,g.time,id==='ferry'?.84:.59);
     a.ok(deck,animal+' misses '+id+' after starting at '+origin);
     a.ok(Math.abs(g.s-deck.s)<.035,'all paws are centered lengthwise');
     a.equal(R.crossingSurface(h,g.s),deck.y,'foot height equals deck height');
    }
    if(!g.feature&&g.s===h.gate)a.equal(R.crossingSurface(h,g.s),0,'paws wait on dry bank');
   }
   a.ok(rides>0&&g.s>=h.end+.8&&g.hitSerial===0,animal+' finishes '+id+' from '+origin);
   a.deepEqual([...names],id==='ferry'?[0]:[0,1,2]);
  }
 }
});


test('free raft jumps land from either edge or the center, with narrower fully moving decks',()=>{
 const h=R.featureAt('rafts');
 a.ok(R.raftPose(h,1,0).halfWidth<R.ferryPose(h,1).halfWidth*.5);
 a.ok(R.raftPose(h,1.35,0).lane-R.raftPose(h,4.1,0).lane>6.5);
 for(const from of [0,1,2])for(const offset of [-.9,0,.9]){
  const g=R.create(1,'rafts');
  for(let t=0;t<25;t+=.01){
   const deck=R.raftPose(h,t,from);
   Object.assign(g,{time:t,lane:deck.lane+offset,s:deck.s,feature:{phase:'ride',raft:from}});
   if(R.featureHint(g)==='raftShore'||from<2&&Math.abs(g.lane-R.raftPose(h,t+.65,from+1).lane)<.5)break;
  }
  a.ok(g.time<24.99);
  R.step(g,1/60,{jump:true});a.equal(g.feature.phase,'raftJump');
  for(let i=0;i<48&&g.feature?.phase==='raftJump';i++)R.step(g,1/60,{});
  a.equal(g.hitSerial,0);
  if(from<2)a.equal(g.feature.raft,from+1);else a.ok(g.s>h.end);
 }
});
test('after a second-deck miss only the last safe deck is lost as time, not race progress',()=>{
 const h=R.featureAt('rafts'),t=2.2,deck=R.raftPose(h,t,0);
 const g=Object.assign(R.create(1,'rafts'),{s:deck.s,lane:deck.lane,time:t,feature:{phase:'ride',raft:0}});
 a.equal(R.featureHint(g),'raftWait');
 R.step(g,1/60,{jump:true});
 for(let i=0;i<50&&!R.raftWet(h,g);i++)R.step(g,1/60,{});
 a.ok(R.raftWet(h,g));
 const first=g.time;let turned=false,swam=false,climbed=false,wentBack=false;
 for(let i=0;i<170&&g.feature?.phase==='rescue';i++){
  const before={...g};
  R.step(g,1/60,{jump:true,steer:1,gas:1});
  const pose=R.raftRescuePose(h,g);
  turned||=(pose?.turn??0)>3;
  swam||=!!pose?.swimming;climbed||=!!pose?.climbing;wentBack||=g.s<before.s;
  a.ok(Math.hypot(g.s-before.s,g.lane-before.lane)<.30,'no teleport at any rescue frame');
  a.equal(g.jumpTime,0,'jump inputs during the rescue are not buffered');
 }
 a.ok(turned&&swam&&climbed&&wentBack);
 a.ok(g.time-first>=2.67);
 a.equal(g.feature?.raft,0);a.equal(g.feature?.phase,'ride');a.equal(g.s,deck.s);
 a.ok(R.platformAt(h,g.s,g.lane,g.time,.60));
});
test('a best-time ghost can preserve a raft water retry without using the legacy best',()=>{
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)},id='rafts';
 const g=R.create(1,id),rec=G.create(1,'fox',id),h=R.featureAt(id);let forced=false;
 for(let tick=0;tick<7500&&!g.done;tick++){
  let inp=R.botInput(g,[g],1);
  if(!forced&&g.s===h.gate){g.lane=R.raftPose(h,g.time+.6,0).lane>0?-4.5:4.5;inp={jump:true};forced=true;}
  R.step(g,1/60,inp);G.record(rec,g);
 }
 a.ok(forced&&g.done&&g.hitSerial>0);
 a.ok(G.save(storage,rec,g.time));const ghost=G.load(storage,1,g.time,id);a.ok(ghost);
 const samples=Array.from({length:Math.floor(ghost.time*20)},(_,i)=>G.at(ghost,i/20));
 a.ok(samples.some(p=>R.raftRescuePose(h,p)?.swimming));
 a.ok(samples.some(p=>R.raftRescuePose(h,p)?.climbing));
 a.ok([...map.keys()].every(k=>k.endsWith('rafts:v4:1')));
});

test('all point-to-point races support five connected passes without a reset',()=>{
 for(const course of R.courses.filter(c=>c.open)){
  for(let n=1;n<5;n++){
   const a0=R.track(R.total*n-.001,1,course.id),b=R.track(R.total*n+.001,1,course.id);
   a.ok(Math.hypot(a0.x-b.x,a0.z-b.z)<.01,'connected center and lane at '+course.id);
   a.ok(Math.abs(a0.a-b.a)<.001,'continuous heading at '+course.id);
  }
  const g=R.create(5,course.id);const visited=new Set(),boards=new Set();
  for(let i=0;i<18000&&!g.done;i++){
   const before=g.s;R.step(g,1/60,R.botInput(g,[g],1));
   a.ok(Math.abs(g.s-before)<.55,'continuous race position');
   const lap=Math.floor(g.s/R.total);
   if(lap<5)visited.add(lap);
   if(g.feature?.phase==='ride')boards.add(lap);
   if(lap<5)a.ok(!g.done);
  }
  a.equal(g.laps,5);a.equal(g.s,5*R.total);a.ok(g.done,course.id);
  a.deepEqual([...visited],[0,1,2,3,4]);
  if(['ferry','rafts'].includes(course.id))a.deepEqual([...boards],[0,1,2,3,4]);
 }
});
test('second-pass raft returns use the second moving deck set and fit online packets',()=>{
 const Online=require('./tier-online.js'),t=2.2,h=R.featureAt('rafts',R.total),deck=R.raftPose(h,t,0);
 const a0=Object.assign(R.create(5,'rafts'),{s:deck.s,lane:deck.lane,time:t,feature:{phase:'ride',raft:0}});
 const b=R.create(5,'rafts');
 R.step(a0,1/60,{jump:true});
 for(let i=0;i<96;i++)R.step(a0,1/60,{});
 const wire=Online.encodePack([a0,b]),decoded=Online.decodePack(wire,R,[a0,b]);
 a.ok(decoded&&R.raftRescuePose(h,decoded[0])?.swimming);
 a.ok(Online.decodePack([[...wire[0].slice(0,10),99999],wire[1]],R,[a0,b])===null);
 for(let i=0;i<180&&a0.recoveryTime!=null;i++)R.step(a0,1/60,{});
 a.equal(a0.s,deck.s);a.equal(a0.feature.raft,0);
 a.ok(R.platformAt(h,a0.s,a0.lane,a0.time,.60));
});

test('the forest runout goes beyond the finish only on screen',()=>{
 const g=Object.assign(R.create(3,'ridge'),{s:3*R.total,time:70.25,done:true,stride:195});
 const start=R.finishView(g,0),middle=R.finishView(g,.28),end=R.finishView(g,.64);
 a.equal(start.s,g.s);a.ok(middle.s>g.s&&end.s>middle.s);
 a.ok(start.speed>middle.speed&&end.speed===0);
 a.equal(end.time,g.time);a.equal(g.s,3*R.total);
 a.equal(R.raceProgress(g).percent,100);
});
test('a late arriving raft cannot pass through a splashing runner',()=>{
 const h=R.featureAt('rafts');
 for(const from of [-1,0,1]){
  let fixture;
  for(let t=0;t<25&&!fixture;t+=.024){
   const old=from<0?null:R.raftPose(h,t,from),duration=from<0?.617:.657,next=from+1;
   const touchdown=R.raftPose(h,t+duration,next);
   for(const offset of [-.90,-.45,0,.45,.90]){
    const lane=old?old.lane+offset:offset;
    if(Math.abs(lane-touchdown.lane)<touchdown.halfWidth+.06)continue;
    if(!Array.from({length:29},(_,i)=>R.raftPose(h,t+duration+i/60,next)).some(p=>Math.abs(p.lane-lane)<.8))continue;
    fixture={s:old?.s??h.gate,lane,time:t,feature:old?{phase:'ride',raft:from}:null};break;
   }
  }
  a.ok(fixture,'late sweep case for '+from);
  for(const animal of R.animals){
   const g=Object.assign(R.create(1,'rafts'),fixture,{animal});
   R.step(g,1/60,{jump:true});
   let missed=false,wetted=0,climbed=false;
   for(let i=0;i<240;i++){
    const prev={...g};
    R.step(g,1/60,{});
    const p=R.raftRescuePose(h,g);
    if(p){missed=true;climbed||=p.climbing;}
    if(p&&p.p<1.82){
     wetted++;
     a.equal(R.platformAt(h,g.s,g.lane,g.time),null,animal+' must stay in the clear channel');
     a.ok(Math.hypot(g.s-prev.s,g.lane-prev.lane)<.3);
    }
    if(missed&&!p)break;
   }
   a.ok(missed&&climbed&&wetted>90,animal);
   if(from>=0)a.equal(R.platformAt(h,g.s,g.lane,g.time,.59).index,from);
   else a.equal(g.s,h.gate);
  }
 }
});
test('successful jumps reach the edge, pull in, and stand in the deck for all species',()=>{
 const h=R.featureAt('rafts'),O=require('./tier-online.js');
 for(const animal of R.animals)for(const from of [-1,0,1]){
  let chosen;
  for(let t=0;t<20&&!chosen;t+=.02){
   const src=from<0?null:R.raftPose(h,t,from),d=R.raftPose(h,t+(from<0?.617:.657),from+1),lane=src?.lane??d.lane;
   if(Math.abs(lane-d.lane)<.43)chosen={s:src?.s??h.gate,lane,time:t,feature:src?{phase:'ride',raft:from}:null};
  }
  a.ok(chosen);
  const g=Object.assign(R.create(1,'rafts'),chosen,{animal});
  R.step(g,1/60,{jump:true});
  let boarded=0;
  for(let i=0;i<80;i++){
   const prev={...g};R.step(g,1/60,{});
   if(g.boardTime!=null){
    const deck=R.raftPose(h,g.time,from+1);
    a.ok(g.s<=deck.s&&g.s>=deck.s-deck.halfDepth-.77);
    a.ok(Math.hypot(g.s-prev.s,g.lane-prev.lane)<.27);
    a.equal(g.speed,0);
    const rival=R.create(1,'rafts'),copy=O.decodePack(O.encodePack([g,rival]),R,[g,rival]);
    a.ok(copy&&Math.abs(copy[0].boardTime-g.boardTime)<.011);
    boarded++;
   }
   if(boarded&&g.boardTime==null)break;
  }
  a.ok(boarded>=16);a.equal(g.feature.phase,'ride');
  a.equal(R.platformAt(h,g.s,g.lane,g.time,.60).index,from+1);
  a.equal(g.hitSerial,0);
 }
});
