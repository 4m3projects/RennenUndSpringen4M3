const {chromium}=require('playwright'),a=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 const errors=[];
 for(const [w,h] of [[320,480],[480,320],[950,650]]){
  const c=await b.newContext({viewport:{width:w,height:h},hasTouch:w<600});const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
  await c.addInitScript(()=>{let scene;Object.defineProperty(window,'TierScene',{set(v){scene=v;const base=v.create;v.create=(...a)=>{const d=base(...a),f=(...args)=>{window._tierVisible=(args[4]||[]).map(r=>[r.animal,!!r.ghost]);return d(...args);};f.preview=d.preview;return f;};},get:()=>scene});});
  const file=process.env.TIER_TEST_ENTRY||'file://'+path.join(__dirname,'download/tierrennen.html');
  await p.addInitScript(()=>localStorage.setItem('rennen4m3:tierrennen:unlocked','7'));await p.goto(file);await p.clock.install();
  await p.locator('#animal').selectOption('hare');await p.locator('#count').selectOption('1');
  await p.locator('#variant').selectOption('trial');a.match(await p.locator('#bestInfo').innerText(),/Geist/);
  if(w!==950){
   await p.locator('#variant').selectOption('cpu');await p.locator('#dockStart').click();
   await p.clock.runFor(4500);a.equal(await p.locator('#place').isVisible(),true);a.match(await p.locator('#place').innerText(),/[1-4]\/4/);
   await c.close();continue;
  }
  await p.locator('#start').click();await p.clock.runFor(3050);await p.keyboard.down('ArrowUp');await p.clock.runFor(22200);await p.keyboard.up('ArrowUp');
  await p.locator('#result').waitFor({timeout:2000});a.match(await p.locator('#resultText').innerText(),/Neue Bestfahrt gespeichert/);
  const old=await p.evaluate(()=>TierGhost.load(localStorage,1));
  a.equal(old.animal,'hare');a.equal(typeof old.time,'number');
  await p.reload();await p.clock.install();await p.locator('#animal').selectOption('boar');
  a.match(await p.locator('#bestInfo').innerText(),/Geist: Hase/);
  await p.locator('#start').click();await p.clock.runFor(3850);
  a.deepEqual(await p.evaluate(()=>window._tierVisible),[['hare',true]]);
  await p.reload();await p.clock.install();
  await p.locator('#variant').selectOption('cpu');await p.locator('#start').click();await p.clock.runFor(3050);
  await p.keyboard.down('ArrowUp');await p.clock.runFor(26000);await p.keyboard.up('ArrowUp');
  await p.locator('#result').waitFor({timeout:3000});a.match(await p.locator('#resultText').innerText(),/Platz [1-4]\/4/);
  a.equal(await p.locator('#standings li').count(),4);a.match(await p.locator('#standings').innerText(),/Wildschwein \(Du\)/);
  a.equal(await p.evaluate(()=>TierGhost.load(localStorage,1).time),old.time);
  await c.close();
 }
 a.deepEqual(errors,[]);console.log('mobile two orientations, TT record/reload/species, CPU result and separate storage passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
