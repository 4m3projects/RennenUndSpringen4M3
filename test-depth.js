'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {camera,cameraYaw,yawLimit,hamsterStride}=require('./race-depth.js');

test('3D defaults to straight-on, keeps an elevated perspective and never reverses the course',()=>{
 for(const [w,h] of [[1200,620],[320,490],[480,96],[240,97]]){
  const cam=camera(w,h,350,44),sc=cam.project;
  const [x,y]=sc(350,44,0);
  assert.ok(x>w*.25&&x<w*.5&&y>h*.55&&y<h*.8);
  assert.equal(sc(600,44,0)[1],y,'straight-on path is level');
  assert.equal(cam.eye[0],350);
  const height=(wx,z)=>sc(wx,z,0)[1]-sc(wx,z,48)[1];
  assert.ok(height(350,44)>1.2*height(350,320),'far scenery is genuinely smaller');
  for(const angle of [-yawLimit,0,yawLimit]){
   const view=camera(w,h,350,44,{yaw:angle});
   assert.ok(view.project(390,44,0)[0]>view.project(350,44,0)[0]);
   assert.equal(view.eye[2],cam.eye[2],'pitch does not change');
  }
 }
});

test('3D yaw stops at the two oblique views and clips off-camera geometry',()=>{
 assert.equal(cameraYaw(8),yawLimit);
 assert.equal(cameraYaw(-8),-yawLimit);
 assert.equal(cameraYaw(null),0);
 for(const [w,h] of [[1200,620],[320,490],[480,96]])for(const yaw of [-8,-yawLimit,0,yawLimit,8]){
  const cam=camera(w,h,350,23,{yaw,pitch:.95}),point=cam.project(350,23,0);
  assert.ok(point[0]>=w*.36&&point[0]<=w*.45);
  assert.ok(point.every(Number.isFinite));
  assert.deepEqual(cam.eye,camera(w,h,350,23,{yaw:cameraYaw(yaw)}).eye);
  assert.deepEqual(cam.project.clip([cam.eye,cam.eye],false),[]);
  assert.equal(cam.project.clip([cam.eye,[350,23,0]],false).length,2);
  assert.ok(cam.project.clip([cam.eye,[350,23,0]],false).flat().every(Number.isFinite));
 }
});

test('3D stride puts weight on touching paws while the opposite legs swing',()=>{
 for(let step=0;step<40;step+=.17){
  const paws=[true,false].flatMap(front=>[-1,1].map(side=>hamsterStride(step,front,side)));
  assert.ok(paws.some(p=>p.lift===0));
  assert.ok(paws.every(p=>Number.isFinite(p.x)&&p.lift>=0&&p.lift<=9));
 }
 assert.notEqual(hamsterStride(4.5,true,-1).lift,hamsterStride(4.5,true,1).lift);
 assert.notEqual(hamsterStride(2,true,1).x,hamsterStride(3,true,1).x);
});

test('3D climb reaches toward the lip, pushes with the hind paws and settles onto the box',()=>{
 const {hamsterClimbPose}=require('./race-depth.js');
 const ledge=[100,155,56], start=hamsterClimbPose({x:82,y:0,motion:0},ledge,1,false);
 const pull=hamsterClimbPose({x:83,y:31,motion:.54},ledge,1,false);
 const end=hamsterClimbPose({x:108,y:56,motion:1},ledge,1,false);
 assert.equal(pull.paws.length,4);
 assert.ok(pull.lean>.8);
 assert.ok(pull.paws.filter(p=>p.front).every(p=>p.x>=100&&p.y>56));
 const rear=pull.paws.filter(p=>!p.front);
 assert.ok(rear[0].x>start.paws.find(p=>!p.front).x&&rear[0].y!==rear[1].y);
 assert.equal(end.lean,0);
 assert.ok(end.paws.every(p=>Math.abs(p.y-59.65)<1e-10));
});

test('the 3D brook covers the playable deck but stops shy of the forest',()=>{
 const {streamOutline}=require('./race-depth.js'),bank=streamOutline(400,575);
 assert.deepEqual(bank.slice(0,3),[[400,-76],[575,-76],[575,93]]);
 assert.equal(Math.max(...bank.map(p=>p[1])),124);
 assert.ok(bank.every(([x])=>x>=400&&x<=575));
});
test('3D flax holds the stalk near the mouth while chewing and lets it spring back',()=>{
 const {flaxRig}=require('./race-depth.js');
 assert.equal(flaxRig(.1,false).grip,0);
 assert.equal(flaxRig(.50,false).grip,1);
 assert.equal(flaxRig(.80,false).reach,1);
 assert.notEqual(flaxRig(.5,false).chew,flaxRig(.58,false).chew);
 assert.equal(flaxRig(.50,true).chew,0);
 assert.equal(flaxRig(1,false).grip,0);
});

test('sand rolls are distinct, with stance restored at each end and no motion in reduced mode',()=>{
 const {sandPose}=require('./race-depth.js'),near=sandPose(.22),far=sandPose(.72);
 assert.ok(near.dz>10&&far.dz<-10);
 assert.ok(near.roll>0&&far.roll<0&&near.rise>10);
 for(const p of [0,.5,1]){
  const pose=sandPose(p);
  assert.ok(Math.abs(Math.sin(pose.roll))<1e-8);
  assert.ok(Math.abs(pose.dx)<1e-8&&Math.abs(pose.dz)<1e-8);
 }
 assert.deepEqual(sandPose(.36,2,true),{roll:0,dx:0,dz:0,rise:3,kick:0});
});
