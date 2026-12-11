'use strict';
const {chromium}=require('playwright'),a=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 const url='file://'+path.join(__dirname,'download','tierrennen.html');
 try{
  for(const [w,h,mode,reduce,mute] of [[320,480,'trial',false,false],[480,320,'cpu',false,false],[950,650,'trial',true,true]]){
   const c=await b.newContext({viewport:{width:w,height:h},hasTouch:w<600,reducedMotion:reduce?'reduce':'no-preference',offline:true});
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await c.addInitScript(mode=>{
    Element.prototype.requestFullscreen=undefined;
    window.audioNodes=0;
    const native=window.AudioContext||window.webkitAudioContext;
    window.AudioContext=class extends native{
     createOscillator(){window.audioNodes++;return super.createOscillator();}
    };
    let rules,seen=new WeakSet();
    Object.defineProperty(window,'TierRace',{get:()=>rules,set(r){
     rules=r;const step=r.step,create=r.createGrid;
     r.createGrid=(...args)=>{
      const racers=create(...args),finish=racers[0].laps*r.total;
      racers.forEach((g,i)=>Object.assign(g,{s:finish-(i?0:4),time:i?8:10,done:!!i,speed:i?0:14}));
      return racers;
     };
     r.step=(g,dt,inp)=>{
      if(!seen.has(g)){seen.add(g);g.s=g.laps*r.total-4;g.speed=14;}
      return step(g,dt,inp);
     };
    }});
   },mode);
   await p.goto(url);await p.clock.install();
   a.equal(await p.evaluate(()=>audioNodes),0);
   if(mute){
    await p.locator('#settings').click();await p.locator('#raceSoundEnabled').uncheck();
    await p.locator('#close').click();await p.reload();await p.clock.install();
    await p.locator('#settings').click();a.equal(await p.locator('#raceSoundEnabled').isChecked(),false);
    await p.locator('#close').click();
   }
   await p.locator('#variant').selectOption(mode);
   await p.locator('#start').click();await p.clock.runFor(4170);
   a.equal(await p.locator('#result').isVisible(),true);
   const count=await p.locator('#tier-confetti i').count(),nodes=await p.evaluate(()=>audioNodes);
   if(mode==='trial'&&!reduce)a.equal(count,36);else a.equal(count,0);
   if(mute)a.equal(nodes,0);else a.ok(nodes>=5,'countdown + start + arrival create real oscillator nodes');
   if(process.env.TIER_SOUND_SHOT&&count)await p.screenshot({path:process.env.TIER_SOUND_SHOT});
   await p.clock.runFor(1400);a.equal(await p.locator('#tier-confetti i').count(),0);
   a.deepEqual(errors,[]);await c.close();
   console.log(w+'×'+h+': '+mode+', '+nodes+' audio nodes, '+count+' confetti particles');
  }
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exit(1);});
