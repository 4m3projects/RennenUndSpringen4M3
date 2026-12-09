'use strict';
const {chromium,devices}=require('playwright');
const {racer}=require('./race.js');
const assert=require('node:assert/strict');
const origin=process.env.HAMSTER_TEST_URL||'http://127.0.0.1:8970';
(async()=>{
 const options=process.env.HAMSTER_CHROME?{executablePath:process.env.HAMSTER_CHROME,args:['--no-sandbox']}:{};
 const browser=await chromium.launch(options);
 try{
  for(const mobile of [false,true]){
   const context=await browser.newContext(mobile?devices['Pixel 7']:{viewport:{width:1200,height:760}});
   await context.addInitScript(saved=>{
    localStorage.setItem('rennen4m3:view','"3d"');
    localStorage.setItem('rennen4m3:current',JSON.stringify(saved));
   },{v:1,mode:'solo',level:0,courseLength:'short',difficulty:'normal',elapsed:2,players:[{...racer('Flocke'),owner:'@local',x:30,elapsed:2}]});
   await context.route('**/race-render.js?*',async route=>{
    const real=await route.fetch();
    const js=await real.text();
    await route.fulfill({response:real,body:js+`
     {const create=RaceRenderer.create;
      RaceRenderer.create=function(canvas,...rest){
       const draw=create(canvas,...rest);
       return (...args)=>{if(canvas.id==='scene')window.__cameraArgs=[args[0],args[6]??null,args[3]?.[0]?.x];
        return draw(...args);};
      };
     }`});
   });
   const page=await context.newPage(),errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   await page.goto(origin+'/hamsterrennen.html?lang=de',{waitUntil:'domcontentloaded'});
   await page.locator('#resume').click();
   const pad=page.locator('#camera-pad'),runner=page.locator('#thumbstick'),reset=page.locator('#camera-reset');
   await pad.waitFor();
   const readCamera=()=>page.evaluate(()=>window.__cameraArgs);
   const zero=await readCamera();
   assert.deepEqual(zero,['3d',null,30]);
   if(mobile){
    await runner.waitFor();
    const box=await pad.boundingBox(),right=await runner.boundingBox();
    assert.ok(box.x+box.width+10<right.x,'two sticks on opposite sides');
    const dial={x:box.x+box.width*.83,y:box.y+box.height*.22,id:1};
    const run={x:right.x+right.width*.84,y:right.y+right.height*.5,id:2};
    const cdp=await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[dial]});
    await page.waitForFunction(()=>window.__cameraArgs[1]?.yaw>.7);
    assert.equal((await readCamera())[2],30,'camera thumb does not cause a step');
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[dial,run]});
    await page.waitForFunction(()=>window.__cameraArgs[2]>53);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    const old=(await readCamera())[1];await page.waitForTimeout(140);assert.deepEqual((await readCamera())[1],old);
    await page.setViewportSize({width:480,height:320});
    assert.ok(await pad.isVisible());
    const b=await pad.boundingBox();assert.ok(b.width>=44&&b.x>=0&&b.y>=0&&b.x+b.width<=480&&b.y+b.height<=320);
    await page.setViewportSize({width:320,height:480});
    const narrow=await pad.boundingBox(),runnerNarrow=await runner.boundingBox();
    assert.ok(narrow.width>=44&&narrow.x>=0&&narrow.y>=0&&narrow.x+narrow.width<runnerNarrow.x);
    assert.ok(narrow.y+narrow.height<=480);
   }else{
    await pad.focus();
    await page.keyboard.down('ArrowLeft');
    await page.waitForFunction(()=>window.__cameraArgs[1]?.yaw<.32);
    await page.keyboard.up('ArrowLeft');
    assert.equal((await readCamera())[2],30,'focused camera arrows do not take a step');
    await page.keyboard.down('KeyI');
    await page.waitForFunction(()=>window.__cameraArgs[1]?.pitch>.58);
    await page.keyboard.up('KeyI');
    await page.locator('#pause').focus();
    await page.keyboard.down('ArrowRight');await page.waitForFunction(()=>window.__cameraArgs[2]>45);await page.keyboard.up('ArrowRight');
   }
   await reset.click();
   await page.waitForFunction(()=>window.__cameraArgs[1]===null);
   await page.locator('#views [data-view="top"]').click();assert.ok(await pad.isHidden());
   await page.locator('#views [data-view="3d"]').click();assert.ok(await pad.isVisible());
   assert.deepEqual(errors,[]);
   await context.close();
  }
  console.log('Orbit and running inputs independent: desktop keyboard and simultaneous two-thumb Chrome emulation; reset, rotation and view switching passed.');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1)});
