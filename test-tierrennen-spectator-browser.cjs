const {chromium}=require('playwright'),a=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 for(const [w,h] of [[320,480],[480,320],[950,650]]){
  const c=await b.newContext({viewport:{width:w,height:h},hasTouch:w<600});const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await c.addInitScript(()=>{
   let rules,scene;
   Object.defineProperty(window,'TierRace',{get:()=>rules,set(r){rules=r;const create=r.createGrid;r.createGrid=(...args)=>{
    const g=create(...args),finish=g[0].laps*r.total;
    [3,67,86,102].forEach((left,i)=>Object.assign(g[i],{s:finish-left,time:20,speed:17}));
    if(window._fixtureLast)g.slice(1).forEach((r,i)=>Object.assign(r,{done:true,s:finish,speed:0,time:16+i}));
    return g;
   };}});
   Object.defineProperty(window,'TierScene',{get:()=>scene,set(s){scene=s;const create=s.create;s.create=(...args)=>{
    const render=create(...args),wrapped=(g,...rest)=>{window._cameraRacer=g.id;return render(g,...rest);};wrapped.preview=render.preview;return wrapped;
   };}});
  });
  const url=process.env.TIER_TEST_ENTRY||'file://'+path.join(__dirname,'download/tierrennen.html');
  await p.goto(url);await p.clock.install();await p.locator('#variant').selectOption('cpu');
  await p.locator('#dockStart').click();await p.clock.runFor(3450);
  await p.locator('#result').waitFor();
  const result=p.locator('#resultText'),line=await result.innerText();a.match(line,/Platz 1\/4/);
  const target=p.locator('#standings li[data-index="2"]'),status=target.locator('.racerStatus');
  const left=async l=>Number((await l.innerText()).match(/(\d+) m/)[1]);
  const before=await left(status);await p.clock.runFor(600);a.ok(await left(status)<before);
  await target.locator('button').click();a.equal(await p.locator('#spectator').isVisible(),true);a.equal(await p.locator('#result').isHidden(),true);
  await p.clock.runFor(120);a.equal(await p.evaluate(()=>window._cameraRacer),2);
  a.match(await p.locator('#watchProgress').innerText(),/\d+ %.*\d+ m/);
  await p.locator('#watchTarget').selectOption('3');await p.clock.runFor(80);a.equal(await p.evaluate(()=>window._cameraRacer),3);
  await p.locator('#watchResults').click();a.equal(await result.innerText(),line);
  await p.locator('#standings li[data-index="3"] button').click();
  await p.clock.runFor(7500);a.equal(await p.locator('#spectator').isHidden(),true);a.equal(await p.locator('#result').isVisible(),true);
  a.match(await result.innerText(),/Platz 1\/4 · Alle im Ziel/);
  a.equal(await p.locator('#standings button:visible').count(),0);
  for(const time of await p.locator('#standings .racerStatus').allTextContents())a.match(time,/\d+:\d\d,\d\d/);
  await p.evaluate(()=>{window._fixtureLast=true;});await p.locator('#again').click();await p.clock.runFor(3580);
  a.match(await result.innerText(),/Platz 4\/4 · Alle im Ziel/);
  a.equal(await p.locator('#standings button:visible').count(),0);
  a.deepEqual(errors,[]);await c.close();console.log(w+'×'+h+': live progress, camera change, stable own result and automatic final return');
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
