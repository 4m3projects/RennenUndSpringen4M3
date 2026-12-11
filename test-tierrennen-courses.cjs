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
 a.deepEqual(R.courses.map(c=>c.id),['oval','logs','pond','ditch','ridge']);
 a.equal(R.nextUnlock(1,'oval'),2);a.equal(R.nextUnlock(2,'oval'),2);
 a.equal(R.nextUnlock(1,'ridge'),1);a.equal(R.nextUnlock(5,'ridge'),5);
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
