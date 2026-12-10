const {chromium}=require('playwright'),a=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 for(const [w,h] of [[320,480],[480,320],[390,844]]){
  const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true});
  const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const touch=await c.newCDPSession(p);
  const event=(type,points)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y])=>({x,y,id:0}))});
  const swipe=async(x,y,dx,dy)=>{await event('touchStart',[[x,y]]);for(let i=1;i<=5;i++){await p.clock.runFor(24);await event('touchMove',[[x+dx*i/5,y+dy*i/5]]);}await event('touchEnd',[]);};
  const speed=async()=>Number((await p.locator('#speed').innerText()).match(/\d+/)[0]);
  const inAir=async()=>!!await p.locator('#jump.airborne').count();
  await p.goto('file://'+path.join(__dirname,'download/tierrennen.html'));await p.clock.install();
  await p.locator('#start').tap();await p.clock.runFor(3400);
  const f=await p.locator('#scene').boundingBox(),controls=await p.locator('#controls').boundingBox();
  const x=f.x+.48*f.width,y=f.y+(controls.y-f.y)*.55,d=Math.min(75,(controls.y-f.y)*.3);
  a.ok(d>=28);
  await swipe(x,y,0,-d);
  await p.clock.runFor(770);const faster=await speed();
  a.ok(faster>5,w+' up: '+faster);a.equal(await inAir(),false);
  await p.clock.runFor(700);a.equal(await speed(),faster);
  await swipe(x,y,55,2);await p.clock.runFor(550);a.equal(await speed(),faster);a.equal(await inAir(),false);
  await swipe(x,y,0,d);await p.clock.runFor(650);const slower=await speed();
  a.ok(slower<faster);a.equal(await inAir(),false);
  const avoidX=f.x+f.width*.50;
  const buffer=await p.evaluate(()=>Math.min(...[...document.querySelectorAll('#controls,#controls button,#stick')].map(e=>e.getBoundingClientRect()).filter(b=>b.height>0).map(b=>b.top))-8);
  a.equal(await p.evaluate(([x,y])=>document.elementFromPoint(x,y).id,[avoidX,buffer]),'scene');
  await swipe(avoidX,buffer,0,-d);await p.clock.runFor(450);a.equal(await speed(),slower);
  await p.touchscreen.tap(x,y);await p.clock.runFor(160);a.equal(await inAir(),true);
  await p.clock.runFor(950);a.equal(await inAir(),false);
  await p.locator('#jump').tap();await p.clock.runFor(150);a.equal(await inAir(),true);a.deepEqual(errors,[]);
  await c.close();console.log(w+'×'+h+': touch up, down, level hold, sideways, buffer, tap jump and jump button passed');
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
