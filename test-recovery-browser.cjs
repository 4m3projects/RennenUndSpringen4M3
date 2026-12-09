/* Exercise the actual browser entry point, using ordinary local saved games. */
'use strict';
const assert=require('node:assert/strict');
const {chromium,devices}=require('playwright');
const {racer,courseTrack,validResume,BRIDGE_OPEN}=require('./race.js');
const origin=process.env.HAMSTER_TEST_URL||'http://127.0.0.1:8942';
(async()=>{
 const options=process.env.HAMSTER_CHROME?{executablePath:process.env.HAMSTER_CHROME,args:['--no-sandbox']}:{};
 const browser=await chromium.launch(options);
 try{
  for(const [kind,level,view,offline,lang] of [['eagle',11,'side',false,'de'],['cat',12,'3d',false,'de'],['water',4,'top',true,'de'],['water',4,'side',false,'en']]){
   const context=await browser.newContext({...devices['Pixel 7'],...(lang==='en'?{viewport:{width:480,height:320},reducedMotion:'reduce'}:{})});
   const p=racer('Flocke');
   const track=courseTrack(level,'short');
   if(kind==='eagle'){
    const [a,b,height]=track.ledges.find(([lo,hi])=>track.birds.some(([start,end])=>lo>=start&&hi<=end))||track.ledges[0];
    const x=(a+b)/2;
    Object.assign(p,{x,y:height,ledge:track.ledges.findIndex(r=>r[0]===a),eagle:0,eagleAim:x,eagleFrom:x-80,eagleTime:.56,eagleDir:1,elapsed:1});
   }else if(kind==='cat'){
    const [x]=track.cats[0];Object.assign(p,{x,cat:0,catAt:0,catSide:-1,catFrom:x-48,elapsed:1.02});
   }else Object.assign(p,{x:track.bridges[0][0]-18,elapsed:BRIDGE_OPEN+.67,...(lang==='en'?{waterFalls:1}:{})});
   const saved={v:1,mode:'solo',level,courseLength:'short',difficulty:'normal',elapsed:p.elapsed,players:[p]};
   assert.ok(validResume(saved));
   await context.addInitScript(({saved,view})=>{
    localStorage.setItem('rennen4m3:current',JSON.stringify(saved));
    localStorage.setItem('rennen4m3:view',JSON.stringify(view));
    // Record visible canvas text and the two effect paints without changing
    // motion, timing or the saved game.
    const cues=window.__rescueCues={text:[],ring:false,drops:false,darkDryDrops:false,beforeRing:[]};
    cues.audio={tone:0,texture:0};
    const audio=(window.AudioContext||window.webkitAudioContext)?.prototype;
    for(const [method,key] of [['createOscillator','tone'],['createBufferSource','texture']]){
     if(!audio?.[method])continue;
     const original=audio[method];
     audio[method]=function(...args){
      const node=original.apply(this,args),start=node.start.bind(node);
      node.start=(...times)=>{cues.audio[key]++;return start(...times);};
      return node;
     };
    }

    const draw=CanvasRenderingContext2D.prototype.fillText,stroke=CanvasRenderingContext2D.prototype.stroke;
    CanvasRenderingContext2D.prototype.fillText=function(t,...a){
     if(this.canvas.id==='scene'&&t!=='START'&&!cues.text.includes(t))cues.text.push(t);
     return draw.call(this,t,...a);
    };
    CanvasRenderingContext2D.prototype.stroke=function(...a){
     if(this.canvas.id==='scene'){
      if(this.strokeStyle==='#ff8051'&&!cues.ring){cues.ring=true;cues.beforeRing=[...cues.text];}
      if(this.strokeStyle==='#123b55'){
       cues.drops=true;
       if(this.fillStyle==='#1f6592'&&this.globalAlpha>=.85&&this.lineWidth>=.90)cues.darkDryDrops=true;
      }
     }
     return stroke.apply(this,a);
    };
   },{saved,view});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   await page.goto(origin+(offline?'/download':'')+'/hamsterrennen.html?lang='+lang);
   await page.locator('#resume').click();
   if(kind==='water'){
    if(lang==='de')await page.locator('#race-sound').click();
    await page.keyboard.press('ArrowRight');
   }
   await page.waitForFunction(({kind,lang})=>{
    const text=document.querySelector('#runners small')?.textContent||'';
    return kind==='water'?text.includes(lang==='en'?'Climbing back onto the bank':'Klettert zurück ans Ufer'):text.includes('bringt dich zurück zum Start');
   },{kind,lang});
   const max=kind==='water'?p.x:0;
   if(kind!=='water'){
    const line=kind==='eagle'?'Bitte greif nie von oben nach mir!':'Bitte halt Katzen von mir fern!';
    await page.waitForFunction(text=>{
     return window.__rescueCues.text.includes(text)&&document.querySelector('#runners small')?.textContent?.includes('Verschnauft am Start');
    },line);
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(3000);
    assert.ok((await page.locator('#runners small').innerText()).includes('Verschnauft am Start'));
    assert.equal(await page.locator('#progress').evaluate(el=>el.value),0,'the hamster still cannot move three seconds into the warning');
   }
   if(process.env.HAMSTER_RESCUE_IMAGES)await page.locator('#race-board').screenshot({path:'/tmp/ham61-'+kind+'-'+lang+'.png'});
   if(kind==='water'){
    await page.waitForFunction(lang=>document.querySelector('#runners small')?.textContent.includes(lang==='en'?'Shaking dry':'Schüttelt sich trocken'),lang);
    const cues=await page.evaluate(()=>window.__rescueCues);
    assert.ok(cues.ring&&cues.drops,'life ring and spray were painted');
    assert.ok(cues.darkDryDrops,'the drying spray has a solid, dark outline over the light bank');
    const help=lang==='en'?'Help, help!':'Hilfe, Hilfe!',paddle=lang==='en'?'I still can’t swim!':'Ich kann nicht schwimmen!';
    assert.deepEqual(cues.beforeRing.filter(t=>t===help||t===paddle),[help,paddle],'both distinct speech bubbles precede the ring');
    assert.ok(cues.text.includes(lang==='en'?'Please never put me in water!':'Bitte setz mich nie ins Wasser!'));
    if(lang==='de'){
     await page.waitForFunction(()=>window.__rescueCues.audio.tone>=16&&window.__rescueCues.audio.texture>=10);
     assert.equal(await page.locator('#race-sound').getAttribute('aria-pressed'),'true');
    }else assert.deepEqual(cues.audio,{tone:0,texture:0},'the scene stays quiet when sound is off');

    if(process.env.HAMSTER_RESCUE_IMAGES)await page.locator('#race-board').screenshot({path:'/tmp/ham61-drying-'+lang+'.png'});
   }
   await page.waitForFunction(max=>{
    const data=JSON.parse(localStorage.getItem('rennen4m3:current')),p=data?.players[0];
    return p&&p.effect===null&&p.caught===false&&p.x<=max&&p.elapsed>3;
   },max);
   assert.ok(await page.locator('#overlay').isHidden(),'recovery is not a result screen');
   await page.keyboard.down('ArrowRight');
   await page.waitForFunction(max=>document.querySelector('#progress').value>max,kind==='water'?(max-15)/track.finish:0);
   await page.keyboard.up('ArrowRight');
   assert.deepEqual(errors,[]);
   console.log(kind+' '+view+': resumes running without a loss'+(offline?' (offline)':''));
   await context.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1)});
