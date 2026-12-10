const test=require('node:test'),a=require('node:assert/strict'),R=require('./tier-rules.js');
function place(s,lane,speed){return Object.assign(R.create(5),{s,lane,speed});}
function clear(g){
 for(let i=0;i<g.length;i++)for(let j=i+1;j<g.length;j++){
  const p=g[i],q=g[j];if(p.done||q.done)continue;
  a.ok(Math.abs(R.relative(p.s,q.s))>=R.bodyGap-1e-6||Math.abs(p.lane-q.lane)>=R.bodyWidth-1e-6,JSON.stringify([p.s,q.s,p.lane,q.lane]));
 }
}
test('follower is blocked in lane, then overtakes with room on a neighboring line',()=>{
 const g=[place(20,0,20),place(22.5,0,4)];
 for(let i=0;i<40;i++){R.stepPack(g,1/60,[{gas:1},{}]);clear(g);}
 a.ok(g[0].s<g[1].s);a.ok(g[0].speed<=4.2);
 for(let i=0;i<150;i++){R.stepPack(g,1/60,[{gas:1,steer:i<54?1:0},{}]);clear(g);}
 a.ok(g[0].s>g[1].s);
});
test('side contact nudges a neighbor but respects the verge',()=>{
 const g=[place(18,1.85,15),place(18,3.38,15)];
 for(let i=0;i<65;i++){R.stepPack(g,1/60,[{steer:1},{}]);clear(g);}
 a.ok(g[1].lane>3.38);a.ok(g[1].lane<=R.width-.42);
 a.ok(g[0].lane<g[1].lane);
});
test('collision still applies across the lap line and while jumping',()=>{
 const g=[place(R.total-1,0,20),place(R.total+1.5,0,4)];
 for(let i=0;i<28;i++){R.stepPack(g,1/60,[{gas:1,jump:i===0},{}]);clear(g);}
 a.ok(g[0].s<g[1].s);a.ok(g[0].jumpTime>0);
});
test('all seven animals use exactly the same motion and timed finish',()=>{
 for(const id of ['fox','hare','dog','cat','wildcat','deer','boar']){
  const g=R.createGrid(1,[id]),s=R.create();
  for(let i=0;i<1400;i++){const input={gas:1,steer:i>200&&i<218?.4:0,jump:i===155};R.stepPack(g,1/60,[input]);R.step(s,1/60,input);}
  a.ok(g[0].done);a.deepEqual([g[0].s,g[0].time,g[0].stars],[s.s,s.time,s.stars]);
 }
});
test('CPU pack stays separated start to finish and avoids standstill',()=>{
 const g=R.createGrid(2,['fox','hare','dog','cat']);
 for(let i=0;i<3200&&!g.every(x=>x.done);i++){
  const inputs=g.map((x,k)=>k===0?{gas:1,steer:i%200===0?.85:0}:R.botInput(x,g,k));
  R.stepPack(g,1/30,inputs);clear(g);
 }
 a.ok(g.every(x=>x.done));
 const order=R.ordered(g);a.equal(new Set(order).size,4);a.ok(g[order[0]].time<=g[order[3]].time);
});
test('post-finish progress stays monotonic and does not report 100% before the line',()=>{
 const g=R.createGrid(1,['fox','hare']);
 g[0].s=R.total;g[0].done=true;g[0].time=20;g[1].s=R.total-12;g[1].speed=15;
 a.deepEqual(R.raceProgress(g[0]),{percent:100,left:0});
 const before=R.raceProgress(g[1]);a.ok(before.percent<100&&before.left>=12);
 R.stepPack(g,.1,[{}, {gas:1}]);
 a.ok(R.raceProgress(g[1]).left<before.left);
 a.equal(g[0].time,20);
 g[1].s=R.total-.01;a.deepEqual(R.raceProgress(g[1]),{percent:99,left:1});
});
test('a stopped runner still blocks the track but a follower can deliberately step to one side',()=>{
 for(const rate of [30,60,120]){
  const g=[place(50,0,0),place(50+R.bodyGap,0,0)];
  for(let i=0;i<rate;i++){R.stepPack(g,1/rate,[{gas:1},{}]);clear(g);}
  a.ok(Math.abs(g[0].s-50)<.00001);
  for(let i=0;i<rate;i++){R.stepPack(g,1/rate,[{gas:1,steer:1},{}]);clear(g);}
  a.ok(g[0].s>50.09,rate+' Hz');a.ok(g[0].lane>=R.bodyWidth,rate+' Hz');
 }
});
