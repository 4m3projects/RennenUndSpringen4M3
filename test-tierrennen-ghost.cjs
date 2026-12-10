'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const root=__dirname;
const path=require('node:path');
const src=require('node:fs').existsSync(path.join(root,'tier-rules.js'))?root:path.join(root,'dist');
const Race=require(path.join(src,'tier-rules.js'));
const Ghost=require(path.join(src,'tier-ghost.js'));

function storage(){
 const m=new Map();
 return {m,setItem(key,value){m.set(key,value);},getItem(key){return m.get(key)??null;}};
}
function run(laps,animal){
 const rec=Ghost.create(laps,animal),g=Race.create(laps);
 Ghost.record(rec,g);
 for(let i=0;i<12000&&!g.done;i++){
  const phase=g.time%8;
  Race.step(g,.0167,{gas:1,steer:phase<.60?.7:phase>2&&phase<2.23?-.7:0,jump:i%119===30});
  Ghost.record(rec,g);
 }
 assert.equal(g.done,true);
 return {rec,g};
}

test('replays an actual two-lap race, including saved animal, lane and jumps',()=>{
 const {rec,g}=run(2,'hare'),store=storage();
 assert.ok(Ghost.save(store,rec,g.time));
 const replay=Ghost.load(store,2,g.time);
 assert.ok(replay);
 assert.equal(replay.animal,'hare');
 assert.equal(replay.period,.1);
 assert.equal(Ghost.at(replay,0).s,0);
 const start=Ghost.at(replay,1.21),end=Ghost.at(replay,1.29);
 assert.ok(end.s>start.s&&start.speed>0);
 assert.ok(Math.abs(start.lane)>.15&&start.stride>0);
 assert.ok(Ghost.at(replay,.78).height>.25);
 assert.equal(Ghost.at(replay,g.time+1),null);
 assert.ok(Math.abs(Ghost.at(replay,replay.time).s-2*Race.total)<.055);
 assert.equal(Ghost.at(replay,replay.time).speed,0);
 assert.equal(Ghost.load(store,1),null);
 assert.equal(Ghost.load(store,2,g.time+1),null);
});

test('long five-lap recordings are downsampled and remain under 23 KB',()=>{
 const s=storage(),rec=Ghost.create(5,'boar'),time=513.173,finish=Race.total*5;
 for(let i=0;i<=Math.floor(time*60);i++){
  let t=i/60;
  Ghost.record(rec,{time:t,s:t/time*finish,lane:Math.sin(t*.1)*3,speed:finish/time,stride:t/time*finish*.61,jumpTime:0});
 }
 Ghost.record(rec,{time,s:finish,lane:2,speed:0,stride:finish*.61,jumpTime:0});
 assert.ok(Ghost.save(s,rec,time));
 const text=[...s.m.values()][0];
 assert.ok(text.length<23000);
 const replay=Ghost.load(s,5,time);
 assert.equal(replay.period,.4);
 assert.ok(Math.abs(Ghost.at(replay,303.28).s-303.28/time*finish)<.06);
 assert.ok(Math.abs(Ghost.at(replay,replay.time).s-finish)<.06);
});

test('matching time, version and sample bounds guard old or corrupt data; denied storage is nonfatal',()=>{
 const {rec,g}=run(1,'fox'),s=storage();
 assert.equal(Ghost.load(s,1,g.time),null);
 assert.equal(Ghost.save(null,rec,g.time),false);
 assert.equal(Ghost.load({getItem(){throw Error('disabled');}},1),null);
 assert.equal(Ghost.save({setItem(){throw Error('quota');}},rec,g.time),false);
 assert.equal(Ghost.create(0,'fox'),null);
 assert.equal(Ghost.create(1,'not a race animal'),null);
 assert.ok(Ghost.save(s,rec,g.time));
 const [key,value]=[...s.m.entries()][0];
 s.m.set(key,'{missing');
 assert.equal(Ghost.load(s,1),null);
 const obj=JSON.parse(value);
 s.m.set(key,JSON.stringify({...obj,period:9}));
 assert.equal(Ghost.load(s,1),null);
 s.m.set(key,JSON.stringify({...obj,frames:obj.frames.slice(0,-12)}));
 assert.equal(Ghost.load(s,1),null);
 s.m.set(key,JSON.stringify({...obj,frames:'A'.repeat(obj.frames.length)}));
 assert.equal(Ghost.load(s,1),null);
});

test('partial races are never recorded as references',()=>{
 const g=Race.create(),rec=Ghost.create(1,'dog'),s=storage();
 for(let i=0;i<90;i++)Ghost.record(rec,Race.step(g,1/60,{gas:1}));
 assert.equal(Ghost.save(s,rec,g.time),false);
 assert.equal(Ghost.load(s,1),null);
});
