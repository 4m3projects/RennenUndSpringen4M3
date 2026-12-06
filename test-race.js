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
test('the four target times are distinct and even Extreme is attainable on all courses',()=>{
 const {TARGETS,targetTime,meetsTarget}=require('./race.js');
 for(let level=0;level<TRACKS.length;level++){
  assert.ok(TARGETS.easy[level]>TARGETS.normal[level]&&TARGETS.normal[level]>TARGETS.hard[level]&&TARGETS.hard[level]>TARGETS.extreme[level]);
  setCourse(level);
  const p=racer('Bobby');
  for(let n=0;n<8000&&p.finished===null&&!p.caught;n++)advance(p,.01,{...bot(p),pace:1});
  assert.ok(p.finished<=targetTime(level,'extreme'));
  assert.ok(meetsTarget(p.finished,level,'extreme'));
 }
});
test('a missed target records a best time but does not unlock a course; a time equal to the displayed goal counts',()=>{
 const {emptyProgress,applyFinish,meetsTarget}=require('./race.js');
 const slow=applyFinish(emptyProgress(),12.01,0,'normal');
 assert.equal(slow.unlocked,0);assert.equal(slow.best.normal[0],12.01);
 assert.equal(meetsTarget(12.004,0,'normal'),true);
 const pass=applyFinish(slow,12,0,'normal');
 assert.equal(pass.unlocked,1);assert.equal(pass.best.normal[0],12);
 const retry=applyFinish(pass,15,0,'normal');
 assert.equal(retry.unlocked,1);assert.equal(retry.best.normal[0],12);
 const last=applyFinish(retry,18,2,'hard');
 assert.equal(last.unlocked,2);assert.equal(last.best.hard[2],18);
 assert.equal(last.best.easy[2],undefined);assert.equal(pass.best.hard[2],undefined);
});
test('existing course unlocks migrate from points without importing best times',()=>{
 const {migratePoints}=require('./race.js');
 const old=migratePoints([['Jens',6],['Isa',2],['Other',1]]);
 assert.equal(old.get('jens').unlocked,2);
 assert.equal(old.get('isa').unlocked,1);
 assert.equal(old.has('other'),false);
 assert.deepEqual(old.get('jens').best.normal,[]);
});
function delayedRacer(level,size,missed){
 setCourse(level,size);
 const p=racer('Bobby'), step=1/60, delay=.15;
 let pending=null, cooldown=0, wasBusy=false, climbs=0;
 for(let frame=0;frame<7800&&p.finished===null&&!p.caught;frame++){
  const busy=p.climb>=0||p.drop>=0||p.tunnel>=0;
  if(wasBusy&&!busy)cooldown=delay;
  wasBusy=busy;
  const {right,down,up}=bot(p), input={right,up:false,down:false}; // no CPU pace modifier
  if(busy)pending=null;
  else if(cooldown>0){cooldown-=step;input.right=false;}
  else{
   if(!pending&&(down||up)){
    const key=down?'down':'up', retry=key==='up'&&climbs++===missed?.32:0;
    pending={key,at:p.elapsed+delay+retry};
   }
   if(pending&&p.elapsed+1e-8>=pending.at){input[pending.key]=true;pending=null;}
  }
  advance(p,step,input);
 }
 return p;
}
test('Extreme remains achievable with 150 ms reaction pauses and a missed climb tap',()=>{
 const {meetsTarget}=require('./race.js');
 for(let level=0;level<TRACKS.length;level++){
  for(let missed=0;missed<TRACKS[level].ledges.length;missed++){
   const p=delayedRacer(level,'short',missed);
   assert.equal(p.caught,false);
   assert.ok(meetsTarget(p.finished,level,'extreme'),`course ${level+1}, late climb ${missed+1}: ${p.finished}`);
  }
 }
});
test('the ideal-time reference completes each course and leaves room below Extreme',()=>{
 const {idealTime,targetTime}=require('./race.js');
 const rounded=TRACKS.map((_,level)=>{
  const ideal=idealTime(level);
  assert.ok(Number.isFinite(ideal)&&ideal>5&&ideal<targetTime(level,'extreme'));
  return Math.round(ideal*10)/10;
 });
 assert.deepEqual(rounded,[7.5,9.7,14.4]);
});
test('the four sizes add playable sections, preserve Short and leave time for a late input',()=>{
 const {LENGTHS,courseTrack,idealTime,targetTime,meetsTarget}=require('./race.js');
 for(let level=0;level<TRACKS.length;level++){
  let previous=0;
  for(const size of Object.keys(LENGTHS)){
   const track=courseTrack(level,size);
   assert.ok(track.finish>previous);previous=track.finish;
   assert.deepEqual(track.ledges.slice(0,TRACKS[level].ledges.length),TRACKS[level].ledges);
   const ideal=idealTime(level,size);
   assert.ok(ideal>0&&ideal<targetTime(level,'extreme',size));
   for(const missed of [0,track.ledges.length-1]){
    const p=delayedRacer(level,size,missed);
    assert.equal(p.caught,false);
    assert.ok(meetsTarget(p.finished,level,'extreme',size),`${level} ${size}: ${p.finished}`);
   }
  }
 }
});
test('a saved extension resumes with its own geometry, and records do not mix sizes',()=>{
 const {courseTrack,emptyProgress,applyFinish}=require('./race.js');
 const p={...racer('Bobby'),x:1900,y:18,climb:2};
 const save={v:1,mode:'solo',level:0,difficulty:'normal',courseLength:'long',elapsed:18,players:[p]};
 assert.ok(p.x<courseTrack(0,'long').finish);
 assert.equal(validResume(save),save);assert.equal(validResume({...save,courseLength:'short'}),null);
 const short=applyFinish(emptyProgress(),10,0,'normal','short');
 const longer=applyFinish(short,19,0,'normal','long');
 assert.equal(longer.best.normal[0],10);
 assert.equal(longer.best['long:normal'][0],19);
});
