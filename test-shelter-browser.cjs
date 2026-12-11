'use strict';
// Local browser: use the actual race view and the same tap input as a phone.
const a=require('node:assert/strict'),{chromium}=require('playwright');
const {racer,courseTrack,validResume}=require('./race.js');
const {pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const b=await chromium.launch(process.env.HAMSTER_CHROME?{executablePath:process.env.HAMSTER_CHROME,args:['--no-sandbox']}:undefined);
 try{
  for(const [width,height,level,lang,view,offline] of [[320,480,9,'de','3d',false],[480,320,9,'en','top',false],[390,635,14,'de','side',true],[1280,800,11,'de','side',false]]){
   const t=courseTrack(level),spot=level===12?t.cats[0][2]:t.hides[0];
   const p={...racer('Flocke'),x:spot+3};
   const saved={v:1,players:[p],mode:'solo',elapsed:0,countdown:0,level,difficulty:'normal',courseLength:'short',variedCourses:true,spacedShelters:true};
   a.ok(validResume(saved));
   const ctx=await b.newContext({viewport:{width,height},hasTouch:true,isMobile:true,offline});
   await ctx.addInitScript(({saved,view})=>{
    localStorage.setItem('rennen4m3:view',JSON.stringify(view));
    localStorage.setItem('rennen4m3:current',JSON.stringify(saved));
    Object.defineProperty(document,'fullscreenEnabled',{value:false,configurable:true});
   },{saved,view});
   const page=await ctx.newPage(),errors=[];page.on('pageerror',err=>errors.push(err.message));
   const url=offline?pathToFileURL(path.join(__dirname,'download','hamsterrennen.html')).href:(process.env.HAMSTER_TEST_URL||'http://127.0.0.1:8956')+'/hamsterrennen.html';
   await page.goto(url+'?lang='+lang);
   await page.locator('#resume').evaluate(e=>e.click());
   a.equal(await page.locator('#game').getAttribute('data-view'),view);
   const status=page.locator('#runners .runner-card small');
   await status.filter({hasText:lang==='de'?/↑ [Ii]ns Versteck|↑ Versteck/:/↑ (?:Enter hideout|Hideout)/}).waitFor();
   const steer=await page.locator('#thumbstick').boundingBox();
   const cdp=await ctx.newCDPSession(page), touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
   await touch('touchStart',[{x:Math.round(steer.x+steer.width/2),y:Math.round(steer.y+9),id:1}]);
   await touch('touchEnd',[]);
   await status.filter({hasText:lang==='de'?/Sicher im Versteck/:/Safe in the hideout/}).waitFor();
   const hidden=await page.locator('#progress').evaluate(e=>e.value);
   const frame=await page.locator('#scene').evaluate(c=>c.toDataURL());
   await page.keyboard.press('ArrowRight');
   await status.filter({hasText:lang==='de'?/Vorsicht|Alles frei/:/Careful|All clear/}).waitFor();
   a.notEqual(await page.locator('#scene').evaluate(c=>c.toDataURL()),frame);
   if(process.env.HAMSTER_HIDE_SHOT)await page.screenshot({path:process.env.HAMSTER_HIDE_SHOT+'/'+level+'-'+view+'.png'});
   a.equal(await page.locator('#progress').evaluate(e=>e.value),hidden,'short peek does not leave cover');
   await page.keyboard.down('ArrowRight');
   await page.waitForFunction(before=>document.getElementById('progress').value>before+.001,hidden);
   await page.keyboard.up('ArrowRight');
   a.deepEqual(errors,[]);
   console.log(view,width,height,'↑ entry, protected peek, held exit and '+(offline?'offline':'live HTML'));
   await ctx.close();
  }
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exit(1);});
