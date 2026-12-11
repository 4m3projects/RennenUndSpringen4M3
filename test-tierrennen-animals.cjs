const {chromium}=require('playwright'),a=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
 const errors=[],url='file://'+path.join(__dirname,'download/tierrennen.html');
 let baseline;const frames=new Set(),looks=new Set();
 for(const [w,h] of [[320,480],[480,320],[1280,720]]){
  const c=await b.newContext({viewport:{width:w,height:h},hasTouch:w<1000});
  await c.addInitScript(()=>localStorage.setItem('rennen4m3:tierrennen:unlocked','7'));
  await c.addInitScript(()=>{let model;Object.defineProperty(window,'TierRace',{get:()=>model,set(r){model=r;const orig=r.step;let tick=0;window._tierTrace=[];r.step=(g,dt,input)=>{
   if(g.done)return orig(g,dt,input);
   orig(g,1/60,{gas:tick<280?1:0,steer:tick>80&&tick<130?-.35:0,jump:tick===160});
   tick++;if(tick===270)while(!g.done&&tick<4000){orig(g,1/60,{gas:tick<280?1:0});tick++;}
   if(tick<200||g.done)window._tierTrace.push([g.s,g.speed,g.lane,g.time,g.height,g.stars,g.done]);
  };}});});
  const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
  for(const id of w===1280?['fox','hare','dog','cat','wildcat','deer','boar']:['boar']){
   await p.goto(url);await p.clock.install();await p.locator('#animal').selectOption(id);
   if(w===480){await p.locator('#lang').selectOption('en');a.equal(await p.locator('#animal option:checked').textContent(),'Wild boar');}
   a.ok(await p.evaluate(()=>['animal','count','start'].every(id=>{const b=document.getElementById(id).getBoundingClientRect();return b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight&&b.height>=44;})));
   if(w!==1280){await p.reload();a.equal(await p.locator('#animal').inputValue(),id);continue;}
   looks.add(await p.locator('#animalPreview').evaluate(e=>e.toDataURL()));
   await p.locator('#start').click();await p.clock.runFor(6000);
   frames.add(await p.locator('#scene').evaluate(e=>e.toDataURL()));
   await p.clock.runFor(4500);await p.locator('#result').waitFor({timeout:1500});
   const trace=await p.evaluate(()=>_tierTrace);a.equal(trace.at(-1).at(-1),true);
   if(!baseline)baseline=trace;else a.deepEqual(trace,baseline);
   await p.locator('#menu').click();a.equal(await p.locator('#animal').inputValue(),id);
   console.log(id+' same race trace, selected animal retained');
  }
  await c.close();
 }
 a.equal(looks.size,7);a.equal(frames.size,7);a.deepEqual(errors,[]);console.log('7 distinct previews/race frames; 320×480 and 480×320 layout passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
