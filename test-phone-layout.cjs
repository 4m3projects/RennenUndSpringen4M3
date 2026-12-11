/* Run against a local static build, like test-online-browser.cjs. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {join}=require('node:path');
const {racer,courseTrack,validResume}=require('./race.js');
const tr=courseTrack(0,'short');
const race=(mode)=>{
 const players=mode==='duo'?Array.from({length:8},(_,i)=>({...racer('Test person '+(i+1)),x:i===7?280:tr.finish,elapsed:20+i,finished:i===7?null:20+i})):
  [racer('Langer Spielername 123'),...(mode==='cpu'?[racer('Computer',true,'Pünktchen')]:[])];
 const s={v:1,players,mode,elapsed:39.2,level:0,difficulty:'normal',courseLength:'short'};
 if(mode==='duo')s.duel={turn:7,traces:players.map(p=>({gap:95,frames:[[0,0,0,1,0,0,0,-1,-1,-1,-1,-1,0,-1],[20000,Math.round(p.x*10),0,1,0,0,0,-1,-1,-1,-1,-1,0,-1]]}))};
 assert.ok(validResume(s));
 return s;
};
(async()=>{
 const options=process.env.HAMSTER_CHROME?{executablePath:process.env.HAMSTER_CHROME,args:['--no-sandbox']}:{ };
 const b=await chromium.launch(options);
 try{
 for(const [width,height,mode,lang,zoom,touch,offline] of [
  [250,410,'solo','de',1,true],[280,420,'solo','de',1,true],[320,480,'solo','de',1,false],[320,480,'duo','de',1,true],[360,640,'cpu','en',1.25,true],[390,844,'solo','en',1,true],
  [540,960,'duo','de',1,true],[410,280,'solo','de',1,true],[480,280,'solo','de',1,true],[568,320,'cpu','de',1,true],
  [760,306,'duo','de',1,true,true],[932,430,'duo','en',1,true],
  [768,1024,'solo','de',1,true],[1024,768,'cpu','de',1,true],[1280,720,'duo','de',1,false]
 ]){
  const c=await b.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,offline:!!offline});
  const saved=race(mode);
  if(width===480){const [,right,y]=tr.ledges[0];Object.assign(saved.players[0],{x:right,y,ledge:0});assert.ok(validResume(saved));}
  await c.addInitScript(({s,z})=>{localStorage.setItem('rennen4m3:current',JSON.stringify(s));if(z!==1)addEventListener('DOMContentLoaded',()=>document.documentElement.style.fontSize=(z*100)+'%')},{s:saved,z:zoom});
  const p=await c.newPage();
  const url=offline?pathToFileURL(join(__dirname,'download','hamsterrennen.html')).href:(process.env.HAMSTER_TEST_URL||'http://127.0.0.1:8942')+'/hamsterrennen.html';
  await p.goto(url+'?lang='+lang);
  await p.locator('#setup-views button').first().waitFor();
  if(width<=1050){
   const setup=await p.evaluate(()=>{
    const r=(e)=>{const a=e.getBoundingClientRect();return {x:a.x,y:a.y,w:a.width,h:a.height,right:a.right,bottom:a.bottom};};
    const dock=[...document.querySelectorAll('.game-dock .dock-side>:is(button,a),.game-dock .dock-start')]
      .filter(e=>e.getBoundingClientRect().width>0).map(r);
    return {nav:r(document.querySelector('.bar nav')),tabs:[...document.querySelectorAll('#setup-views button')].map(r),
     options:[...document.querySelectorAll('.hamster-option')].slice(0,4).map(r),dock,start:r(document.querySelector('.dock-start')),
     portraits:[...document.querySelectorAll('.hamster-option canvas')].slice(0,2).map(r),dockTop:document.querySelector('.game-dock').getBoundingClientRect().top,
     page:document.documentElement.scrollWidth};
   });
   if(width>height&&height>=280)assert.ok(setup.portraits.every(r=>r.bottom<=setup.dockTop),'both first hamster portraits visible without scrolling '+width+JSON.stringify([setup.portraits,setup.dockTop]));
   assert.ok(setup.nav.h<26,'breadcrumb stays in one row '+width);
   assert.ok(setup.tabs.every(x=>x.y===setup.tabs[0].y&&x.h>=44&&Math.abs(x.w-setup.tabs[0].w)<1),'3 equal view buttons '+width);
   assert.ok(setup.options[0].y===setup.options[1].y&&setup.options[2].y===setup.options[3].y&&setup.options[2].y>setup.options[0].y,'2 hamster cards per row '+width);
   assert.ok(setup.dock.every((a,i)=>setup.dock.every((b,j)=>i===j||a.right<=b.x+.5||b.right<=a.x+.5||a.bottom<=b.y+.5||b.bottom<=a.y+.5)),'dock controls do not overlap '+width);
   assert.ok(setup.page<=width+1&&Math.abs(setup.start.x+setup.start.w/2-width/2)<1,'no page overflow and start centred '+width+' '+JSON.stringify(setup));
  }
  await p.locator('#resume').evaluate(e=>e.click());await p.locator('#board-you').waitFor();
  const pos=()=>p.evaluate(()=>{
   const r=(e)=>{const a=e.getBoundingClientRect();return {x:a.x,y:a.y,w:a.width,h:a.height,right:a.right,bottom:a.bottom};};
   return {page:document.documentElement.scrollWidth,w:innerWidth,h:innerHeight,
    compact:r(document.querySelector('#compact-view')),hud:r(document.querySelector('.game-head')),views:r(document.querySelector('#views')),tools:r(document.querySelector('.race-tools')),
    sound:r(document.querySelector('#race-sound')),timing:r(document.querySelector('.race-timing')),
    timerFits:[...document.querySelectorAll('.race-timing > :not([hidden])')].every(e=>e.scrollWidth<=e.clientWidth),
    scene:r(document.querySelector('#scene')),rank:r(document.querySelector('#race-compare')),stick:r(document.querySelector('#thumbstick')),
    runner:r(document.querySelector('#runners')),you:r(document.querySelector('#board-you')),
    icons:[...document.querySelectorAll('.race-tools .icon:not([hidden]), #views button,#compact-view')].map(r).filter(x=>x.w>0)};
  });
  const a=await pos(),phone=touch&&(width<=599||height<=499);
  assert.ok(a.page<=a.w+1,'page not wider '+width);
  assert.ok(a.icons.every(r=>r.x>=0&&r.right<=width+.01&&r.bottom<=height&&r.h>=43.9),'all buttons fit '+width);
  if(phone){
   if(width<height&&width<=350){
    assert.ok(a.compact.w>=44&&a.compact.h>=44&&a.views.h===0,'compact view selector replaces the extra row '+width);
   }else if(width>height&&width>=480){
    assert.ok(a.views.y<a.sound.bottom&&a.views.bottom>a.sound.y&&a.views.right<=a.sound.x,'views and actions share one toolbar '+width);
    assert.ok(a.timing.right<=a.views.x&&a.timerFits,'clock and target fit their slot '+width);
   }else{
    assert.ok(a.views.y>=a.tools.bottom&&a.views.x===a.tools.x,'fallback arranges views below actions '+width);
   }
   assert.ok(a.scene.y>=a.hud.bottom && a.you.y>=a.scene.y,'player badge below toolbar '+width);
   assert.ok(a.scene.h>=115,'usable course '+width+':'+height+':'+a.scene.h);
   if(mode==='duo'){
    assert.ok(!a.rank.h||a.rank.right<=a.stick.x+.01||a.rank.bottom<=a.stick.y+.01,'rank clears stick '+width);
    assert.ok(a.rank.bottom<=a.runner.y,'rank clears status '+width);
   }
   if(width===480){
    assert.ok(a.scene.h>=168,'one toolbar row frees space for the course');
    await p.keyboard.press('ArrowDown');
    const note=p.locator('#point-note');
    await note.waitFor({timeout:3000});
    assert.match(await note.innerText(),/\+1/);
    const gain=await note.boundingBox(),score=await p.locator('#race-points').boundingBox();
    assert.ok(gain.x>=score.x+score.width&&gain.y<score.y+score.height&&gain.y+gain.height>score.y,'real crate reward appears beside score');
   }
   for (const v of ['top','3d','side']){
    if(width<height&&width<=350)await p.locator('#compact-view').selectOption(v);
    else await p.locator('#views [data-view="'+v+'"]').tap();
    assert.equal(await p.locator('#game').getAttribute('data-view'),v);
   }
   await p.locator('#touch-toggle').tap();assert.equal(await p.locator('#game').getAttribute('data-touch'),'buttons');
   assert.ok(await p.locator('.runner-control button').first().isVisible());
   const d=await pos();assert.equal(d.views.y,a.views.y,'view tabs stay in the same position');
  } else if(width>599){
   assert.ok(a.views.y<a.tools.bottom,'tablet/desktop still put views next to tools');
  }
  console.log(mode,width,height,touch,offline,a.scene.h);await c.close();
 }
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
