const test=require('node:test');
const assert=require('node:assert/strict');
const {TRACKS,racer,advance,bot,setCourse}=require('./race.js');
const tick=(p,n,input)=>{for(let j=0;j<n;j++)advance(p,.01,input)};
test('first track starts without tunnels; a wall requires climbing',()=>{
 setCourse(0);const r=racer('Bobby');tick(r,250,{right:true});assert.equal(r.x,279);assert.equal(r.y,0);
 tick(r,60,{up:true});assert.equal(r.y,52);assert.equal(r.x,290);
 tick(r,40,{right:true});assert.ok(r.x>=362&&r.x<370);tick(r,55,{down:true});assert.equal(r.y,0);assert.equal(r.slow,0);
});
test('running off a ledge is slower, but the run continues',()=>{
 setCourse(0);const r=racer('Bobby');tick(r,250,{right:true,up:true});tick(r,65,{right:true});assert.ok(r.slow>0);
 const start=r.x;tick(r,10,{right:true});assert.ok(r.x>start&&r.x<start+10);
});
test('tunnel shortcut takes the hamster underground and across faster',()=>{
 setCourse(1);const r=racer('Bobby');r.x=414;tick(r,10,{down:true});assert.equal(r.tunnel,0);assert.ok(r.y<0);
 tick(r,68,{});assert.equal(r.x,675);assert.equal(r.tunnel,-1);assert.equal(r.y,0);
});
test('bird strike ends an exposed run but not a hidden or underground one',()=>{
 setCourse(2);let p=racer('Bobby');Object.assign(p,{x:1430,elapsed:6.68});tick(p,4,{});assert.ok(p.caught);
 p=racer('Bobby');Object.assign(p,{x:1430,elapsed:6.68});tick(p,4,{down:true});assert.ok(p.hidden&&!p.caught);tick(p,35,{});tick(p,1,{right:true});assert.ok(!p.hidden&&!p.caught);
 p=racer('Bobby');Object.assign(p,{x:1420,elapsed:6.68,tunnel:1});tick(p,4,{});assert.ok(!p.caught&&p.y<0);
});
test('computer completes each course',()=>{
 for(let i=0;i<TRACKS.length;i++){setCourse(i);const p=racer('Andy',true);for(let n=0;n<8000&&p.finished===null&&!p.caught;n++)advance(p,.01,bot(p));assert.ok(p.finished!==null,'course '+(i+1)+' x='+p.x+' caught='+p.caught);}
});
