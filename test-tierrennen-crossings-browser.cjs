'use strict';
const {chromium}=require('playwright'),a=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 const url='file://'+path.join(__dirname,'download','tierrennen.html');
 try{
  for(const [id,w,h,name,count] of [['ferry',320,480,/Floß am Ufer/,1],['rafts',Number(process.env.TIER_RAFT_WIDTH)||480,Number(process.env.TIER_RAFT_HEIGHT)||320,/Warte, bis das Floß vor dir ist/,4],['eagle',390,844,/Rampe hochlaufen/,1]]){
   const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,offline:true});
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await c.addInitScript(id=>{
    localStorage.setItem('rennen4m3:tierrennen:unlocked','8');
    localStorage.setItem('rennen4m3:tierrennen:course',JSON.stringify(id));
    let rules,seen=new WeakSet();
    Object.defineProperty(window,'TierRace',{get:()=>rules,set(r){
     rules=r;const step=r.step;
     r.step=(g,dt,inp)=>{
      if(!seen.has(g)){
       seen.add(g);const h=r.featureAt(g.course);g.s=id==='eagle'?h.at-4.3:h.gate;g.speed=id==='eagle'?10:0;
       g.time=0;if(id==='rafts')g.lane=-4.25;
      }
      const result=step(g,dt,inp);
      window.tierCrossing={s:g.s,lane:g.lane,time:g.time,phase:g.feature?.phase??null,deck:r.platformAt(r.featureAt(g.course),g.s,g.lane,g.time,.59)!==null,raft:g.feature?.raft??null,rescue:r.raftRescuePose(r.featureAt(g.course,g.s),g),over:g.s>r.featureAt(g.course).end};
      return result;
     };
    }});
   },id);
   await p.goto(url);await p.clock.install();if(process.env.TIER_QA_ANIMAL)await p.locator('#animal').selectOption(process.env.TIER_QA_ANIMAL);
   a.equal(await p.locator('#course').inputValue(),id);
   await p.locator('#start').click();await p.clock.runFor(3230);
   a.match(await p.locator('#obstacleHint').innerText(),name);
   if(process.env.TIER_COURSE_SHOT)await p.screenshot({path:process.env.TIER_COURSE_SHOT+'/'+id+'-bank.png'});
   if(id==='eagle'){
    await p.clock.runFor(1420);
    if(process.env.TIER_COURSE_SHOT)await p.screenshot({path:process.env.TIER_COURSE_SHOT+'/eagle-ramp.png'});
   }
   if(id==='rafts'){
    const justJump=async(ms=1050)=>{await p.locator('#jump').tap();await p.clock.runFor(ms);};
    await justJump(730);
    a.equal((await p.evaluate(()=>tierCrossing)).phase,'rescue');
    a.match(await p.locator('#obstacleHint').innerText(),/Platsch/);
    if(process.env.TIER_COURSE_SHOT)await p.screenshot({path:process.env.TIER_COURSE_SHOT+'/rafts-splash.png'});
    const fall=await p.evaluate(()=>tierCrossing.s);
    await p.clock.runFor(800);
    let recovery=await p.evaluate(()=>tierCrossing);
    a.ok(recovery.s<fall&&recovery.rescue.swimming&&recovery.rescue.turn>3);
    a.match(await p.locator('#obstacleHint').innerText(),/paddelt zurück/);
    if(process.env.TIER_COURSE_SHOT)await p.screenshot({path:process.env.TIER_COURSE_SHOT+'/rafts-swim.png'});
    await p.clock.runFor(1080);
    recovery=await p.evaluate(()=>tierCrossing);
    a.ok(recovery.rescue.climbing);
    a.match(await p.locator('#obstacleHint').innerText(),/klettert/);
    if(process.env.TIER_COURSE_SHOT)await p.screenshot({path:process.env.TIER_COURSE_SHOT+'/rafts-climb.png'});
    await p.clock.runFor(850);
    a.equal((await p.evaluate(()=>tierCrossing)).phase,null);
    // Actual touch arrows move the runner, time advances against the real moving decks.
    const cdp=await c.newCDPSession(p);
    for(let n=0;n<4;n++){
     let aligned=n===3;
     for(let i=0;i<250&&!aligned;i++){
      const delta=await p.evaluate(n=>{
       const g=window.tierCrossing,R=window.TierRace,b=R.raftPose(R.featureAt('rafts'),g.time+(n===0?.61:.65),n);
       return b.lane-g.lane;
      },n);
      if(Math.abs(delta)<.47){aligned=true;break;}
      const side=delta>0?'right':'left',r=await p.locator('[data-input='+side+']').boundingBox();
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]});
      await p.clock.runFor(70);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     }
     a.ok(aligned,'timing window for jump '+n);
     await justJump();
     const g=await p.evaluate(()=>tierCrossing);
     if(n<3){a.equal(g.phase,'ride');a.equal(g.raft,n);a.equal(g.deck,true);}
     else a.equal(g.over,true);
     if(process.env.TIER_COURSE_SHOT&&n===0)await p.screenshot({path:process.env.TIER_COURSE_SHOT+'/rafts-feet.png'});
    }
    await cdp.detach();
   }else{
    await p.locator('#jump').tap();
    await p.clock.runFor(id==='eagle'?850:390);
    if(process.env.TIER_COURSE_SHOT)await p.screenshot({path:process.env.TIER_COURSE_SHOT+'/'+id+'-ride.png'});
    if(id==='ferry'){
     await p.clock.runFor(270);
     const landed=await p.evaluate(()=>tierCrossing);
     a.equal(landed.phase,'ride');a.equal(landed.deck,true);
    }
    await p.clock.runFor(id==='eagle'?1800:3850);
   }
   a.ok(await p.evaluate(()=>tierCrossing.over),id);
   a.deepEqual(errors,[]);
   console.log(id+' '+w+'×'+h+': actual touch jumps and safe crossing');
   await c.close();
  }
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exit(1);});
