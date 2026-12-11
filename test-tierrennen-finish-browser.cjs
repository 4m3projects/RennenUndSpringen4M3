'use strict';
const {chromium}=require('playwright'),a=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const [w,h,reduce] of [[320,480,false],[1280,720,true]]){
   const c=await b.newContext({viewport:{width:w,height:h},reducedMotion:reduce?'reduce':'no-preference',offline:true});
   await c.addInitScript(()=>{
    Element.prototype.requestFullscreen=undefined;
    localStorage.setItem('rennen4m3:tierrennen:unlocked','9');
    localStorage.setItem('rennen4m3:tierrennen:course','"ridge"');
    let rules,scene,boot=false;
    Object.defineProperty(window,'TierRace',{get:()=>rules,set(r){
     rules=r;const step=r.step;
     r.step=(g,dt,input)=>{
      if(!boot){boot=true;g.s=g.laps*r.total-2.6;g.speed=17;}
      const v=step(g,dt,input);
      if(g.done)window.finishState={time:g.time,s:g.s,finish:g.laps*r.total};return v;
     };
    }});
    Object.defineProperty(window,'TierScene',{get:()=>scene,set(m){
     scene=m;const create=m.create;
     m.create=c=>{
      const draw=create(c);
      if(c.id!=='scene')return draw;
      const wrapped=(g,...args)=>{
       if(g.done)window.runnerView={s:g.s,speed:g.speed,covered:!document.getElementById('result').hidden};
       return draw(g,...args);
      };
      wrapped.preview=draw.preview;return wrapped;
     };
    }});
   });
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto('file://'+path.join(__dirname,'download','tierrennen.html'));await p.clock.install();
   await p.locator('#start').click();await p.clock.runFor(3450);
   const midpoint=await p.evaluate(()=>({real:finishState,view:runnerView}));
   a.equal(midpoint.real.s,midpoint.real.finish);
   if(reduce){
    a.equal(midpoint.view.s,midpoint.real.finish);a.equal(midpoint.view.covered,true);
   }else{
    a.ok(midpoint.view.s>midpoint.real.finish+1);a.ok(midpoint.view.speed>0);
    a.equal(midpoint.view.covered,false);
    if(process.env.TIER_FINISH_SHOT)await p.screenshot({path:process.env.TIER_FINISH_SHOT});
   }
   await p.clock.runFor(930);
   const end=await p.evaluate(()=>({real:finishState,view:runnerView}));
   a.deepEqual(midpoint.real,end.real);a.equal(end.view.covered,true);
   a.deepEqual(errors,[]);
   console.log(w+'×'+h+': finish time frozen at line'+(reduce?', reduced motion skips runout':', briefly runs on into the forest'));
   await c.close();
  }
 }finally{await b.close();}
})().catch(err=>{console.error(err);process.exit(1);});
