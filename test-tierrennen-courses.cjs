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
 const r=R.create(5,'ridge');a.equal(r.laps,1);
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
test('rafts have three separate platforms, reject an early jump and require a final jump to shore',()=>{
 const g=R.create(1,'rafts'),h=R.featureAt(g.course);
 g.s=h.gate;g.lane=-4;g.time=.9;
 R.step(g,1/60,{jump:true});a.equal(g.s,h.gate);
 const stages=[];
 for(let i=0;i<1300&&g.s<=h.end;i++){
  R.step(g,1/60,R.botInput(g,[g],1));
  if(g.feature?.phase==='ride'&&!stages.includes(g.feature.raft))stages.push(g.feature.raft);
 }
 a.deepEqual(stages,[0,1,2]);a.ok(g.s>h.end);a.equal(g.hitSerial,0);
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
    a.ok(g.s+1e-7>=before,'distance must not go backwards');
    if(g.feature?.phase==='ride'){
     rides++;names.add(g.feature.raft);
     const deck=R.platformAt(h,g.s,g.lane,g.time,.84);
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


test('straight jumps cannot clear the moving rafts; alternate side markers and wait for alignment',()=>{
 const g=R.create(1,'rafts'),h=R.featureAt(g.course);
 Object.assign(g,{s:h.gate,lane:R.raftPose(h,.6,0).lane});
 R.step(g,1/60,{jump:true});
 for(let i=0;i<42;i++)R.step(g,1/60,{});
 a.equal(g.feature.raft,0);
 for(let i=0;i<600;i++){
  a.equal(R.featureHint(g),'raftRight');
  R.step(g,1/60,{jump:true});
  a.equal(g.feature.phase,'ride');a.equal(g.feature.raft,0);
 }
 for(let i=0;i<19;i++)R.step(g,1/60,{steer:1});
 a.ok(Math.abs(g.lane-R.raftPose(h,g.time,0).lane-R.raftMarker(0))<.08);
 let cue=R.featureHint(g);
 for(let i=0;i<450&&cue!=='raftJump';i++){R.step(g,1/60,{});cue=R.featureHint(g);}
 a.equal(cue,'raftJump');
 for(let i=0;i<50;i++)R.step(g,1/60,{jump:i<4});
 a.equal(g.feature.raft,1);
 a.equal(R.featureHint(g),'raftLeft');
});
