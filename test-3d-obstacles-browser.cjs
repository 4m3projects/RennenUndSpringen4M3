'use strict';
const {chromium,devices}=require('playwright');
const {racer,courseTrack}=require('./race.js');
const assert=require('node:assert/strict');
const origin=process.env.HAMSTER_TEST_URL||'http://127.0.0.1:8970';
(async()=>{
 const options=process.env.HAMSTER_CHROME?{executablePath:process.env.HAMSTER_CHROME,args:['--no-sandbox']}:{};
 const browser=await chromium.launch(options);
 try{
  for(const [kind,id,view,yaw] of [
   ['water',4,'3d',-.72],['water',4,'3d',.72],
   ['wheel',3,'3d',-.55],['wheel',3,'3d',.58],
   ['climb',0,'3d',-.48]
  ]){
   const context=await browser.newContext({...devices['Pixel 7'],viewport:{width:480,height:320},deviceScaleFactor:1});
   const track=courseTrack(id);
   const p={...racer('Flocke'),owner:'@local',elapsed:2};
   p.x=kind==='water'?track.bridges[0][0]-25:kind==='wheel'?track.wheels[0]-18:track.ledges[0][0]-18;
   await context.addInitScript(({saved,view,yaw})=>{
    localStorage.setItem('rennen4m3:view',JSON.stringify(view));
    localStorage.setItem('rennen4m3:camera-yaw',JSON.stringify(yaw));
    localStorage.setItem('rennen4m3:current',JSON.stringify(saved));
    window.qa={order:[],spin:[],climb:[]};
   },{saved:{v:1,mode:'solo',level:id,courseLength:'short',difficulty:'normal',elapsed:p.elapsed,players:[p]},view,yaw});
   await context.route('**/race-depth.js?*',async route=>{
    const real=await route.fetch();
    await route.fulfill({response:real,body:(await real.text())+`
     for(const name of ['terrain','water','crate','wheel','hamster']){
      const f=RaceDepth[name];
      RaceDepth[name]=function(ctx,...a){
       if(ctx.canvas.id==='scene'){
        if(name==='terrain')qa.order=[];
        qa.order.push(name);
        if(name==='wheel'&&a[5])qa.spin.push(a[3]);
        if(name==='hamster'&&a[3]?.phase==='climb')qa.climb.push({m:a[1].motion,ledge:a[3].ledge});
       }
       return f(ctx,...a);
      };
     }`});
   });
   const page=await context.newPage(),errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   await page.goto(origin+'/hamsterrennen.html?lang=de',{waitUntil:'domcontentloaded'});
   await page.locator('#resume').click();
   await page.waitForFunction(()=>window.qa.order.includes('hamster'));
   const screenshot=async suffix=>{
    if(process.env.HAMSTER_DEPTH_QA)await page.locator('#scene').screenshot({path:process.env.HAMSTER_DEPTH_QA+'/'+kind+'-'+yaw+suffix+'.png',scale:'css'});
   };
   if(kind==='water'){
    const order=await page.evaluate(()=>qa.order);
    assert.ok(order.includes('crate')&&order.includes('water'));
    assert.ok(order.lastIndexOf('water')<order.indexOf('crate'),'water is below all crates');
    await screenshot('');
   }else if(kind==='wheel'){
    await page.keyboard.press('ArrowUp');
    await page.waitForFunction(()=>qa.spin.length>=2);
    await page.waitForTimeout(380); // Let the wheel settle after stepping in.
    const n=await page.evaluate(()=>qa.spin.at(-1));
    await page.waitForTimeout(170);assert.equal(await page.evaluate(()=>qa.spin.at(-1)),n,'empty input does not spin the wheel');
    await screenshot('-still');
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(first=>qa.spin.at(-1)<first-.7,n);
    await screenshot('-running');
    await page.keyboard.up('ArrowRight');
    assert.ok(new Set(await page.evaluate(()=>qa.spin)).size>3);
   }else{
    await page.keyboard.press('ArrowUp');
    await page.waitForFunction(()=>qa.climb.some(o=>o.m>.39&&o.m<.7));
    await screenshot('-pull');
    await page.waitForFunction(()=>qa.climb.some(o=>o.m>.92)&&qa.climb.length>5);
    assert.ok((await page.evaluate(()=>qa.climb)).every(o=>o.ledge?.[2]>0));
    await page.keyboard.down('ArrowRight');await page.waitForTimeout(300);await page.keyboard.up('ArrowRight');
    assert.ok(await page.locator('#progress').evaluate(n=>n.value>272/1120));
   }
   assert.deepEqual(errors,[]);
   console.log(kind,view,yaw,'passed');
   await context.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1)});
