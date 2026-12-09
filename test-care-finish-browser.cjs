'use strict';
const assert=require('node:assert/strict');
const {chromium,devices}=require('playwright');
const {racer,courseTrack}=require('./race.js');
const origin=process.env.HAMSTER_TEST_URL||'http://127.0.0.1:8942';
(async()=>{
 const options=process.env.HAMSTER_CHROME?{executablePath:process.env.HAMSTER_CHROME,args:['--no-sandbox']}:{};
 const browser=await chromium.launch(options);
 try{
  for(const [width,height] of [[320,480],[480,320]]){
   const context=await browser.newContext({...devices['Pixel 7'],viewport:{width,height}});
   const track=courseTrack(0),saved={v:1,mode:'solo',level:0,difficulty:'normal',courseLength:'short',elapsed:13,
    players:[{...racer('Flocke'),owner:'@local',elapsed:13,x:track.finish-3}]};
   await context.addInitScript(saved=>{
    localStorage.setItem('rennen4m3:current',JSON.stringify(saved));
    localStorage.setItem('rennen4m3:andy-seen-0','true');
    localStorage.setItem('rennen4m3:house',JSON.stringify([['@local',{weighing:{Flocke:{races:2,lastWeight:0}}}]]));
   },saved);
   const p=await context.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(origin+'/hamsterrennen.html?lang=de',{waitUntil:'domcontentloaded'});
   await p.locator('#resume').tap();
   await p.keyboard.down('ArrowRight');await p.locator('#after-care').waitFor();await p.keyboard.up('ArrowRight');
   assert.ok(await p.locator('body>.bar').isHidden());
   await p.locator('#after-care').tap();
   const header=p.locator('#dialog-head'),foot=p.locator('#house-dock');
   assert.ok(await header.isVisible(),'care header is visible while the race result remains behind it');
   assert.ok(await p.locator('#close').isVisible()&&await p.locator('#house-scale-open').isVisible()&&await p.locator('#house-feed-open').isVisible());
   assert.ok(await p.locator('#care-return').isVisible());
   await p.locator('#care-return').tap();
   await p.locator('#again').tap();
   assert.ok(await header.isVisible()&&await foot.isVisible(),'care-blocked repeat has both bars');
   assert.ok(await p.locator('#care-continue').isDisabled());
   assert.equal(await p.locator('#house-overview').getAttribute('aria-current'),'page','automatic care starts on the overview');
   assert.ok(await p.locator('#house-scale-open').getAttribute('aria-current')===null);
   assert.match(await p.locator('#care-reason').textContent(),/drei Rennen/);
   assert.equal(await p.locator('#modal').evaluate(m=>m.scrollTop),0,'opening care resets any earlier menu scroll');
   assert.equal(await p.locator('.house-scale-screen').count(),0,'no measurement screen before the explicit action');
   await p.locator('#care-weigh-now').tap();
   assert.match(await p.locator('#house-reading-result').textContent(),/Gewicht gemessen/);
   assert.equal(await p.locator('#care-weigh-now').count(),0,'the result does not ask for a second weighing');
   assert.ok(await p.locator('.scale-result').isVisible()&&await p.locator('#care-continue').isEnabled());
   await p.locator('#care-continue').tap();
   assert.ok(await p.locator('#game').isVisible()&&await p.locator('#dialog').isHidden());
   assert.deepEqual(errors,[]);
   await context.close();
   console.log(width,height,'finish → care → result → blocked repeat → weigh → race passed');
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1)});
