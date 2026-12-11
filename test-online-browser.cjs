/* Run against a local static build; no API request reaches the internet. */
'use strict';
const assert=require('node:assert/strict');
const {chromium,devices}=require('playwright');
const origin=process.env.HAMSTER_TEST_URL||'http://127.0.0.1:8942';
const pageUrl=origin+'/hamsterrennen.html?online-test=1';
const remote='https://api.game4m3.net/';
const gameId='1200000042',joinKey='a'.repeat(64),watchKey='b'.repeat(64),seats=[],messages=[],calls=[];
let count=0,planned=0,deleted=false,failNext=false,snapshot=null,startedEarly=false;
let holdHostPoll=false,releaseHostPoll=null,blockRepeat=false,blockedRepeats=0;
const fast=process.env.HAMSTER_TEST_LIVE==='1', liveSamples=new Map();
const hostOnly=process.env.HAMSTER_TEST_SERIES==='1',firstCourse=hostOnly?15:0;
const oldRoomActive=process.env.HAMSTER_TEST_SAVED_ACTIVE==='1';let oldAbortAttempts=0;
const offlineWithdrawal=process.env.HAMSTER_TEST_OFFLINE_LEAVE==='1';let blockWithdrawal=false,blockedWithdrawals=0;
async function intercepted(route){
 const req=route.request();
 if(req.method()==='GET')return route.fulfill({json:fast?{ok:true,live:true}:{ok:true},headers:{'access-control-allow-origin':'*'}});
 const data=req.postDataJSON();calls.push(data);
 if(data.gameId==='1000000123'){
  let status=404,json={error:'game_or_access_unknown'};
  if(oldRoomActive&&data.action==='poll'){
   status=200;json={gameId:data.gameId,playerId:1,players:2,joined:1,ready:false,expiresAt:2000000000,nextClientSeq:1,messages:[]};
  }
  if(oldRoomActive&&data.action==='abort'){
   assert.equal(req.headers()['x-game4m3-token'],'f'.repeat(64));
   if(++oldAbortAttempts===1){status=503;json={error:'network_error'};}
   else{status=200;json={deleted:true};}
  }
  return route.fulfill({status,json,headers:{'access-control-allow-origin':'*'}});
 }
 if(holdHostPoll&&data.action==='poll'&&req.headers()['x-game4m3-token']==='1'.repeat(64)){
  holdHostPoll=false;await new Promise(r=>{releaseHostPoll=r;});releaseHostPoll=null;
 }
 await mock(req,data,route);
}
async function mock(req,data,route){
 assert.equal(req.method(),'POST');
 const p=seats.find(s=>s.token===req.headers()['x-game4m3-token']);
 if(blockWithdrawal&&p?.playerId===2&&data.action==='send'&&data.data.startsWith('h1:["f"')){
  blockedWithdrawals++;
  return route.fulfill({status:503,json:{error:'network_error'},headers:{'access-control-allow-origin':'*'}});
 }
 if(blockRepeat&&p?.playerId===1&&data.action==='send'&&data.data.startsWith('h1:["r",2,["s"')){
  blockedRepeats++;
  return route.fulfill({status:503,json:{error:'network_error'},headers:{'access-control-allow-origin':'*'}});
 }
 let body={},status=200;
 const info=()=>({gameId,ready:seats.length===count,joined:seats.length,players:count,planned,startedEarly,expiresAt:2000000000});
 if(deleted){body={error:'game_or_access_unknown'};status=404;}
 else if(data.action==='create'||data.action==='join'){
  if(data.action==='create')planned=count=data.players;
  else assert.deepEqual(data,{action:'join',gameId,joinKey});
  if(seats.length>=count)return route.fulfill({status:404,json:{error:'game_or_access_unknown'},headers:{'access-control-allow-origin':'*'}});
  const playerId=seats.length+1,token=String(playerId).repeat(64);
  seats.push({playerId,token,seq:1,ack:0});
  body={...info(),playerId,token,...(playerId===1?{joinKey,watchKey}:{})};
 }else if(data.action==='watch'){
  assert.equal(p,undefined);assert.deepEqual(data,{action:'watch',gameId,watchKey,after:0});
  body={...info(),spectator:true,snapshot,messages:messages.slice(-16).map(({id,from,data})=>({id,from,data})),next:messages.length,behind:false};
 }else{
  assert.ok(p);assert.equal(data.gameId,gameId);
  if(data.action==='start'){
   assert.equal(p.playerId,1);assert.equal(seats.length,3);
   count=seats.length;startedEarly=count<planned;body=info();
  }else if(data.action==='snapshot'){
   assert.equal(p.playerId,1);assert.match(data.data,/^G4W1:/);assert.ok(data.through<=messages.length);
   snapshot={data:data.data,through:data.through};body={through:data.through};
  }else if(data.action==='live'){
   assert.equal(fast,true);assert.equal(seats.length,count);assert.equal(data.clientSeq,undefined);
   assert.match(data.data,/^HML1:/);assert.ok(Buffer.byteLength(data.data)<=512);
   liveSamples.set(p.playerId,{data:data.data,at:Date.now()});
   body={playerId:p.playerId,stored:true,live:[...liveSamples].filter(([id])=>id!==p.playerId)
    .map(([from,v])=>({from,data:v.data,age:Date.now()-v.at}))};
  }else if(data.action==='poll'){
   body={...info(),playerId:p.playerId,nextClientSeq:p.seq,messages:messages.filter(m=>m.from!==p.playerId&&m.id>p.ack).slice(0,16).map(({id,from,data})=>({id,from,data}))};
  }else if(data.action==='ack'){
   p.ack=data.through;body={through:p.ack};
  }else if(data.action==='send'){
   assert.equal(info().ready,true);
   let m=messages.find(m=>m.from===p.playerId&&m.seq===data.clientSeq);let duplicate=!!m;
   if(m)assert.equal(m.data,data.data);
   else{assert.equal(p.seq++,data.clientSeq);m={id:messages.length+1,from:p.playerId,seq:data.clientSeq,data:data.data};messages.push(m);}
   body={messageId:m.id,duplicate};
   if(failNext){failNext=false;return route.abort();}
  }else if(data.action==='finish'||data.action==='abort'){assert.equal(p.playerId,1);deleted=true;body={deleted:true};}
  else throw Error('unexpected action');
 }
 await route.fulfill({status,json:body,headers:{'access-control-allow-origin':'*'}});
}
async function wait(pred,label,ms=35000){
 const stop=Date.now()+ms;while(Date.now()<stop){if(await pred())return;await new Promise(r=>setTimeout(r,150));}
 throw Error('Timed out: '+label);
}
(async()=>{
 const options=process.env.HAMSTER_CHROME?{executablePath:process.env.HAMSTER_CHROME,args:['--no-sandbox']}:{};
 const b=await chromium.launch(options);
 try{
 const errors=[];
 const hostContext=await b.newContext({viewport:{width:1366,height:768},permissions:['clipboard-read','clipboard-write']});
 const guestContext=await b.newContext({...devices['Pixel 7']});
 const thirdContext=await b.newContext({viewport:{width:1024,height:768}});
 const watchContext=await b.newContext({...devices['Pixel 7']});
 for(const c of [hostContext,guestContext,thirdContext,watchContext]){
  await c.route(remote,intercepted);
  if(process.env.HAMSTER_TEST_SERIES==='1')await c.route('**/race.js?*',async r=>{
   const response=await r.fetch(),js=await response.text();
   const anchor="translate();requestAnimationFrame(frame);\n}";
   assert.ok(js.includes(anchor));
   await r.fulfill({response,body:js.replace(anchor,anchor.replace('\n}',"\nwindow.__seriesTest={finishForSeries:(out=false)=>{const p=players[0];if(out){p.caught=true;p.failedAt=p.x;}else{p.x=TRACK.finish;p.finished=p.elapsed;}},running:i=>!players[0]?.caught&&players[0]?.finished===null&&level===i};\n}"))});
  });

  await c.route('**/spiele-assets/figuren/katalog.json',r=>r.fulfill({json:{andy:{file:'andy.webp'},kai:{file:'kai.webp'}}}));
  await c.route('**/spiele-assets/figuren/*.webp',r=>r.fulfill({status:404}));
 }
 await hostContext.addInitScript(()=>{
  localStorage.setItem('4m3-player-profile-v1',JSON.stringify({name:'Test Host',figure:'andy'}));
  localStorage.setItem('rennen4m3:goals',JSON.stringify({v:1,rosterVersion:2,profiles:[['test host',{unlocked:7,best:{}}],['@local',{unlocked:7,best:{}}]]}));
  sessionStorage.setItem('4m3-game4m3-hamsterrennen-v2-v1',JSON.stringify({
   version:1,gameId:'1000000123',token:'f'.repeat(64),playerId:1,clientSeq:1,receivedThrough:0,pending:null
  }));
 });
 await guestContext.addInitScript(()=>{
  localStorage.setItem('4m3-player-profile-v1',JSON.stringify({name:'Test Gast',figure:'kai'}));
  localStorage.setItem('rennen4m3:goals',JSON.stringify({v:1,rosterVersion:2,profiles:[['test gast',{unlocked:2,best:{}}],['@local',{unlocked:2,best:{}}]]}));
 });
 await thirdContext.addInitScript(()=>localStorage.setItem('rennen4m3:goals',JSON.stringify({v:1,rosterVersion:2,profiles:[['@local',{unlocked:5,best:{}}]]})));
 const h=await hostContext.newPage(),g=await guestContext.newPage(),j=await thirdContext.newPage(),w=await watchContext.newPage();
 for(const p of [h,g,j,w])p.on('pageerror',e=>errors.push(String(e)));
 await h.goto(pageUrl);assert.equal(calls.length,0);
 await h.selectOption('#mode','online');
 if(hostOnly){
  assert.ok(await h.locator('#course option[value="8"]').evaluate(o=>o.disabled),'host may not choose a locked course');
  await h.selectOption('#course',String(firstCourse));
 }
 await h.locator('#setup-form button[type=submit]').click();
 assert.equal(calls.length,0);await h.locator('#online-seats').selectOption('4');
 await h.locator('#online-name').fill('Test Host');
 const oldCard=h.locator('#online-saved-room');
 assert.ok(await oldCard.isVisible(),'saved race choices shown before requesting a new room');
 assert.ok((await oldCard.boundingBox()).y<150);
 assert.equal(calls.length,0);
 await h.locator('#online-connect').click();
 if(oldRoomActive){
  await h.getByText('In diesem Tab ist schon ein Raum gespeichert.',{exact:false}).waitFor();
  await h.locator('#online-replace').click();
  assert.ok(await h.getByText('Das alte Rennen wird für alle Mitspielenden beendet.').isVisible());
  await oldCard.getByRole('button',{name:'Zurück',exact:true}).click();
  assert.equal(calls.filter(c=>c.action==='abort').length,0,'cancel leaves the old race intact');
  await h.locator('#online-replace').click();
  await h.locator('#online-replace-confirm').click();
  await h.getByText('Der alte Raum wurde nicht bestätigt geschlossen.',{exact:false}).waitFor();
  assert.equal(calls.filter(c=>c.action==='create').length,0,'do not replace if closing failed');
  await h.locator('#online-replace-confirm').click();
 }
 const il=h.locator('#modal input[readonly]');await il.waitFor();const link=await il.inputValue();
 assert.deepEqual(calls.slice(0,oldRoomActive?4:2).map(d=>d.action),oldRoomActive?['poll','abort','abort','create']:['poll','create']);
 const published=new URL(link),hash=published.hash;assert.match(hash,/#hamster-online=/);
 const marker=await h.locator('script[src^="race.js?"]').getAttribute('src');
 assert.equal(published.searchParams.get('v'),new URL(marker,origin).searchParams.get('v'));
 await h.getByRole('button',{name:'Einladung kopieren',exact:true}).click();
 assert.equal(await h.evaluate(()=>navigator.clipboard.readText()),link);
 const qrToggle=h.locator('button[aria-controls=online-invite-qr]');
 assert.equal(await qrToggle.innerText(),'Einladung als QR-Code zeigen');
 const qr=h.getByRole('img',{name:'Beitritts-QR-Code für dieses Online-Rennen'});
 assert.equal(await qr.count(),0,'only generate the QR when the host requests it');
 let scanned=link;
 await qrToggle.click();
 assert.ok(await qr.isVisible());
 assert.equal(await qrToggle.getAttribute('aria-expanded'),'true');
 const matrix=require('./online/qr-code.js').matrix(link);
 const path=matrix.flatMap((row,y)=>Array.from(row,(v,x)=>v?'M'+(x+4)+' '+(y+4)+'h1v1h-1z':'')).join('');
 assert.equal(await qr.locator('path').getAttribute('d'),path,'QR encodes exactly the player invitation, not the spectator link');
 for(const [width,height,file] of [[1366,768,'desktop'],[320,480,'portrait'],[480,320,'landscape']]){
  await h.setViewportSize({width,height});
  const box=await qr.boundingBox();
  assert.ok(box.width>=140&&box.x>=0&&box.x+box.width<=width&&box.y>=0&&box.y+box.height<=height,'entire QR fits '+file+' '+JSON.stringify(box));
  if(process.env.HAMSTER_QR_TEST_PNG){
   const png=process.env.HAMSTER_QR_TEST_PNG+'/'+file+'.png';
   await qr.screenshot({path:png});
   const decoded=require('node:child_process').execFileSync('python',['-c','from PIL import Image; import sys, zxingcpp; r=zxingcpp.read_barcode(Image.open(sys.argv[1])); print(r.text if r else "")',png],{encoding:'utf8'}).trim();
   assert.equal(decoded,link,'an independent decoder reads this rendered QR on '+file);
   scanned=decoded;
  }
 }
 await h.setViewportSize({width:1366,height:768});
 await qrToggle.click();
 assert.equal(await qrToggle.getAttribute('aria-expanded'),'false');
 assert.equal(await qr.isVisible(),false);
 // A guest may already have the old HTML cached at v=68. Send the actual
 // versioned invite path into that same context and confirm it bypasses it.
 let staleHits=0;
 await guestContext.route('**/hamsterrennen.html?v=68',async route=>{
  staleHits++;
  const old=process.env.HAMSTER_TEST_LEGACY_ENTRY;
  if(!old)await route.fulfill({contentType:'text/html',body:'<!doctype html><title>Old v68 shell</title>'});
  else await route.fulfill({contentType:'text/html',path:old});
 });
 await g.goto(origin+'/hamsterrennen.html?v=68');
 const scannedUrl=new URL(scanned);
 await g.goto(origin+'/hamsterrennen.html'+scannedUrl.search+scannedUrl.hash);
 assert.equal(staleHits,1,'copied invitation bypasses the stale shell identifier');
 assert.ok(!new URL(g.url()).hash);assert.equal(calls.filter(c=>c.action==='join').length,0);
 if(process.env.HAMSTER_TEST_SERIES==='1'){
  const high=JSON.parse(Buffer.from(hash.split('=')[1],'base64url').toString('utf8'));high[4][0]=9;high[4][1]=3;
  const lockedPage=await guestContext.newPage();
  await lockedPage.goto(origin+'/hamsterrennen.html?online-test=1#hamster-online='+Buffer.from(JSON.stringify(high)).toString('base64url'));
  await lockedPage.getByText('Diese Strecke hast du noch nicht freigeschaltet.',{exact:false}).waitFor();
  assert.ok(await lockedPage.locator('#online-connect').isDisabled());
  assert.equal(calls.filter(c=>c.action==='join').length,0,'old rooms still use their original restriction');
  await lockedPage.close();
  assert.ok(await g.locator('#online-connect').isEnabled(),'guest may join the new invitation despite local progression');
 }

 const start=h.getByRole('button',{name:'Jetzt starten',exact:true});
 const spectators=h.getByRole('button',{name:'Zuschauen erlauben',exact:true});
 await spectators.click();await h.getByRole('button',{name:'Zuschauerlink erzeugen'}).click();
 const watchUrl=new URL(await h.locator('#modal input[readonly]').inputValue());
 assert.match(watchUrl.hash,/#hamster-watch=/);assert.ok(!watchUrl.href.includes(joinKey));
 assert.ok(await h.getByRole('img',{name:'QR-Code'}).isVisible());
 await w.goto(origin+'/zuschauen.html?lang=en'+watchUrl.hash);
 assert.equal(new URL(w.url()).hash,'');assert.equal(calls.filter(c=>c.action==='watch').length,0);
 await w.getByRole('button',{name:'Watch now'}).click();
 await wait(async()=>/Waiting for the race/.test(await w.locator('#watch-status').innerText()),'spectator waits without joining lobby');
 await h.getByRole('button',{name:'Zurück',exact:true}).click();
 await g.locator('#online-name').fill('Test Gast');failNext=true;await g.locator('#online-connect').click();
 await j.goto(origin+'/hamsterrennen.html?online-test=1'+hash);
 await j.locator('#online-name').fill('Third Runner');await j.locator('#online-connect').click();
 await wait(async()=>await start.isEnabled()&&/3 \/ 4/.test(await h.locator('#modal [role=status]').innerText()),'three guests in four-seat lobby');
 assert.equal(calls.filter(c=>c.action==='send').length,0);

 await g.reload();await g.locator('#online-resume').click();
 const before=calls.filter(c=>c.action==='join').length;await g.waitForTimeout(100);assert.equal(calls.filter(c=>c.action==='join').length,before);
 await g.locator('#online-connect').click();
 holdHostPoll=true;
 await wait(()=>!!releaseHostPoll,'one host poll is in flight');
 await start.click();
 assert.equal(calls.filter(c=>c.action==='start').length,0,'start waits for in-flight poll');
 assert.ok(await start.isDisabled(),'one queued start, no duplicate clicks');
 releaseHostPoll();
 await wait(async()=>await h.locator('#game').isVisible()&&await g.locator('#game').isVisible()&&await j.locator('#game').isVisible(),'all three start');
 assert.equal(calls.filter(c=>c.action==='start').length,1);
 assert.equal(seats.length,3);
 await wait(async()=>await w.locator('#watch-rows li').count()===3,'watcher gets three anonymous runners');
 assert.doesNotMatch(await w.locator('main').innerText(),/Test Gast|Test Host|Third Runner/);
 await wait(async()=>await h.locator('#overlay').isHidden()&&await g.locator('#overlay').isHidden(),'both countdowns finish');
 // The standings and the active-racer status must not cover each other in
 // the mobile landscape view with the in-board joystick.
 await wait(async()=>await g.locator('#race-compare > span').count()===3,'three entries on mobile standings');
 for(const [width,height] of [[760,306],[480,320]]){
  await g.setViewportSize({width,height});
  const rect=async selector=>g.locator(selector).boundingBox();
  const ranking=await rect('#race-compare'), status=await rect('#runners'), stick=await rect('#thumbstick');
  assert.ok(ranking && status && stick);
  assert.ok(ranking.y+ranking.height<=status.y,'standings clear race status');
  assert.ok(ranking.x+ranking.width<=stick.x,'standings clear joystick');
  assert.ok(status.x+status.width<=stick.x,'race status clears joystick');
  assert.equal(await g.locator('#race-compare > span').count(),3);
 }
 if(process.env.HAMSTER_TEST_SMALL_HUD==='1'){
  await g.locator('#views [data-view="3d"]').tap();
  for(const [width,height] of [[250,410],[280,420],[320,480],[390,635]]){
   await g.setViewportSize({width,height});
   await g.waitForFunction(()=>!document.getElementById('duel-spectator').hidden);
   const layout=await g.evaluate(()=>{
    const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,w:r.width,h:r.height};};
    const byId=id=>rect(document.getElementById(id));
    const actions=[...document.querySelectorAll('.race-tools>.icon:not([hidden]),#compact-view,#views button')].map(rect).filter(r=>r.w>0);
    return {scene:byId('scene'),stick:byId('thumbstick'),timing:byId('clock'),network:byId('online-race-status'),camera:byId('camera-pad'),
     reset:byId('camera-reset'),rank:byId('race-compare'),opponents:byId('duel-spectator'),runners:byId('runners'),actions,scroll:document.documentElement.scrollWidth};
   });
   const {scene,stick,timing,network,camera,reset,rank,opponents,runners,actions,scroll}=layout;
   const overlap=(a,b)=>a.x<b.right-.25&&a.right>b.x+.25&&a.y<b.bottom-.25&&a.bottom>b.y+.25;
   assert.ok(scene.h>=126&&scroll<=width,'clear scene '+JSON.stringify(layout));
   assert.ok(actions.every(a=>a.h>=44&&a.w>=44&&a.x>=0&&a.right<=width&&!overlap(a,timing)&&!overlap(a,network)),'clock and connection never under icon '+width);
   assert.ok([stick,camera,reset].every(a=>a.h>=44&&a.w>=44&&a.y>=scene.bottom-.5&&a.right<=width),'controls below scene '+JSON.stringify(layout));
   assert.ok(opponents.h>=40&&runners.bottom<=height,'opponent and status fit '+width);
   assert.ok(![stick,camera,reset].some(a=>overlap(a,rank)),'ranking does not cover controls '+width);
   const d=await g.context().newCDPSession(g);
   const touch=(type,points)=>d.send('Input.dispatchTouchEvent',{type,touchPoints:points});
   await touch('touchStart',[{x:Math.floor(stick.right-9),y:Math.round((stick.y+stick.bottom)/2),id:1}]);
   assert.equal(await g.locator('#thumbstick').getAttribute('data-direction'),'right');
   await touch('touchEnd',[]);await d.detach();
   if(process.env.HAMSTER_SMALL_SHOT&&width===250)await g.screenshot({path:process.env.HAMSTER_SMALL_SHOT});
  }
  await g.setViewportSize({width:250,height:410});
  const toggle=g.locator('#compact-replay'), replay=g.locator('#replay-scene');
  assert.equal(await replay.isVisible(),false);
  await toggle.tap();assert.ok(await replay.isVisible());
  await toggle.tap();assert.equal(await replay.isVisible(),false);
  await g.locator('#compact-view').selectOption('top');
  assert.equal(await g.locator('#game').getAttribute('data-view'),'top');
  await g.locator('#touch-toggle').tap();
  assert.ok(await g.locator('[data-drive=right]').first().isVisible(),'arrow buttons remain available');
  await g.locator('#touch-toggle').tap();
  await g.locator('#compact-view').selectOption('side');
 }
 await g.setViewportSize(devices['Pixel 7'].viewport);
 for(const p of [h,g])await p.keyboard.down('ArrowRight');
 await wait(async()=>Number(await h.locator('#progress').evaluate(n=>n.value))>.10,'host moves');
 await wait(async()=>Number(await g.locator('#progress').evaluate(n=>n.value))>.10,'mobile guest moves');
 if(fast){
  await wait(async()=>[1,2,3].every(id=>liveSamples.has(id)),'encrypted fast samples from all real participants');
  for(const p of [h,g,j])await wait(async()=>/Schneller Serverkanal/.test(await p.locator('#online-race-status').innerText()),'fast status');
  assert.ok(calls.filter(c=>c.action==='live').length>=3);
 }else{
  await wait(async()=>messages.some(m=>m.from===1&&m.data.startsWith('h1:["p"'))&&messages.some(m=>m.from===2&&m.data.startsWith('h1:["p"')),'progress from both');
 }
 for(const p of [j,g,h]){await p.keyboard.up('ArrowRight');if(process.env.HAMSTER_TEST_SERIES!=='1')await p.keyboard.press('Escape').catch(()=>{});}
 if(process.env.HAMSTER_TEST_SERIES==='1'){
  // Finish without replaying the long obstacle loop each round. The browser
  // still sends the ordinary end-of-lap messages to the mock.
  const crossFinish=async(out=false)=>{
   for(const p of [h,g,j]){
    await p.evaluate(knockedOut=>window.__seriesTest.finishForSeries(knockedOut),out&&p===g);
   }
   await wait(async()=>await h.locator('#again').isVisible(),'host gets rematch controls');
  };
  await crossFinish(true);
  assert.match(await h.locator('#overlay-text').innerText(),/Runde 1/);
  assert.match(await g.locator('#duel-rank-list').innerText(),/Ausgeschieden/);
  assert.match(await g.locator('#finish-detail').innerText(),/noch im Online-Raum/);
  assert.equal(await g.locator('#again').isHidden(),true);
  assert.equal(deleted,false);
  await g.locator('#finish-exit').click();
  await g.getByRole('button',{name:'Im Raum bleiben'}).click();
  assert.equal(messages.some(m=>m.from===2&&m.data==='h1:["l"]'),false);
  blockRepeat=true;
  await h.locator('#again').click();
  await wait(()=>blockedRepeats>0,'first repeat dispatch reaches the relay and is unavailable');
  await wait(async()=>/erneut gesendet/.test(await h.locator('#finish-detail').innerText()),'host reports retry, not a local-only countdown');
  assert.match(await h.locator('#overlay-text').innerText(),/Runde 1/);
  assert.match(await g.locator('#overlay-text').innerText(),/Runde 1/);
  blockRepeat=false;
  await wait(async()=>await g.evaluate(id=>window.__seriesTest.running(id),firstCourse),'same-course restart');
  await wait(async()=>await h.locator('#overlay').isHidden()&&await g.locator('#overlay').isHidden()&&await j.locator('#overlay').isHidden(),'round 2 countdown');
  await crossFinish();
  assert.match(await h.locator('#overlay-text').innerText(),/Runde 2/);
  await h.locator('#next-course').click();
  assert.deepEqual(await h.locator('#online-next-level option').evaluateAll(options=>options.map(o=>o.value)),['0','1','2','3','4','15','5','6','7']);
  await h.locator('#online-next-level').selectOption('7');
  await h.locator('#dialog').getByRole('button',{name:'Rennen starten',exact:true}).click();
  await wait(async()=>await g.evaluate(()=>window.__seriesTest.running(7))&&await j.evaluate(()=>window.__seriesTest.running(7)),'all guests get changed level');
  assert.ok(!messages.some(m=>m.data.startsWith('h1:["u"')),'guests do not share their progression');
  assert.equal(calls.filter(c=>c.action==='create').length,1);
  assert.equal(calls.filter(c=>c.action==='join').length,2);
  assert.equal(calls.filter(c=>c.action==='start').length,1);
  assert.ok(await g.locator('#game').evaluate(el=>el.hasAttribute('data-race-focus')));
  await wait(async()=>await h.locator('#overlay').isHidden()&&await g.locator('#overlay').isHidden()&&await j.locator('#overlay').isHidden(),'round 3 countdown');
  await crossFinish();
  await h.locator('#finish-exit').click();
  await h.getByRole('button',{name:'Jetzt bestätigen'}).click();
  await wait(()=>deleted,'host confirms closing after round 3');
  assert.deepEqual(errors,[]);
  console.log('Three successive rounds on desktop and Pixel: same course, different course, same room, explicit cleanup.');
  return;
 }
 // Use the ordinary finish/withdraw protocol: guest withdraws, host runs the course.
 blockWithdrawal=offlineWithdrawal;
 for(const p of [g,j]){
  if(!await p.getByRole('button',{name:'Jetzt bestätigen'}).isVisible()){
   if(await p.locator('#dialog').isVisible())await p.locator('#close').click();
   await p.locator('#race-exit').click();
  }
  await p.getByRole('button',{name:'Jetzt bestätigen'}).click();
 }
 if(offlineWithdrawal){
  await wait(()=>blockedWithdrawals>0,'guest result could not be sent over the network');
  const menu=g.locator('#finish-exit');await menu.waitFor();
  assert.match(await g.locator('#finish-detail').textContent(),/offenem Tab/);
  await menu.click();await g.locator('#setup').waitFor();
  assert.ok(await g.locator('#game').isHidden());
  assert.equal(messages.some(m=>m.from===2&&m.data.startsWith('h1:["f"')),false);
  blockWithdrawal=false;
 }
 await wait(()=>[2,3].every(seat=>messages.some(m=>m.from===seat&&m.data.startsWith('h1:["f"'))),'both withdrawals submitted');
 if(await h.locator('#dialog').isVisible())await h.locator('#close').click();
 await h.keyboard.down('ArrowRight');
 for(let i=0;i<32&&!messages.some(m=>m.from===1&&m.data.startsWith('h1:["f"'));i++){
  await h.keyboard.press('ArrowUp');await h.keyboard.press('ArrowDown');await h.waitForTimeout(300);
 }
 await h.keyboard.up('ArrowRight');
 await wait(()=>messages.some(m=>m.from===1&&m.data.startsWith('h1:["f"')),'host submits finish');
 await wait(()=>deleted,'host deletes room after guest receipt');
 await wait(async()=>await h.locator('#duel-rank-list li').count()===3&&(offlineWithdrawal||await g.locator('#duel-rank-list li').count()===3)&&await j.locator('#duel-rank-list li').count()===3,'results survive room cleanup');
 assert.equal(await h.locator('#duel-rank-list li').filter({hasText:'Test Gast'}).count(),1);
 if(offlineWithdrawal){
  assert.ok(await g.locator('#setup').isVisible(),'retry does not reopen the withdrawn race');
  assert.ok(await g.locator('#dialog').isHidden(),'room closure does not interrupt the menu');
 }
 assert.doesNotMatch(JSON.stringify(calls),/Test Host|Test Gast|Third Runner|andy|kai/);
 assert.equal(messages.filter(m=>m.data.startsWith('H4P1:')).length,3);
 assert.ok(messages.every(m=>/^H4P1:|^h1:/.test(m.data)));
 assert.equal((await w.getByRole('button',{name:/start|join|race/i}).count()),0);
 await wait(async()=>/no longer available/.test(await w.locator('#watch-status').innerText()),'spectator sees closure');
 const offline=await watchContext.newPage();await offline.goto(origin+'/download/hamsterrennen.html');
 assert.equal(await offline.locator('#online-option').isHidden(),true);
 assert.equal(await offline.locator('script[src*=spectator]').count(),0);
 assert.deepEqual(errors,[]);
 console.log('Desktop + Pixel: three of four, opt-in, separate QR/link, anonymous spectator update, encrypted profiles, retry, resume, progress, finish and offline checked.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});
