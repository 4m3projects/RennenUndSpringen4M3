'use strict';
const {chromium,devices}=require('playwright');
const {racer}=require('./race.js');
const {yawLimit}=require('./race-depth.js');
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
   const labels=page.locator('[data-camera-turn=left]');
   assert.equal(await labels.isVisible(),!mobile,'only desktop shows the J/L buttons');
   const readCamera=()=>page.evaluate(()=>window.__cameraArgs);
   const zero=await readCamera();
   assert.deepEqual(zero,['3d',{yaw:0},30]);
   if(mobile){
    await runner.waitFor();
    const box=await pad.boundingBox(),right=await runner.boundingBox();
    assert.ok(box.x+box.width+10<right.x,'two sticks on opposite sides');
    const cdp=await context.newCDPSession(page);
    const vertical=[{x:box.x+box.width*.5,y:box.y+box.height*.13,id:1}];
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:vertical});
    await page.waitForTimeout(280);
    assert.deepEqual(await readCamera(),zero,'purely vertical touch changes nothing');
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    const dial={x:box.x+box.width*.83,y:box.y+box.height*.22,id:1};
    const run={x:right.x+right.width*.84,y:right.y+right.height*.5,id:2};
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[dial]});
    await page.waitForFunction(()=>window.__cameraArgs[1]?.yaw>.15);
    assert.equal((await readCamera())[2],30,'camera thumb does not cause a step');
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[dial,run]});
    await page.waitForFunction(()=>window.__cameraArgs[2]>53);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    const old=(await readCamera())[1];await page.waitForTimeout(140);assert.deepEqual((await readCamera())[1],old);
    const scene=await page.locator('#scene').boundingBox();
    const swipe={x:scene.x+scene.width*.72,y:scene.y+scene.height*.42,id:3};
    const runAgain={...run,id:4};
    const beforeSwipe=await readCamera();
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[swipe]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[swipe,runAgain]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...swipe,x:swipe.x-scene.width*.45},runAgain]});
    await page.waitForFunction(old=>window.__cameraArgs[1].yaw<old[1].yaw-.2&&window.__cameraArgs[2]>old[2]+10,beforeSwipe);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    const newAngle=(await readCamera())[1].yaw;
    const verticalSwipe={...swipe,id:5};
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[verticalSwipe]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...verticalSwipe,y:verticalSwipe.y+90}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.equal((await readCamera())[1].yaw,newAngle,'vertical playfield swipe does not rotate');
    await page.setViewportSize({width:480,height:320});
    assert.ok(await pad.isVisible());
    const b=await pad.boundingBox();assert.ok(b.width>=44&&b.x>=0&&b.y>=0&&b.x+b.width<=480&&b.y+b.height<=320);
    await page.setViewportSize({width:320,height:480});
    const narrow=await pad.boundingBox(),runnerNarrow=await runner.boundingBox();
    assert.ok(narrow.width>=44&&narrow.x>=0&&narrow.y>=0&&narrow.x+narrow.width<runnerNarrow.x);
    assert.ok(narrow.y+narrow.height<=480);
   }else{
    const rightButton=page.getByRole('button',{name:'Kamera rechts (L)',exact:true});
    const leftButton=page.getByRole('button',{name:'Kamera links (J)',exact:true});
    const upBox=await page.locator('[data-drive=up]').boundingBox(),cameraBox=await rightButton.boundingBox();
    assert.ok(Math.abs(upBox.y-cameraBox.y)<1,'camera and arrows share the same row');
    await rightButton.click();
    await page.waitForFunction(()=>window.__cameraArgs[1]?.yaw>.11);
    assert.equal((await readCamera())[2],30);
    await leftButton.focus();
    await page.keyboard.press('Space');
    await page.waitForFunction(()=>Math.abs(window.__cameraArgs[1].yaw)<.01);
    const pos=await rightButton.boundingBox();
    await page.mouse.move(pos.x+pos.width/2,pos.y+pos.height/2);
    await page.mouse.down();
    await page.waitForFunction(()=>window.__cameraArgs[1]?.yaw>.48);
    await page.mouse.up();
    assert.equal((await readCamera())[2],30,'holding a camera button does not run');
    if(process.env.HAMSTER_DEPTH_QA)await page.locator('#game').screenshot({path:process.env.HAMSTER_DEPTH_QA+'/desktop-buttons.png'});
    await pad.focus();
    await page.keyboard.down('ArrowLeft');
    await page.waitForFunction(yaw=>window.__cameraArgs[1].yaw===-yaw,yawLimit);
    await page.waitForTimeout(280);
    assert.equal((await readCamera())[1].yaw,-yawLimit);
    await page.keyboard.up('ArrowLeft');
    assert.equal((await readCamera())[2],30,'focused camera arrows do not take a step');
    await page.keyboard.press('ArrowUp');
    assert.equal((await readCamera())[1].yaw,-yawLimit);
    await page.keyboard.down('KeyL');
    await page.waitForFunction(yaw=>window.__cameraArgs[1].yaw===yaw,yawLimit);
    await page.keyboard.up('KeyL');
    if(process.env.HAMSTER_DEPTH_QA)await page.locator('#scene').screenshot({path:process.env.HAMSTER_DEPTH_QA+'/oblique-right.png'});
    await page.locator('#pause').focus();
    await page.keyboard.down('ArrowRight');await page.waitForFunction(()=>window.__cameraArgs[2]>45);await page.keyboard.up('ArrowRight');
   }
   const stored=(await readCamera())[1].yaw;
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('rennen4m3:camera-yaw'))),stored);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#resume').click();
   await page.waitForFunction(expected=>window.__cameraArgs?.[1]?.yaw===expected,stored);
   await reset.click();
   await page.waitForFunction(()=>window.__cameraArgs[1]?.yaw===0);
   await page.locator('#views [data-view="top"]').click();assert.ok(await pad.isHidden());assert.ok(await labels.isHidden());
   await page.locator('#views [data-view="3d"]').click();assert.ok(await pad.isVisible());assert.equal(await labels.isVisible(),!mobile);
   assert.deepEqual(errors,[]);
   await context.close();
  }
  console.log('Orbit and running inputs independent: desktop keyboard and simultaneous two-thumb Chrome emulation; free-field swipe, bounded horizontal yaw, saving, reset, rotation and view switching passed.');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1)});
