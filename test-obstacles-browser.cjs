/* Exercise the new animations through the real game and the offline download. */
'use strict';
const assert=require('node:assert/strict');
const {chromium,devices}=require('playwright');
const {racer,courseTrack,validResume}=require('./race.js');
const origin=process.env.HAMSTER_TEST_URL||'http://127.0.0.1:8942';
(async()=>{
 const options=process.env.HAMSTER_CHROME?{executablePath:process.env.HAMSTER_CHROME,args:['--no-sandbox']}:{};
 const browser=await chromium.launch(options);
 try{
  for(const [kind,level,view,offline] of [['sand',7,'side',true],['flax',6,'3d',false],['falter',15,'3d',false],['falter',15,'top',true],['bypass',15,'side',false],['owl',9,'side',false],['owl',9,'top',true],['owl',14,'3d',false]]){
   const context=await browser.newContext({...devices['Pixel 7'],...(view==='3d'?{viewport:{width:1024,height:690},isMobile:false,hasTouch:false}:{})});
   const p=racer('Flocke'),track=courseTrack(level,'short');
   if(kind==='sand')p.x=track.sand-16;
   else if(kind==='flax')p.x=track.flax-23;
   else if(kind==='falter')p.x=track.butterflyMeadow-12;
   else if(kind==='bypass')p.x=track.tunnels.find(([a,b])=>a<track.butterflyMeadow&&b>track.butterflyMeadow)[0];
   else{
    const [from,to]=track.birds[0],x=(from+to)/2;
    Object.assign(p,{x,eagle:0,eagleAim:x,eagleFrom:x-75,eagleTime:.56,eagleDir:1,elapsed:1});
   }
   const saved={v:1,mode:'solo',level,courseLength:'short',difficulty:'normal',elapsed:p.elapsed,players:[p]};
   assert.ok(validResume(saved));
   await context.addInitScript(({saved,view})=>{
    localStorage.setItem('rennen4m3:current',JSON.stringify(saved));
    localStorage.setItem('rennen4m3:view',JSON.stringify(view));
    const cues=window.__sceneCues={text:[],frameText:[],wing:false,grain:false,bothRolls:false};
    const c=CanvasRenderingContext2D.prototype;
    const set=c.setTransform;c.setTransform=function(...a){
     if(this.canvas.id==='scene')cues.frameText=[];
     return set.apply(this,a);
    };
    const draw=c.fillText;c.fillText=function(t,...a){
     if(this.canvas.id==='scene'){cues.frameText.push(t);if(!cues.text.includes(t))cues.text.push(t);}
     return draw.call(this,t,...a);
    };
    const fill=c.fill;c.fill=function(...a){
     if(this.canvas.id==='scene'&&this.fillStyle==='#ffb84c')cues.wing=true;
     if(this.canvas.id==='scene'&&this.fillStyle==='#ff769d')cues.hearts=true;
     if(this.canvas.id==='scene'&&this.fillStyle==='#dacfaa')cues.moth=true;
     return fill.apply(this,a);
    };
    const stroke=c.stroke;c.stroke=function(...a){
     if(this.canvas.id==='scene'&&this.strokeStyle==='#58381e')cues.grain=true;
     return stroke.apply(this,a);
    };
    const rotate=c.rotate;c.rotate=function(t){
     if(this.canvas.id==='scene'&&t>7.0)cues.bothRolls=true;
     return rotate.call(this,t);
    };
   },{saved,view});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',err=>{errors.push(err.message);console.error(err.message);});
   await page.goto(origin+(offline?'/download':'')+'/hamsterrennen.html?lang=de');
   await page.locator('#resume').click();
   const shot=async label=>{if(process.env.HAMSTER_OBSTACLE_IMAGES)await page.locator('#race-board').screenshot({path:'/tmp/ham62-'+label+'.png'});};
   if(kind==='sand'){
    await page.keyboard.press('ArrowDown');
    await page.waitForFunction(()=>window.__sceneCues.frameText.some(t=>/Sand/.test(t))&&window.__sceneCues.grain);
    await shot('sand-first');
    await page.waitForFunction(()=>window.__sceneCues.bothRolls&&!window.__sceneCues.frameText.some(t=>/Sand/.test(t)));
    await shot('sand-second');
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('rennen4m3:current')).players[0].sandBathed===true);
   }else if(kind==='flax'){
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(()=>document.querySelector('#runners small')?.textContent.includes('Streckt sich'),null,{timeout:3500})
     .catch(async err=>{console.error(await page.locator('#runners').innerText());throw err;});
    await page.keyboard.up('ArrowRight');
    await page.waitForFunction(()=>document.querySelector('#runners small')?.textContent.includes('Zieht den Flachshalm'));
    await shot('flax-pull');
    await page.waitForFunction(()=>document.querySelector('#runners small')?.textContent.includes('Knabbert am Flachshalm'));
    await shot('flax-nibble');
   }else if(kind==='falter'){
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(()=>window.__sceneCues.hearts&&document.querySelector('#runners small')?.textContent.includes('Schmetterlingswiese'));
    const at=await page.locator('#progress').evaluate(el=>el.value);
    await page.waitForTimeout(700);
    assert.equal(await page.locator('#progress').evaluate(el=>el.value),at);
    await page.waitForFunction(at=>document.querySelector('#progress').value>at,at);
    await page.keyboard.up('ArrowRight');
   }else if(kind==='bypass'){
    const at=await page.locator('#progress').evaluate(el=>el.value);
    await page.keyboard.press('ArrowDown');
    await page.waitForFunction(at=>document.querySelector('#progress').value>at+.075,at);
    assert.ok(!await page.evaluate(()=>window.__sceneCues.hearts));
   }else{
    await page.waitForFunction(()=>document.querySelector('#runners small')?.textContent.includes('Die Eule bringt dich zurück')&&window.__sceneCues.wing);
    await shot('owl-carry');
    await page.waitForFunction(()=>document.querySelector('#runners small')?.textContent.includes('Verschnauft am Start'));
    assert.equal(await page.locator('#progress').evaluate(el=>el.value),0);
    await shot('owl-start');
    assert.ok(await page.evaluate(()=>window.__sceneCues.moth));
   }
   assert.deepEqual(errors,[]);
   console.log(kind+' level '+(require('./race-course-order.js').rank(level)+1)+' '+view+(offline?' offline':'')+': animation and sequence verified');
   await context.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1)});
