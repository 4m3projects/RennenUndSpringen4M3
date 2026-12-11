'use strict';
const {chromium}=require('playwright'),a=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 const url='file://'+path.join(__dirname,'download','tierrennen.html');
 try{
  for(const [id,w,h,name,count] of [['ferry',320,480,/Floß am Ufer/,1],['rafts',480,320,/Das nächste Floß ist nah/,4],['eagle',390,844,/Rampe hochlaufen/,1]]){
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
       g.time=0;if(id==='rafts')g.lane=r.raftPose(h,.6,0).lane;
      }
      const result=step(g,dt,inp);
      window.tierCrossing={s:g.s,lane:g.lane,time:g.time,phase:g.feature?.phase??null,deck:r.platformAt(r.featureAt(g.course),g.s,g.lane,g.time,.7)!==null,raft:g.feature?.raft??null,over:g.s>r.featureAt(g.course).end};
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
   for(let n=0;n<count;n++){
    if(n===count-1&&id==='rafts')a.match(await p.locator('#obstacleHint').innerText(),/andere Ufer/);
    const button=p.locator('#jump');await button.tap();
    await p.clock.runFor(id==='eagle'?850:390);
    if(process.env.TIER_COURSE_SHOT&&n===0)await p.screenshot({path:process.env.TIER_COURSE_SHOT+'/'+id+'-ride.png'});
    if(id!=='eagle'&&n===0){
     await p.clock.runFor(270);
     const landed=await p.evaluate(()=>tierCrossing);
     a.equal(landed.phase,'ride');a.equal(landed.deck,true);
     if(process.env.TIER_COURSE_SHOT)await p.screenshot({path:process.env.TIER_COURSE_SHOT+'/'+id+'-feet.png'});
    }
    await p.clock.runFor(id==='eagle'?1800:id==='ferry'?3850:430);
    if(id==='rafts'&&n<2){
     const direction=n===0?'right':'left';
     a.match(await p.locator('#obstacleHint').innerText(),n===0?/nach rechts/:/nach links/);
     // A second jump from dead center must not move this rider across.
     await p.locator('#jump').tap();await p.clock.runFor(170);
     a.equal((await p.evaluate(()=>tierCrossing)).raft,n);
     const button=await p.locator('[data-input='+direction+']').boundingBox(),cdp=await c.newCDPSession(p);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:button.x+button.width/2,y:button.y+button.height/2}]});
     await p.clock.runFor(307);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     await cdp.detach();
     if(process.env.TIER_COURSE_SHOT&&n===0)await p.screenshot({path:process.env.TIER_COURSE_SHOT+'/rafts-mark.png'});
    }
    for(let i=0;n<count-1&&i<140&&!/Floß ist nah|andere Ufer/.test(await p.locator('#obstacleHint').innerText());i++)await p.clock.runFor(90);
    if(n<count-1)a.match(await p.locator('#obstacleHint').innerText(),/Floß ist nah|andere Ufer/);
   }
   a.ok(await p.evaluate(()=>tierCrossing.over),id);
   a.deepEqual(errors,[]);
   console.log(id+' '+w+'×'+h+': actual touch jumps and safe crossing');
   await c.close();
  }
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exit(1);});
