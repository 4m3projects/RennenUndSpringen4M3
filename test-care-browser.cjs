/* Serve this checkout locally (including the rebuilt download) before running. */
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const origin=process.env.HAMSTER_TEST_URL||'http://127.0.0.1:8942';
(async()=>{
 const options=process.env.HAMSTER_CHROME?{executablePath:process.env.HAMSTER_CHROME,args:['--no-sandbox']}:{};
 const browser=await chromium.launch(options);
 try{
 for(const [weight,energy,waiting,language,offline,races] of [
  [-6,0,true,'de',false,0],[-8,0,true,'de',false,3],[-8,0,false,'en',true,1],[-4,0,true,'en',true,3]
 ]){
  const c=await browser.newContext({viewport:{width:320,height:480},hasTouch:true,isMobile:true});
  await c.addInitScript(({weight,energy,waiting,races})=>{
   const h={tokens:0,care:{Flocke:{weight,energy}},
    weighing:{Flocke:{races,lastWeight:null}},freeRationAt:waiting?{Flocke:Date.now()-4000}:{}};
   localStorage.setItem('rennen4m3:house',JSON.stringify([['@local',h]]));
  },{weight,energy,waiting,races});
  const p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(origin+(offline?'/download':'')+'/hamsterrennen.html?lang='+language);
  await p.locator('.dock-start').tap();
  const go=p.locator('#care-continue');
  await go.waitFor();assert.ok(await go.isDisabled());
  if(weight<=-7||races>=3){
   assert.equal(await p.locator('[data-feed=recovery]').count(),0,'no reserve before weighing');
   await p.locator('#house-scale-open').tap();await p.locator('#weigh').tap();
   await p.locator('#house-back').tap();
  }
  await p.locator('#house-extra-food summary').tap();
  assert.match(await p.locator('#house-extra-food strong').textContent(),/0$/);
  await p.locator('#house-extra-food summary').tap();
  const type=weight<=-7?(waiting?'recovery':'basic'):'rest';
  const main=p.locator('.house-status [data-feed="'+type+'"]');
  assert.ok(await main.isEnabled(),'free remedy is available');
  if(waiting)assert.match(await p.locator('#ration-status').textContent(),/\d:\d\d/);
  const old=await p.evaluate(()=>JSON.parse(localStorage.getItem('rennen4m3:house'))[0][1].freeRationAt.Flocke??null);
  await main.tap();
  assert.ok(await go.isEnabled(),'new race can start without earning points');
  const current=await p.evaluate(()=>JSON.parse(localStorage.getItem('rennen4m3:house'))[0][1]);
  assert.equal(current.tokens,0);
  if(waiting)assert.equal(current.freeRationAt.Flocke,old);
  assert.equal(await p.locator('[data-feed=recovery]').count(),0,'reserve does not repeat');
  await go.tap();
  await p.locator('#game').waitFor();
  assert.deepEqual(errors,[]);
  console.log(type,language,offline,'continues without food points');
  await c.close();
 }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
