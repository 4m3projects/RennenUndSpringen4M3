'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {squirrelPose,squirrelTransfer}=require('./tier-scene.js');
test('mount loads planted feet, pushes off, tucks and reaches for the saddle',()=>{
 const pose=t=>squirrelPose('mount',t);
 const [_,scale]=pose(.15);
 assert.ok(scale<.8);
 assert.equal(pose(.15)[3]+pose(.15)[5],0,'both paws planted in crouch');
 assert.ok(pose(.31)[2]>.20&&pose(.31)[4]<-.16,'forelegs reach, hindlegs push');
 assert.ok(pose(.48)[3]>.16&&pose(.48)[5]>.2,'both pairs tuck in the air');
 assert.ok(pose(.78)[2]>.20&&pose(.78)[5]>pose(.78)[3],'forelegs reach before hindlegs');
 assert.ok(pose(.9)[1]<.8&&pose(.9)[3]===0,'forepaws compress on contact');
 assert.ok(pose(.78)[6]>pose(.31)[6]+1,'tail follows through instead of staying rigid');
 const start=squirrelTransfer('mount',0,.82),top=squirrelTransfer('mount',.64,.82),end=squirrelTransfer('mount',1,.82);
 assert.ok(start.ground&&start.y===0&&start.x>.8);
 assert.ok(top.x>0&&top.x<start.x&&top.y>.85);
 assert.ok(!end.ground&&end.x===0&&end.y===.82,'lands on the actual back anchor');
});
test('dismount turns to the side, kicks off, compresses on landing and exits under its own gait',()=>{
 const pose=t=>squirrelPose('dismount',t);
 assert.ok(pose(.12)[1]<.75);
 assert.ok(pose(.28)[2]>.22&&pose(.28)[4]<-.20);
 assert.ok(pose(.42)[3]>.16&&pose(.42)[5]>.20);
 assert.ok(pose(.79)[1]<.75&&pose(.79)[3]===0&&pose(.79)[5]===0);
 assert.ok(pose(.88)[3]>pose(.96)[3]&&pose(.88)[5]<pose(.96)[5],'alternating pairs in scurry');
 const start=squirrelTransfer('dismount',0,.91),air=squirrelTransfer('dismount',.48,.91),
  land=squirrelTransfer('dismount',.78,.91),end=squirrelTransfer('dismount',1,.91);
 assert.ok(start.x===0&&start.y===.91&&air.y>.5&&air.x>0&&air.yaw<0);
 assert.ok(land.ground&&land.y<1e-8&&end.ground&&end.x>land.x&&end.back>land.back);
});
test('rider keeps paws planted but animates torso, head, tail and throw independently',()=>{
 const start=squirrelPose('ride',0,0,0,.8),gait=squirrelPose('ride',0,.16,0,.8);
 assert.notEqual(start[0],gait[0]);assert.notEqual(start[6],gait[6]);assert.notEqual(start[7],gait[7]);
 assert.deepEqual(gait.slice(2,6),[0,0,0,0]);
 const toss=squirrelPose('ride',0,.16,.5,.8);
 assert.ok(toss[2]>.20&&toss[3]>.20&&toss[4]===0);
});
