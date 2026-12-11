'use strict';
const test=require('node:test');
const a=require('node:assert/strict');
const R=require('./tier-rules.js'),O=require('./tier-online.js');
const dt=1/60,tick=(g,n,inputs)=>{for(let i=0;i<n;i++)R.stepPack(g,dt,inputs);};
test('all seven animals collect the same way, dismount and can collect a replacement',()=>{
 const first=R.squirrelSpotsNear(R.create(1,'squirrels'))[0];
 for(const animal of R.animals){
  const g=Object.assign(R.create(1,'squirrels'),{animal,s:first.s-.15,lane:first.lane,speed:14});
  R.step(g,dt,{gas:1});a.equal(g.squirrelRide,R.squirrelRide);a.equal(g.nuts,2);
  for(let n=0;n<290;n++)R.step(g,dt,{brake:true});
  a.ok(g.squirrelOff>0);a.equal(g.squirrelRide,0);a.equal(R.squirrelHint(g),'squirrelOff');
  for(let n=0;n<40;n++)R.step(g,dt,{});
  a.equal(g.squirrelOff,0);a.equal(g.nutTime,0);
  const next=R.squirrelSpotsNear(g)[1];Object.assign(g,{s:next.s-.15,lane:next.lane,speed:14});
  R.step(g,dt,{gas:1});a.equal(g.squirrelRide,R.squirrelRide);a.equal(g.nuts,2);
 }
 const g=Object.assign(R.create(1,'squirrels'),{s:first.s-.15,lane:-3.5,speed:14});
 R.step(g,dt,{gas:1});a.ok(!g.squirrelRide);
});
function pack(){
 const players=R.createGrid(1,['fox','hare','dog'],'squirrels');
 Object.assign(players[0],{s:32.84,lane:0,speed:16});
 Object.assign(players[1],{s:38,lane:0,speed:16});
 Object.assign(players[2],{s:25,lane:0,speed:16});
 return players;
}
test('a nut stops only the contacted racer, dislodges its rider, and requires accelerating again',()=>{
 const group=pack(),[shooter,target,behind]=group;
 tick(group,33,[{gas:1},{gas:1},{gas:1}]);
 a.equal(shooter.nutTarget,1);a.ok(shooter.nutTime>0);a.equal(shooter.nuts,1);
 Object.assign(target,{squirrelRide:3,nuts:1,nutCooldown:4});
 tick(group,30,[{gas:1},{gas:1},{gas:1}]);
 a.equal(target.hit,'nut');a.ok(target.impact>1.5);a.equal(target.speed,0);
 a.equal(target.squirrelRide,0);a.ok(target.squirrelOff>0);a.equal(target.nuts,0);
 a.notEqual(shooter.hit,'nut');a.notEqual(behind.hit,'nut');
 a.ok(target.s>38);a.ok(!target.done);
 const stopped=target.s;
 tick(group,35,[{gas:1,steer:1},{gas:1,steer:.8,jump:true},{gas:1,steer:1}]);
 a.equal(target.s,stopped);a.equal(target.speed,0);
 tick(group,100,[{gas:1,steer:1},{},{gas:1,steer:1}]);a.equal(target.impact,0);a.equal(target.speed,0);
 a.equal(target.s,stopped);
 tick(group,12,[{},{gas:1},{}]);a.ok(target.s>stopped);
});
test('a rival can dodge and a ghost is never targeted',()=>{
 let group=pack(),[shooter,target]=group;
 tick(group,33,[{gas:1},{gas:1},{gas:1}]);a.ok(shooter.nutTime>0);
 tick(group,32,[{gas:1},{gas:1,steer:1},{gas:1}]);a.notEqual(target.hit,'nut');
 group=pack();group[1].ghost=true;
 tick(group,65,[{gas:1},{gas:1},{gas:1}]);a.equal(group[0].nuts,2);a.equal(group[0].nutTime,0);
});
test('two nuts at most and an early animated hop off after the last throw',()=>{
 const group=pack(),[shooter,target]=group;group.pop();
 let sawSecond=false,sawHop=false;
 for(let i=0;i<190;i++){
  // Keep the mock rival within range independently of the first slow-down.
  Object.assign(target,{s:shooter.s+6,speed:shooter.speed,lane:shooter.lane});
  tick(group,1,[{gas:1},{gas:1}]);
  sawSecond||=shooter.nuts===0&&shooter.nutTime>0;
  sawHop||=shooter.squirrelOff>0&&shooter.time<R.squirrelRide;
 }
 a.ok(sawSecond);a.ok(sawHop);a.equal(shooter.nuts,0);
});
test('squirrel riding, dismount and nut impact remain bounded in encrypted Live packets',async()=>{
 const group=pack().slice(0,2);
 Object.assign(group[0],{squirrelRide:3.18,nutTime:.47,nutTarget:1});
 Object.assign(group[1],{squirrelOff:.39,hit:'nut',impact:1.75});
 const raw=O.encodePack(group,true);
 const remote=O.decodePack(raw,R,group);
 a.equal(remote[0].squirrelRide,3.18);a.equal(remote[0].nutTime,.47);a.equal(remote[0].nutTarget,1);
 a.equal(remote[1].squirrelOff,.39);a.equal(remote[1].hit,'nut');
 a.equal(remote[1].impact,1.75);
 a.equal(O.decodePack(raw,R,R.createGrid(1,['fox','hare'],'eagle')),null);
 for(const malformed of [0,-5,64*543,64*482+53,'250',250.5]){
  const over=structuredClone(raw);over[0][10]=malformed;
  a.equal(O.decodePack(over,R,group),null);
 }
 const cipher=O.createCipher('A'.repeat(43),'1000009999'),sample=[100000,10000000,604799999,'wildcat',1,['state',10000000,raw,null]];
 const wire=await cipher.seal('TRL1:',1,sample);
 a.ok(wire&&Buffer.byteLength(wire)<512);
 a.deepEqual(await cipher.open('TRL1:',1,wire),sample);
});
