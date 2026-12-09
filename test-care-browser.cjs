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
  assert.equal(await go.evaluate(n=>n.parentElement.id),'house-dock');
  assert.equal(await p.locator('#house-scale-open').evaluate(n=>n.closest('header').id),'dialog-head');
  const scale=p.locator('#house-scale-open'),feed=p.locator('#house-feed-open'),overview=p.locator('#house-overview');
  assert.ok(await scale.isVisible()&&await feed.isVisible(),'care actions are visible before scrolling');
  assert.equal(await scale.textContent(),language==='de'?'Wiegen':'Weigh');
  assert.equal(await overview.getAttribute('aria-current'),'page');
  const due=weight<=-7||races>=3;
  if(due){
   await feed.tap();
   assert.match(await p.locator('#modal').textContent(),language==='de'?/Wiege deinen Hamster zuerst/:/Weigh your hamster first/);
   assert.equal(await p.locator('[data-feed=recovery]').count(),0,'no reserve before weighing');
   await overview.tap();
   assert.ok(await p.locator('#care-weigh-now').isVisible());
   await p.locator('#care-weigh-now').tap();
   assert.match(await p.locator('.scale-result').textContent(),/ g$/);
   const reading=await p.evaluate(()=>JSON.parse(localStorage.getItem('rennen4m3:house'))[0][1].weighing.Flocke);
   assert.equal(reading.races,0);assert.equal(reading.lastWeight,weight);
   assert.ok(await scale.isVisible()&&await feed.isVisible());
  }
  await feed.tap();
  assert.match(await p.locator('.house-points').textContent(),/0$/);
  const basic=await p.locator('[data-feed=basic]').textContent();
  const rest=await p.locator('[data-feed=rest]').textContent();
  assert.match(basic,language==='de'?/^Grundportion · kostenlos/:/^Basic ration · free/);
  assert.match(rest,language==='de'?/^Ausruhen · kostenlos/:/^Rest · free/);
  if(language==='de')assert.doesNotMatch(basic,/giveFeed|free/i);

  assert.ok(await p.locator('[data-feed=mix]').isDisabled());
  const type=weight<=-7?(waiting?'recovery':'basic'):'rest';
  const main=p.locator('[data-feed="'+type+'"]');
  assert.ok(await main.isEnabled(),'free remedy is available');
  assert.match(await main.textContent(),language==='de'?/Empfohlen/:/Recommended/);
  if(waiting)assert.match(await p.locator('#ration-status').textContent(),/\d:\d\d/);
  const old=await p.evaluate(()=>JSON.parse(localStorage.getItem('rennen4m3:house'))[0][1].freeRationAt.Flocke??null);
  await main.tap();
  assert.ok(await go.isEnabled(),'new race can start without earning points');
  const current=await p.evaluate(()=>JSON.parse(localStorage.getItem('rennen4m3:house'))[0][1]);
  assert.equal(current.tokens,0);
  if(waiting)assert.equal(current.freeRationAt.Flocke,old);
  assert.ok(await p.locator('[data-feed=recovery]').isHidden(),'reserve does not repeat');
  await scale.tap();
  await overview.tap();
  assert.ok(await go.isEnabled());
  await go.tap();
  await p.locator('#game').waitFor();
  assert.deepEqual(errors,[]);
  console.log(type,language,offline,'continues without food points');
  await c.close();
 }
 const context=await browser.newContext({viewport:{width:480,height:320},hasTouch:true,isMobile:true});
 const page=await context.newPage();
 await context.addInitScript(()=>{
  localStorage.setItem('rennen4m3:house',JSON.stringify([['@local',{tokens:3,care:{Flocke:{energy:0,weight:-7}},weighing:{Flocke:{races:0,lastWeight:-7}},freeRationAt:{Flocke:Date.now()-4000}}]]));
 });
 await page.goto(origin+'/hamsterrennen.html?lang=de');
 await page.locator('.dock-start').tap();
 await page.locator('#house-feed-open').tap();
 assert.match(await page.locator('[data-feed=mix]').textContent(),/2 Punkte.*Empfohlen/);
 assert.ok(await page.locator('[data-feed=recovery]').isHidden());
 assert.match(await page.locator('#ration-status').textContent(),/Gratisportion in/);
 const nav=page.locator('.house-nav'),foot=page.locator('#house-dock');
 const [before,footBefore]=await Promise.all([nav.boundingBox(),foot.boundingBox()]);
 await page.locator('#modal').evaluate(m=>{m.scrollTop=m.scrollHeight;});
 const [after,footAfter]=await Promise.all([nav.boundingBox(),foot.boundingBox()]);
 assert.ok(await page.locator('#modal').evaluate(m=>m.scrollTop>0),'middle content scrolls');
 assert.equal(after.y,before.y,'navigation stays in the header');
 assert.equal(footAfter.y,footBefore.y,'continue stays at the bottom');
 assert.ok(Math.abs(footAfter.y+footAfter.height-320)<=2,'footer ends at mobile viewport edge');
 assert.equal(await page.locator('#house-dock .house-dock-note').textContent(),'Erst füttern');
 await page.locator('[data-feed=mix]').tap();
 assert.ok(await page.locator('#care-continue').isEnabled());
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('rennen4m3:house'))[0][1].tokens),1);
 await page.locator('#close').tap();
 await page.locator('#settings').tap();
 assert.ok(await page.locator('#house-head-actions').isHidden()&&await foot.isHidden(),'other dialogs do not show care bars');
 await page.locator('#close').tap();
 await page.locator('#house').tap();
 assert.ok(await page.getByRole('button',{name:'Zurück zur Spielauswahl'}).isVisible());
 await page.locator('#care-return').tap();
 assert.ok(await page.locator('#dialog').isHidden());
 await context.close();
 console.log('paid food, fixed bars and returning to setup passed');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
