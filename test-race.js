const test=require('node:test');
const assert=require('node:assert/strict');
const {TRACKS,racer,advance,bot,validResume,restoreRacer,setCourse}=require('./race.js');
const tick=(p,n,input={})=>{for(let j=0;j<n;j++)advance(p,.01,input)};
function startAtWall(){setCourse(0);const r=racer('Bobby');tick(r,250,{right:true});return r;}
test('a short upward tap starts a full climb; horizontal movement waits',()=>{
 const r=startAtWall();assert.equal(r.x,272);assert.equal(r.y,0);
 tick(r,1,{up:true});assert.equal(r.climb,0);tick(r,20,{right:true});
 assert.ok(r.y>0&&r.y<52);assert.ok(r.x<290);
 tick(r,60);assert.equal(r.y,52);assert.equal(r.x,298);assert.equal(r.ledge,0);
});
test('a tap near the edge animates a safe hop with a soft landing',()=>{
 const r=startAtWall();tick(r,1,{up:true});tick(r,75);
 tick(r,34,{right:true});assert.ok(r.x>=356&&r.x<370);
 const from=r.x;tick(r,1,{down:true});assert.equal(r.drop,0);
 tick(r,19);assert.ok(r.x>from&&r.y>0&&r.drop===0);
 tick(r,38);assert.equal(r.y,0);assert.equal(r.x,412);assert.equal(r.slow,0);assert.ok(r.land>0);
});
test('running off a ledge is slower, but the run continues',()=>{
 const r=startAtWall();tick(r,1,{up:true});tick(r,75);tick(r,80,{right:true});assert.ok(r.slow>0);
 const start=r.x;tick(r,10,{right:true});assert.ok(r.x>start&&r.x<start+10);
});
test('the first track starts without tunnels; later shortcuts still work on a tap',()=>{
 assert.equal(TRACKS[0].tunnels.length,0);setCourse(1);const r=racer('Bobby');r.x=414;
 tick(r,1,{down:true});tick(r,9);assert.equal(r.tunnel,0);assert.ok(r.y<0);
 tick(r,68);assert.equal(r.x,675);assert.equal(r.tunnel,-1);assert.equal(r.y,0);
});
test('bird strike ends an exposed run but not a hidden or underground one',()=>{
 setCourse(2);let p=racer('Bobby');Object.assign(p,{x:1430,elapsed:6.68});tick(p,4);assert.ok(p.caught);
 p=racer('Bobby');Object.assign(p,{x:1430,elapsed:6.68});tick(p,4,{down:true});assert.ok(p.hidden&&!p.caught);tick(p,35);tick(p,1,{right:true});assert.ok(!p.hidden&&!p.caught);
 p=racer('Bobby');Object.assign(p,{x:1420,elapsed:6.68,tunnel:1});tick(p,4);assert.ok(!p.caught&&p.y<0);
});
test('computer completes each course',()=>{
 for(let i=0;i<TRACKS.length;i++){setCourse(i);const p=racer('Andy',true);for(let n=0;n<8000&&p.finished===null&&!p.caught;n++)advance(p,.01,bot(p));assert.ok(p.finished!==null,'course '+(i+1)+' x='+p.x+' caught='+p.caught);}
});
test('resume validates against the saved course even before the course loads',()=>{
 setCourse(0);
 for(const [level,key,id,x,y] of [[1,'climb',2,1372,43],[2,'ledge',3,1630,74],[2,'drop',4,2210,26],[2,'tunnel',2,1835,-17]]){
  const p={...racer('Bobby'),[key]:id,x,y};
  const save={v:1,mode:'solo',level,elapsed:18,players:[p]};
  assert.equal(validResume(save),save);
  assert.equal(validResume({...save,level:0}),null);
 }
});
test('legacy saves can resume during a climb or descent and finish the motion',()=>{
 setCourse(2);
 for(const key of ['climb','drop']){
  const p={...racer('Bobby'),[key]:4,x:key==='climb'?2089:2210,y:31};
  delete p.motion;delete p.dropX;
  const r=restoreRacer(p);assert.ok(r.motion>0);tick(r,125);
  assert.equal(r[key],-1);assert.ok(Number.isFinite(r.x));assert.equal(r.y,key==='climb'?64:0);
 }
});
