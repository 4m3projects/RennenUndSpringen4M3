const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {join}=require('node:path');
const {racer}=require('./race.js');

(async()=>{
 const options=process.env.HAMSTER_CHROME?{executablePath:process.env.HAMSTER_CHROME,args:['--no-sandbox']}:{};
 const browser=await chromium.launch(options);
 try{
  for(const [width,height,touch,mode,lang,offline] of [
   [1366,768,false,'solo','de',false],[1024,600,false,'cpu','en',false],
   [320,480,true,'solo','de',false],[568,320,true,'cpu','de',false],
   [480,320,true,'solo','en',true],[1280,720,false,'solo','de',true],
  ]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,offline});
   const saved={v:1,players:[racer('Spieler mit langem Namen'),...(mode==='cpu'?[racer('Computer',true,'Pünktchen')]:[])],mode,elapsed:0,level:0,difficulty:'normal',courseLength:'short'};
   await context.addInitScript(saved=>localStorage.setItem('rennen4m3:current',JSON.stringify(saved)),saved);
   const p=await context.newPage();
   const url=offline?pathToFileURL(join(__dirname,'download','hamsterrennen.html')).href:(process.env.HAMSTER_TEST_URL||'http://127.0.0.1:8949')+'/hamsterrennen.html';
   await p.goto(url+'?lang='+lang);
   await p.locator('#resume').evaluate(e=>e.click());
   const reading=p.locator('.runner-value').first();
   await reading.waitFor();
   assert.match(await reading.textContent(),/^0\s%$/);
   await p.keyboard.down('ArrowRight');
   try{await p.waitForFunction(()=>parseInt(document.querySelector('.runner-value').textContent)>0)}finally{await p.keyboard.up('ArrowRight')}
   const sizes=await p.evaluate(()=>{
    const state=document.querySelector('.runner-state'), value=document.querySelector('.runner-value');
    const card=state.closest('.runner-card'), scene=document.querySelector('#scene');
    return [['Läuft','9\u00a0%'],['Klettert hoch, hoch, hoch über das Hindernis','10\u00a0%'],
     ['The hamster is climbing back out of the water','100\u00a0%'],['Schüttelt sich kräftig und trocknet sein Fell','10\u00a0s']].map(([label,reading])=>{
      state.textContent=label;value.textContent=reading;
      return [card.getBoundingClientRect().height,scene.getBoundingClientRect().height,value.scrollWidth,value.clientWidth];
     });
   });
   for(const [card,canvas,needed,available] of sizes){
    assert.equal(card,sizes[0][0],'status card height stays steady');
    assert.equal(canvas,sizes[0][1],'canvas height stays steady');
    assert.ok(needed<=available,'full numeric value and unit are visible');
   }
   console.log(width+'×'+height,mode,lang,offline?'off':'web',sizes[0].slice(0,2));
   await context.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
