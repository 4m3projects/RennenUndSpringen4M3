const {chromium}=require('playwright'),a=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 for(const [w,h] of [[320,480],[480,320],[390,844]]){
  const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true});
  await c.addInitScript(()=>{let model;Object.defineProperty(window,'TierRace',{get:()=>model,set(r){model=r;const orig=r.step;r.step=(g,dt,input)=>{const x=orig(g,dt,input);window._raceTest={lane:g.lane,speed:g.speed,steer:input.steer};return x;};}});});
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));const touch=await c.newCDPSession(p);
  const event=(type,points)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y])=>({x,y,id:0}))});
  const swipe=async(x,y,dx,dy)=>{await event('touchStart',[[x,y]]);for(let i=1;i<=5;i++){await p.clock.runFor(24);await event('touchMove',[[x+dx*i/5,y+dy*i/5]]);}};
  const stop=()=>event('touchEnd',[]),state=()=>p.evaluate(()=>window._raceTest);
  const arrow=p.locator('#swipeArrow'),direction=()=>arrow.locator('svg').first().getAttribute('data-direction');
  await p.goto('file://'+path.join(__dirname,'download/tierrennen.html'));await p.clock.install();
  await p.locator('#start').tap();await p.clock.runFor(3400);
  const f=await p.locator('#scene').boundingBox(),controls=await p.locator('#controls').boundingBox();
  const x=f.x+.48*f.width,y=f.y+(controls.y-f.y)*.55,d=Math.min(68,(controls.y-f.y)*.30);
  a.ok(d>=28);
  await swipe(x,y,0,-d);
  a.equal(await direction(),'gas');
  const first=(await state()).speed;await p.clock.runFor(670);const faster=(await state()).speed;
  a.ok(faster>first+2);await stop();const released=(await state()).speed;
  await p.clock.runFor(550);a.equal((await state()).speed,released);a.equal(await arrow.isHidden(),true);
  await swipe(x,y,0,-d);await p.clock.runFor(2900);a.equal((await state()).speed,20);await stop();
  await swipe(x,y,-d,0);a.equal(await direction(),'left');
  const firstLeft=(await state()).lane;await p.clock.runFor(185);a.ok((await state()).lane<firstLeft-1);
  await stop();const left=(await state()).lane;await p.clock.runFor(450);a.equal((await state()).lane,left);
  await swipe(x,y,d,0);a.equal(await direction(),'right');
  const firstRight=(await state()).lane;await p.clock.runFor(195);a.ok((await state()).lane>firstRight+1);
  await event('touchMove',[[x+d-33,y]]);await p.clock.runFor(190);
  a.equal(await direction(),'left');a.equal((await state()).steer,-1);
  await event('touchMove',[[x+d,y]]);await p.clock.runFor(175);
  a.equal(await direction(),'right');a.equal((await state()).steer,1);
  await event('touchCancel',[]);const right=(await state()).lane;await p.clock.runFor(450);a.equal((await state()).lane,right);
  await swipe(x,y,0,d);a.equal(await direction(),'brake');
  await p.clock.runFor(1800);a.equal((await state()).speed,0);await stop();
  await swipe(x,y,38,38);await p.clock.runFor(360);await stop();a.equal((await state()).speed,0);a.equal((await state()).lane,right);
  const buffer=await p.evaluate(()=>Math.min(...[...document.querySelectorAll('#controls,#controls button,#stick')].map(e=>e.getBoundingClientRect()).filter(b=>b.height>0).map(b=>b.top))-8);
  await swipe(f.x+22,buffer,0,-d);await p.clock.runFor(450);await stop();a.equal((await state()).speed,0);
  await p.touchscreen.tap(x,y);await p.clock.runFor(160);a.equal(await p.locator('#jump.airborne').count(),1);
  await p.clock.runFor(950);a.equal(await p.locator('#jump.airborne').count(),0);
  await p.locator('#jump').tap();await p.clock.runFor(150);a.equal(await p.locator('#jump.airborne').count(),1);
  if(w===390){
   await p.evaluate(()=>Object.defineProperty(DeviceOrientationEvent,'requestPermission',{value:async()=> 'granted',configurable:true}));
   const tilt=amount=>p.evaluate(v=>{const angle=(screen.orientation?.angle??window.orientation??0)*Math.PI/180;window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta:v*Math.sin(angle),gamma:v*Math.cos(angle)}));},amount);
   await p.locator('#steerMode').tap();await p.clock.runFor(80);await tilt(0);await p.clock.runFor(140);
   a.equal(await p.locator('#steerMode').getAttribute('aria-pressed'),'true');
   await tilt(-18);await p.clock.runFor(450);a.equal(await direction(),'left');
   const leftPath=await arrow.locator('svg path').getAttribute('d');
   await tilt(18);await p.clock.runFor(450);a.equal(await direction(),'right');
   a.equal(await arrow.locator('svg path').getAttribute('d'),leftPath);
   await tilt(0);await p.clock.runFor(650);a.equal(await arrow.isHidden(),true);
  }
  a.deepEqual(errors,[]);
  await c.close();console.log(w+'×'+h+': held directions, reversal without release, cancellation, buffer, jump; tilt on tall viewport');
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
