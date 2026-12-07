/* Run against a local static build; no API request reaches the internet. */
'use strict';
const assert=require('node:assert/strict');
const {chromium,devices}=require('playwright');
const origin=process.env.HAMSTER_TEST_URL||'http://127.0.0.1:8942';
const pageUrl=origin+'/hamsterrennen.html?online-test=1';
const remote='https://api.game4m3.net/';
const gameId='1200000042',joinKey='a'.repeat(64),seats=[],messages=[],calls=[];
let count=0,deleted=false,failNext=false;
async function intercepted(route){
 const req=route.request(),data=req.postDataJSON();calls.push(data);
 assert.equal(req.method(),'POST');
 const p=seats.find(s=>s.token===req.headers()['x-game4m3-token']);
 let body={},status=200;
 const info=()=>({gameId,ready:seats.length===count,joined:seats.length,expiresAt:2000000000});
 if(deleted){body={error:'game_or_access_unknown'};status=404;}
 else if(data.action==='create'||data.action==='join'){
  if(data.action==='create')count=data.players;
  else assert.deepEqual(data,{action:'join',gameId,joinKey});
  const playerId=seats.length+1,token=String(playerId).repeat(64);
  seats.push({playerId,token,seq:1,ack:0});
  body={...info(),playerId,token,...(playerId===1?{joinKey}:{})};
 }else{
  assert.ok(p);assert.equal(data.gameId,gameId);
  if(data.action==='poll'){
   body={...info(),playerId:p.playerId,nextClientSeq:p.seq,messages:messages.filter(m=>m.from!==p.playerId&&m.id>p.ack).slice(0,16).map(({id,from,data})=>({id,from,data}))};
  }else if(data.action==='ack'){
   p.ack=data.through;body={through:p.ack};
  }else if(data.action==='send'){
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
 for(const c of [hostContext,guestContext]){
  await c.route(remote,intercepted);
  await c.route('**/spiele-assets/figuren/katalog.json',r=>r.fulfill({json:{andy:{file:'andy.webp'},kai:{file:'kai.webp'}}}));
  await c.route('**/spiele-assets/figuren/*.webp',r=>r.fulfill({status:404}));
 }
 await hostContext.addInitScript(()=>localStorage.setItem('4m3-player-profile-v1',JSON.stringify({name:'Test Host',figure:'andy'})));
 await guestContext.addInitScript(()=>localStorage.setItem('4m3-player-profile-v1',JSON.stringify({name:'Test Gast',figure:'kai'})));
 const h=await hostContext.newPage(),g=await guestContext.newPage();
 for(const p of [h,g])p.on('pageerror',e=>errors.push(String(e)));
 await h.goto(pageUrl);assert.equal(calls.length,0);
 await h.selectOption('#mode','online');await h.locator('#setup-form button[type=submit]').click();
 assert.equal(calls.length,0);await h.locator('#online-seats').selectOption('2');
 await h.locator('#online-name').fill('Test Host');await h.locator('#online-connect').click();
 const il=h.locator('#modal input[readonly]');await il.waitFor();const link=await il.inputValue();
 const hash=new URL(link).hash;assert.match(hash,/#hamster-online=/);
 await g.goto(origin+'/hamsterrennen.html?online-test=1'+hash);
 assert.ok(!new URL(g.url()).hash);assert.equal(calls.filter(c=>c.action==='join').length,0);
 const start=h.locator('#modal button').filter({hasText:'Rennen starten'});
 await g.locator('#online-name').fill('Test Gast');failNext=true;await g.locator('#online-connect').click();
 await wait(()=>start.isEnabled(),'host starts after both profiles and guest retry');
 await wait(async()=>((await h.locator('.online-seats').innerText()).includes('Test Gast')&&(await g.locator('.online-seats').innerText()).includes('Test Host')),'mutual profiles');
 await g.reload();await g.locator('#online-resume').click();
 const before=calls.filter(c=>c.action==='join').length;await g.waitForTimeout(100);assert.equal(calls.filter(c=>c.action==='join').length,before);
 await g.locator('#online-connect').click();
 await start.click();
 await wait(async()=>await h.locator('#game').isVisible()&&await g.locator('#game').isVisible(),'both start');
 await wait(async()=>await h.locator('#overlay').isHidden()&&await g.locator('#overlay').isHidden(),'both countdowns finish');
 for(const p of [h,g])await p.keyboard.down('ArrowRight');
 await wait(async()=>Number(await h.locator('#progress').evaluate(n=>n.value))>.15,'host moves');
 await wait(async()=>Number(await g.locator('#progress').evaluate(n=>n.value))>.15,'mobile guest moves');
 await wait(async()=>messages.some(m=>m.from===1&&m.data.startsWith('h1:["p"'))&&messages.some(m=>m.from===2&&m.data.startsWith('h1:["p"')),'progress from both');
 for(const p of [g,h]){await p.keyboard.up('ArrowRight');await p.keyboard.press('Escape').catch(()=>{});}
 // Use the ordinary finish/withdraw protocol: guest withdraws, host runs the course.
 if(!await g.locator('#modal button').filter({hasText:'Jetzt bestätigen'}).isVisible()){
  if(await g.locator('#dialog').isVisible())await g.locator('#close').click();
  await g.locator('#race-exit').click();
 }
 await g.locator('#modal button').filter({hasText:'Jetzt bestätigen'}).click();
 await wait(()=>messages.some(m=>m.from===2&&m.data.startsWith('h1:["f"')),'withdrawal submitted');
 if(await h.locator('#dialog').isVisible())await h.locator('#close').click();
 await h.keyboard.down('ArrowRight');
 for(let i=0;i<32&&!messages.some(m=>m.from===1&&m.data.startsWith('h1:["f"'));i++){
  await h.keyboard.press('ArrowUp');await h.keyboard.press('ArrowDown');await h.waitForTimeout(300);
 }
 await h.keyboard.up('ArrowRight');
 await wait(()=>messages.some(m=>m.from===1&&m.data.startsWith('h1:["f"')),'host submits finish');
 await wait(()=>deleted,'host deletes room after guest receipt');
 await wait(async()=>await h.locator('#duel-rank-list li').count()===2&&await g.locator('#duel-rank-list li').count()===2,'results survive room cleanup');
 assert.equal(await h.locator('#duel-rank-list li').filter({hasText:'Test Gast'}).count(),1);
 assert.doesNotMatch(JSON.stringify(calls),/Test Host|Test Gast|andy|kai/);
 assert.deepEqual(errors,[]);
 console.log('Desktop + Pixel: opt-in, invite, encryption, retry, resume, start, progress, withdrawal and finish checked.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});
