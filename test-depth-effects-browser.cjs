'use strict';
const assert=require('node:assert/strict');
const {chromium,devices}=require('playwright');
const {racer,courseTrack,validResume,BRIDGE_OPEN}=require('./race.js');
const origin=process.env.HAMSTER_TEST_URL||'http://127.0.0.1:8970';
(async()=>{
 const options=process.env.HAMSTER_CHROME?{executablePath:process.env.HAMSTER_CHROME,args:['--no-sandbox']}:{};
 const browser=await chromium.launch(options);
 try{
  for(const [kind,id,view] of [['water',4,'3d'],['water',4,'side'],['sand',7,'3d'],['flax',6,'3d'],['tunnel',1,'3d']]){
   const context=await browser.newContext({...devices['Pixel 7']});
   const p=racer('Flocke'),track=courseTrack(id);
   if(kind==='water')Object.assign(p,{x:track.bridges[0][0]-18,elapsed:BRIDGE_OPEN+.67});
   if(kind==='sand')Object.assign(p,{x:track.sand,elapsed:2,sandUntil:4.15,sandQuote:0});
   if(kind==='flax')Object.assign(p,{x:track.flax-22,elapsed:2,flaxUntil:3.55});
   if(kind==='tunnel')Object.assign(p,{x:track.tunnels[0][0]+10,y:-22,elapsed:2,tunnel:0});
   const saved={v:1,mode:'solo',level:id,courseLength:'short',difficulty:'normal',elapsed:p.elapsed,players:[p],variedCourses:track.variedCourses===true};
   assert.ok(validResume(saved),kind+' uses a valid saved racer');
   await context.addInitScript(({saved,view})=>{
    localStorage.setItem('rennen4m3:current',JSON.stringify(saved));
    localStorage.setItem('rennen4m3:view',JSON.stringify(view));
    window.__depthCheck={phases:[],sprites:0,ring:0,particles:0,text:[]};
    const original=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(t,...a){
     if(this.canvas.id==='scene'&&!window.__depthCheck.text.includes(t))window.__depthCheck.text.push(t);
     return original.call(this,t,...a);
    };
   },{saved,view});
   for(const [glob,source] of [
    ['**/race-depth.js?*',`
      for(const name of ['hamster','ring','particles'])if(RaceDepth[name]){
       const f=RaceDepth[name];
       RaceDepth[name]=function(ctx,...a){
        if(ctx.canvas.id==='scene'){const d=window.__depthCheck;if(name==='hamster'){
         const phase=a[3]?.phase??'run';if(!d.phases.includes(phase))d.phases.push(phase);
        }else d[name]++;}
        return f(ctx,...a);
       };
      }`],
    ['**/race-art.js?*',`
      {const f=HamsterArt.draw;HamsterArt.draw=function(ctx,...a){
       if(ctx.canvas.id==='scene')window.__depthCheck.sprites++;return f(ctx,...a);
      };}`]
   ])await context.route(glob,async route=>{
    const real=await route.fetch();await route.fulfill({response:real,body:(await real.text())+source});
   });
   const page=await context.newPage(),errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   await page.goto(origin+'/hamsterrennen.html?lang=de',{waitUntil:'domcontentloaded'});
   await page.locator('#resume').click();
   if(kind==='water'){
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(()=>window.__depthCheck.text.includes('Hilfe, Hilfe!'));
    if(view==='3d'){
     await page.locator('#camera-pad').focus();
     await page.keyboard.down('ArrowLeft');await page.waitForTimeout(510);await page.keyboard.up('ArrowLeft');
     if(process.env.HAMSTER_DEPTH_QA)await page.locator('#race-board').screenshot({path:process.env.HAMSTER_DEPTH_QA+'/water-orbit.png',scale:'css'});
    }
    await page.waitForFunction(()=>window.__depthCheck.text.includes('Bitte setz mich nie ins Wasser!'));
   }else{
    await page.waitForFunction(kind=>window.__depthCheck.phases.includes(kind),kind);
    if(process.env.HAMSTER_DEPTH_QA)await page.locator('#race-board').screenshot({path:process.env.HAMSTER_DEPTH_QA+'/'+kind+'.png',scale:'css'});
   }
   const actual=await page.evaluate(()=>window.__depthCheck);
   if(view==='3d'){
    assert.equal(actual.sprites,0,'3D '+kind+' must never use the flat hamster sprite');
    if(kind==='water'){for(const k of ['paddle','climbOut','dry'])assert.ok(actual.phases.includes(k),k);assert.ok(actual.ring>0);assert.ok(actual.particles>0);}
   }else{assert.ok(actual.sprites>0);assert.equal(actual.phases.length,0);}
   assert.deepEqual(errors,[]);
   console.log(kind+' '+view+': '+actual.phases.join(',')+', sprites '+actual.sprites);
   await context.close();
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)});
