const test=require('node:test'),a=require('node:assert/strict'),R=require('./tier-rules.js');
test('closed course with four continuous left turns',()=>{
  let last=R.track(0).a,turns=0,full=0;
  for(let s=.2;s<R.total;s+=.2){let p=R.track(s);if(p.curve&&!last)turns++;last=p.curve;full=R.track(s).a;}
  a.equal(turns,4);a.ok(full>6.26);a.ok(Math.hypot(R.track(R.total-.0001).x,R.track(R.total-.0001).z)<.001);
});
test('accelerate, maintain intermediate speed, steer without changing speed, brake to zero',()=>{
  let g=R.create();for(let i=0;i<10;i++)R.step(g,.1,{gas:1});const speed=g.speed;
  for(let i=0;i<10;i++)R.step(g,.1,{steer:1});
  a.equal(g.speed,speed);a.ok(g.lane>0);for(let i=0;i<10;i++)R.step(g,.1,{brake:true});a.equal(g.speed,0);
});
test('finish on the selected final lap only, for all five options',()=>{
  for(let lap=1;lap<=5;lap++){let g=R.create(lap);for(let i=0;i<4000&&!g.done;i++){R.step(g,.05,{gas:1});if(g.s<lap*R.total)a.equal(g.done,false);}
  a.equal(g.done,true);a.equal(g.s,lap*R.total);a.ok(g.time>lap*R.total/20);const time=g.time;R.step(g,.1,{gas:1});a.equal(g.time,time);}
});
test('stars award once per lap, lanes remain bounded',()=>{
 let g=R.create(2);g.s=15;g.speed=10;g.lane=-2.3;R.step(g,.1);R.step(g,.1);a.equal(g.stars,1);g.s=R.total+15;R.step(g,.1);a.equal(g.stars,2);
 for(let i=0;i<20;i++)R.step(g,.1,{steer:1});a.ok(g.lane<R.width);
});
test('choosing inside lane shortens elapsed time',()=>{
 const run=(lane)=>{const g=R.create();g.lane=lane;for(let i=0;i<4000&&!g.done;i++)R.step(g,.03,{gas:1});return g.time;};
 a.ok(run(-3)<run(3));
});
test('jump rises and lands without resetting cruise speed; no midair restart',()=>{
 const g=R.create();g.speed=13;R.step(g,.10,{jump:true});a.ok(g.height>.4);
 let remaining=g.jumpTime;R.step(g,.10,{jump:true});a.ok(g.jumpTime<remaining);
 for(let i=0;i<8;i++)R.step(g,.1);a.equal(g.height,0);a.equal(g.jumpTime,0);
 a.equal(g.speed,13);a.ok(g.s>12);
 R.step(g,.1,{jump:true});a.ok(g.height>.4);
});
