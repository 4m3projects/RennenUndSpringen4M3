'use strict';
const {chromium}=require('playwright'),a=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const [w,h,animals] of [[320,480,['fox','hare','dog','cat','wildcat','deer','boar']],[480,320,['boar']]]){
   const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,offline:true});
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await c.addInitScript(()=>{
    Element.prototype.requestFullscreen=undefined;
    localStorage.setItem('rennen4m3:tierrennen:unlocked','9');
    localStorage.setItem('rennen4m3:tierrennen:course','"rafts"');
    let rules,seen=new WeakSet();
    Object.defineProperty(window,'TierRace',{get:()=>rules,set(r){
     rules=r;const step=r.step;
     r.step=(g,dt,inp)=>{
      const h=r.featureAt('rafts');
      if(!seen.has(g)){
       seen.add(g);let start;
       for(let t=0;t<25&&!start;t+=.02){
        const src=r.raftPose(h,t,0),d=r.raftPose(h,t+.66,1);
        const aligned=Math.abs(src.lane-d.lane)<.3;
        const late=(Math.abs(src.lane-d.lane)>d.halfWidth+.06&&Math.abs(src.lane-r.raftPose(h,t+1.00,1).lane)<1.02);
        if(window.forceRaftMiss?late:aligned)start=src;
       }
       if(!start)throw Error('no raft fixture');
       let t=0;for(;t<25;t+=.02)if(Math.abs(r.raftPose(h,t,0).lane-start.lane)<1e-8)break;
       Object.assign(g,{s:start.s,lane:start.lane,time:t,feature:{phase:'ride',raft:0}});
      }
      const result=step(g,dt,inp),rescue=r.raftRescuePose(h,g),deck=r.platformAt(h,g.s,g.lane,g.time);
      window.raftEdge={time:g.time,s:g.s,phase:g.feature?.phase,raft:g.feature?.raft,board:g.boardTime,rescue,deck:deck?.index};
      return result;
     };
    }});
   });
   for(const animal of animals){
    await p.goto('file://'+path.join(__dirname,'download','tierrennen.html'));await p.clock.install();
    await p.locator('#animal').selectOption(animal);await p.locator('#start').click();await p.clock.runFor(3230);
    // The test clock advances to a phase where the next fast raft lines up.
    for(let i=0;i<100&&!(await p.locator('#obstacleHint').innerText()).includes('ist nah');i++)await p.clock.runFor(35);
    await p.locator('#jump').tap();await p.clock.runFor(752);
    let status=await p.evaluate(()=>raftEdge);a.equal(status.phase,'board',animal);a.ok(status.board>0);
    if(process.env.TIER_EDGE_SHOTS)await p.screenshot({path:process.env.TIER_EDGE_SHOTS+'/'+w+'-'+animal+'-grip.png'});
    await p.clock.runFor(265);status=await p.evaluate(()=>raftEdge);a.equal(status.phase,'ride');a.equal(status.deck,1);
   }
   await p.goto('file://'+path.join(__dirname,'download','tierrennen.html'));await p.clock.install();
   await p.evaluate(()=>window.forceRaftMiss=true);
   await p.locator('#animal').selectOption('boar');await p.locator('#start').click();await p.clock.runFor(3080);
   // Make the timing of the negative case deterministic from current geometry.
   for(let i=0;i<155;i++){
    const isLate=await p.evaluate(()=>{
     const r=TierRace,h=r.featureAt('rafts'),t=window.raftEdge?.time;
     if(!Number.isFinite(t))return true;
     const l=r.raftPose(h,t,0).lane,d=r.raftPose(h,t+.66,1),later=r.raftPose(h,t+1,1);
     return Math.abs(l-d.lane)>d.halfWidth+.06&&Math.abs(l-later.lane)<1.05;
    });
    if(isLate)break;await p.clock.runFor(32);
   }
   await p.locator('#jump').tap();await p.clock.runFor(930);
   const p0=await p.evaluate(()=>raftEdge);a.equal(p0.phase,'rescue');a.equal(p0.deck,undefined);
   if(process.env.TIER_EDGE_SHOTS)await p.screenshot({path:process.env.TIER_EDGE_SHOTS+'/'+w+'-miss.png'});
   await p.clock.runFor(1640);
   const p1=await p.evaluate(()=>raftEdge);a.ok(p1.rescue.climbing);
   if(process.env.TIER_EDGE_SHOTS)await p.screenshot({path:process.env.TIER_EDGE_SHOTS+'/'+w+'-climb.png'});
   await p.clock.runFor(920);
   const p2=await p.evaluate(()=>raftEdge);a.equal(p2.phase,'ride');a.equal(p2.deck,0);
   a.deepEqual(errors,[]);await c.close();console.log(w+'×'+h+': deliberate miss, late moving raft, return, and animated boarding for '+animals.length+' species');
  }
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exit(1);});
