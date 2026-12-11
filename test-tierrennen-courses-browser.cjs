'use strict';
const {chromium}=require('playwright'),a=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 const url='file://'+path.join(__dirname,'download','tierrennen.html');
 try{
  const c=await b.newContext({viewport:{width:320,height:480},hasTouch:true,isMobile:true});
  await c.addInitScript(()=>{
   let rules,seen=new WeakSet();
   // This suite tests orientation/viewport layout; the visible CSS race is used
   // even when a phone refuses the native Fullscreen API.
   Element.prototype.requestFullscreen=undefined;
   Object.defineProperty(window,'TierRace',{get:()=>rules,set(r){
    rules=r;const step=r.step,stepPack=r.stepPack;
    r.stepPack=(g,dt,input)=>{
     if(window.tierThreePasses&&!seen.has(g)){
      seen.add(g);g.forEach((state,i)=>{state.s=r.total-2-i*2.7;state.speed=15;});
     }
     return stepPack(g,dt,input);
    };
    r.step=(g,dt,input)=>{
     if(!seen.has(g)){
      seen.add(g);let i=0;
      // Use real race simulation but speed up the progression check;
      // retain the first obstacle on screen for the visual check.
      if(window.tierVisual){g.s=window.tierVisual;g.speed=0;return;}
      while(!g.done&&i++<6000)step(g,1/60,r.featureAt(g.course)?r.botInput(g,[g],1):{gas:1});
     }
     return g;
    };
   }});
  });
  const errors=[],p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url);await p.clock.install();
  a.equal(await p.locator('#course option:disabled').count(),8);
  a.equal(await p.locator('#animal option:enabled').count(),1);
  a.equal(await p.locator('#animal').inputValue(),'fox');
  const fit=()=>p.evaluate(()=>['variant','course','animal','count','start'].every(id=>{
   const r=document.getElementById(id).getBoundingClientRect(),s=document.getElementById('setup').getBoundingClientRect();
   return r.left>=s.left&&r.right<=s.right&&r.bottom<=s.bottom&&r.top>=s.top&&r.height>=44;
  }));
  a.ok(await fit());await p.locator('#start').click();
  for(const name of ['Baumstammpfad','Seeufer','Grabenrunde','Höhenpfad','Floßfähre','Floßsprünge','Adlerrampe','Eichhörnchenwald']){
   await p.clock.runFor(4050);
   a.match(await p.locator('#unlockNote').innerText(),new RegExp(name));
   await p.locator('#nextCourse').click();
  }
  await p.clock.runFor(4000);
  a.match(await p.locator('#resultText').textContent(),/Eichhörnchenwald.*Start bis Ziel/);
  a.equal(await p.locator('#nextCourse').isVisible(),false);
  await p.locator('#menu').click();a.equal(await p.locator('#count').isDisabled(),false);
  a.equal(await p.locator('#lapCountLabel').innerText(),'Durchläufe');
  await p.locator('#variant').selectOption('cpu');
  await p.locator('#count').selectOption('3');
  await p.locator('#course').selectOption('oval');a.equal(await p.locator('#lapCountLabel').innerText(),'Runden');
  a.equal(await p.locator('#count').inputValue(),'3');
  await p.locator('#course').selectOption('squirrels');
  a.equal(await p.locator('#count').inputValue(),'3');
  await p.reload();a.equal(await p.locator('#course option:disabled').count(),0);
  a.equal(await p.locator('#course').inputValue(),'squirrels');
  a.equal(await p.locator('#animal option:enabled').count(),7);
  a.equal(await p.locator('#variant').inputValue(),'cpu');
  await p.clock.install();await p.evaluate(()=>window.tierThreePasses=true);
  await p.locator('#start').click();await p.clock.runFor(4050);
  a.match(await p.locator('#lap').textContent(),/2\/3/);
  a.equal(await p.locator('#result').isVisible(),false);
  await p.locator('#leave').click();
  await p.locator('#modal').getByRole('button',{name:'Beenden'}).click();
  await p.locator('#variant').selectOption('trial');
  const times=await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes(':best')).sort());
  a.equal(times.length,9);a.ok(times.includes('rennen4m3:tierrennen:best1'));
  await p.setViewportSize({width:480,height:320});await p.locator('#lang').selectOption('en');a.equal(await p.locator('#lapCountLabel').innerText(),'Passes');
  a.ok(await fit());
  await p.setViewportSize({width:844,height:390});a.ok(await fit());
  await p.setViewportSize({width:390,height:844});a.ok(await fit());
  await p.setViewportSize({width:1280,height:720});a.ok(await fit());
  await p.locator('#course').selectOption('ditch');await p.evaluate(()=>window.tierVisual=114);
  await p.locator('#start').click();await p.clock.runFor(3750);
  a.match(await p.locator('#obstacleHint').innerText(),/ditch/i);
  const cols=await p.locator('#scene').evaluate(c=>{const {data}=c.getContext('2d').getImageData(0,0,c.width,c.height);let blue=0;for(let i=0;i<data.length;i+=4){if(data[i+2]>data[i+1]+10&&data[i+1]>data[i]+25)blue++;}return blue;});
  a.ok(cols>500,'blue ditch visible in 3D scene');
  if(process.env.TIER_COURSE_SHOT)await p.screenshot({path:process.env.TIER_COURSE_SHOT});
  a.equal(await p.locator('#onlineOption').evaluate(o=>o.disabled&&o.hidden),true);
  a.deepEqual(errors,[]);
  console.log('Offline progression, nine separate times, 320×480/480×320/390×844/844×390 and desktop; 3D ditch and English warning visible');
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exit(1);});
