'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {camera}=require('./race-depth.js');

test('3D camera follows the runner and genuinely foreshortens distant objects',()=>{
 for(const [w,h] of [[1200,620],[320,490],[480,96],[240,97]]){
  const cam=camera(w,h,350,44),sc=cam.project;
  const [x,y]=sc(350,44,0);
  assert.ok(x>w*.25&&x<w*.5&&y>h*.55&&y<h*.8);
  const height=(x,z)=>sc(x,z,0)[1]-sc(x,z,48)[1];
  assert.ok(height(350,44)>1.2*height(710,44));
  assert.ok(height(350,44)>1.2*height(350,320));
  assert.ok(sc(600,44,0)[0]>x,'race direction still reads to the right');
  assert.ok(sc(600,44,0)[1]<y,'forward track converges toward the horizon');
  for(const z of [-76,80,440,2200])for(const x of [cam.left,350,cam.right])assert.ok(sc(x,z,0).every(Number.isFinite));
 }
});

test('orbit centers the runner and clips geometry behind each viewing angle',()=>{
 const tau=2*Math.PI;
 for(const [w,h] of [[1200,620],[320,490],[480,96]])for(const yaw of [0,.57,Math.PI/2,Math.PI,3*Math.PI/2,tau-.001]){
  for(const pitch of [.20,.95]){
   const cam=camera(w,h,350,23,{yaw,pitch}),point=cam.project(350,23,0);
   assert.ok(point[0]>=w*.37-1e-8&&point[0]<=w*.5+1e-8,'runner stays in the central area during the camera transition');
   assert.ok(point.every(Number.isFinite));
   assert.deepEqual(cam.project.clip([cam.eye,cam.eye],false),[],'fully occluded segments are discarded');
   assert.equal(cam.project.clip([cam.eye,[350,23,0]],false).length,2,'a crossing segment is clipped, not flipped');
   assert.ok(cam.project.clip([cam.eye,[350,23,0]],false).flat().every(Number.isFinite));
  }
 }
});
