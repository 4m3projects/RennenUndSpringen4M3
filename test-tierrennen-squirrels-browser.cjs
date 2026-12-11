'use strict';
const {chromium}=require('playwright'),a=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 const url='file://'+path.join(__dirname,'download','tierrennen.html');
 try{
  for(const [w,h,language] of [[320,480,'de'],[480,320,'en']]){
   const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,offline:true});
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await c.addInitScript(()=>{
    localStorage.setItem('rennen4m3:tierrennen:unlocked','9');
    localStorage.setItem('rennen4m3:tierrennen:course','"squirrels"');
    let rules,seen=new WeakSet();
    Object.defineProperty(window,'TierRace',{get:()=>rules,set(r){
     rules=r;const step=r.step;
     r.step=(g,dt,inp)=>{
      if(!seen.has(g)){seen.add(g);g.s=27;g.lane=0;g.speed=5.1;}
      const result=step(g,dt,inp);
      window.squirrelRun={s:g.s,ride:g.squirrelRide,depart:g.squirrelOff,shot:g.nutTime};
      return result;
     };
    }});
   });
   await p.goto(url);await p.clock.install();await p.locator('#lang').selectOption(language);
   a.equal(await p.locator('#course').inputValue(),'squirrels');
   await p.locator('#start').click();await p.clock.runFor(3230);
   a.match(await p.locator('#obstacleHint').innerText(),/dicht am Eichhörnchen|close to the squirrel/);
   if(process.env.TIER_SQUIRREL_SHOT)await p.screenshot({path:process.env.TIER_SQUIRREL_SHOT+'/'+language+'-pickup.png'});
   for(let i=0;i<15&&!await p.evaluate(()=>squirrelRun.ride>0);i++)await p.clock.runFor(125);
   await p.clock.runFor(330);
   a.ok(await p.evaluate(()=>squirrelRun.ride>0));a.equal(await p.evaluate(()=>squirrelRun.shot),0);
   a.match(await p.locator('#obstacleHint').innerText(),/reitet mit|riding along/);
   if(process.env.TIER_SQUIRREL_SHOT)await p.screenshot({path:process.env.TIER_SQUIRREL_SHOT+'/'+language+'-ride.png'});
   for(let i=0;i<38&&!await p.evaluate(()=>squirrelRun.depart>0);i++)await p.clock.runFor(140);
   a.ok(await p.evaluate(()=>squirrelRun.depart>0));a.equal(await p.evaluate(()=>squirrelRun.ride),0);
   await p.clock.runFor(90);
   a.match(await p.locator('#obstacleHint').innerText(),/hüpft ab|hops off/);
   if(process.env.TIER_SQUIRREL_SHOT)await p.screenshot({path:process.env.TIER_SQUIRREL_SHOT+'/'+language+'-hop.png'});
   a.deepEqual(errors,[]);
   console.log(w+'×'+h+' '+language+': pickup, ride and dismount in offline HTML');
   await c.close();
  }
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exit(1);});
