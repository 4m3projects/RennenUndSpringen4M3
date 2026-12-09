'use strict';
const assert=require('node:assert/strict');
const {chromium,devices}=require('playwright');
const {racer}=require('./race.js');
const origin=process.env.HAMSTER_TEST_URL||'http://127.0.0.1:8942';
(async()=>{
 const options=process.env.HAMSTER_CHROME?{executablePath:process.env.HAMSTER_CHROME,args:['--no-sandbox']}:{};
 const browser=await chromium.launch(options);
 try{
  for(const [cap,offline] of [[4,false],[8,true]]){
   const context=await browser.newContext({...devices['Pixel 7']});
   const best={normal:[null,null,null,null,33.11,38.42]};
   const saved={v:1,mode:'solo',level:4,courseLength:'short',difficulty:'normal',elapsed:30,players:[{...racer('Flocke'),owner:'@local',x:2224,elapsed:30}]};
   await context.addInitScript(({cap,best,saved})=>{
    localStorage.setItem('rennen4m3:goals',JSON.stringify({v:1,rosterVersion:2,profiles:[['@local',{unlocked:cap,best}]]}));
    localStorage.setItem('rennen4m3:current',JSON.stringify(saved));
   },{cap,best,saved});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   await page.goto(origin+(offline?'/download':'')+'/hamsterrennen.html?lang=de');
   const options=await page.locator('#course option').evaluateAll(a=>a.map(x=>[x.value,x.textContent,x.disabled]));
   assert.equal(options.length,16);
   assert.deepEqual(options.slice(4,7).map(x=>x[1].replace(' 🔒','')),['5 · Bachwiese','6 · Schmetterlingswiese','7 · Abenteuerpfad']);
   assert.equal(options[5][2],cap===4);
   assert.equal(options[6][2],cap===4);
   await page.locator('#resume').click();
   await page.keyboard.down('ArrowRight');
   await page.locator('#next-course').waitFor({state:'visible'});
   await page.keyboard.up('ArrowRight');
   const goal=await page.evaluate(()=>JSON.parse(localStorage.getItem('rennen4m3:goals')).profiles[0][1]);
   assert.equal(goal.unlocked,cap===4?15:cap);
   assert.equal(goal.best.normal[5],38.42);
   await page.locator('#next-course').click();
   await page.getByRole('heading',{name:'6 · Schmetterlingswiese',exact:true}).waitFor();
   assert.deepEqual(errors,[]);
   console.log((offline?'Offline':'Online build')+' · 16 ordered courses, preserved times, Bachwiese → Meadow via next button');
   await context.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
