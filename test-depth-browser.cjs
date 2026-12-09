'use strict';
const {chromium,devices}=require('playwright');
const {racer}=require('./race.js');
const assert=require('node:assert/strict');
const base=process.env.HAMSTER_TEST_URL||'http://127.0.0.1:8962';
(async()=>{
 const options=process.env.HAMSTER_CHROME?{executablePath:process.env.HAMSTER_CHROME,args:['--no-sandbox']}:{};
 const b=await chromium.launch(options);
 try{
 for(const [name,view,level,x,device,face,offline] of [
  ['side','side',0,135,'desktop',1,false],
  ['land','3d',0,135,'desktop',1,false],
  ['turn','3d',0,162,'desktop',-1,false],
  ['phone','3d',0,146,'phone',1,false],
  ['wheel','3d',3,436,'phone',1,false],
  ['river','3d',10,1863,'desktop',1,false],
  ['night','3d',9,730,'small',1,true],
  ['falter','3d',10,1866,'phone',1,false]
 ]){
  const c=await b.newContext(device==='phone'?devices['Pixel 7']:{viewport:device==='small'?{width:480,height:320}:{width:1200,height:760},deviceScaleFactor:1});
  await c.addInitScript(({saved,view})=>{localStorage.setItem('rennen4m3:view',JSON.stringify(view));localStorage.setItem('rennen4m3:current',JSON.stringify(saved));},
   {saved:{v:1,mode:'solo',level,courseLength:'short',difficulty:'normal',elapsed:2,players:[{...racer('Flocke'),owner:'@local',x,elapsed:2,face}],variedCourses:true},view});
  const p=await c.newPage(),errors=[];p.on('pageerror',err=>errors.push(err.message));
  await p.goto(base+(offline?'/download':'')+'/hamsterrennen.html?lang=de',{waitUntil:'domcontentloaded'});
  await p.locator('#resume').click();
  assert.ok(await p.locator('#game').isVisible());
  assert.equal(await p.locator('#views [data-view="'+view+'"]').getAttribute('aria-pressed'),'true');
  if(process.env.HAMSTER_DEPTH_QA)await p.locator('#scene').screenshot({path:process.env.HAMSTER_DEPTH_QA+'/'+name+'.png',scale:'css'});
  const before=await p.locator('#progress').evaluate(x=>x.value);
  await p.keyboard.down('ArrowRight');await p.waitForTimeout(330);await p.keyboard.up('ArrowRight');
  const after=await p.locator('#progress').evaluate(x=>x.value);
  assert.ok(after>before,name+' moves in the selected view');
  const mode=view==='3d'?'top':'3d';
  await p.locator('#views [data-view="'+mode+'"]').click();
  assert.equal(await p.locator('#views [data-view="'+mode+'"]').getAttribute('aria-pressed'),'true');
  assert.deepEqual(errors,[]);
  console.log(name,view,before,after);
  await c.close();
 }
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exit(1)});
