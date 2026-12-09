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
