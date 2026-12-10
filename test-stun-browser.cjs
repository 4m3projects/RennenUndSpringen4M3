/* A local browser test. No test STUN packets or game messages leave this machine. */
'use strict';
const a=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs/promises');
const {chromium,devices}=require('playwright');
const root=__dirname,relay='https://api.game4m3.net/',gameId='1200000042',joinKey='a'.repeat(64),peers=[],mail=[];
let creations=0,joins=0,otherRequests=[];
let origin=process.env.HAMSTER_TEST_URL;
const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://local'),file=path.resolve(root,'.'+u.pathname);if(!file.startsWith(root+path.sep))throw Error();const bytes=await fs.readFile(file);res.setHeader('content-type',file.endsWith('.html')?'text/html; charset=UTF-8':file.endsWith('.css')?'text/css':'text/javascript');res.end(bytes);}catch{res.statusCode=404;res.end();}});
function installRtc(){
 window.iceConfigs=[];
 class Peer{
  constructor(cfg){window.iceConfigs.push(cfg);this.iceGatheringState='complete';}
  createDataChannel(label){return {label,readyState:'connecting'};}
  async createOffer(){return {type:'offer',sdp:'v=0\r\na=candidate:1 1 UDP 1 192.0.2.1 9999 typ host\r\n'};}
  async createAnswer(){return {...await this.createOffer(),type:'answer'};}
  async setRemoteDescription(sdp){this.remoteDescription=sdp;if(sdp.type==='offer')this.ondatachannel?.({channel:this.createDataChannel('hamster-motion-v1')});}
  async setLocalDescription(d){this.localDescription=d;}
  close(){}
 }
 window.RTCPeerConnection=Peer;
}
async function mock(route){
 const req=route.request(),data=req.postDataJSON();
 if(data.action==='create'||data.action==='join'){
  if(data.action==='create'){creations++;a.equal(data.players,2);}else{joins++;a.equal(data.joinKey,joinKey);}
  const id=peers.length+1,token=String(id).repeat(64);peers.push({id,token,seq:1,ack:0});
  return route.fulfill({json:{gameId,playerId:id,ready:id===2,joined:id,expiresAt:2000000000,token,joinKey},headers:{'access-control-allow-origin':'*'}});
 }
 const p=peers.find(x=>x.token===req.headers()['x-game4m3-token']);a.ok(p);
 let json;
 if(data.action==='poll')json={gameId,playerId:p.id,ready:peers.length===2,joined:peers.length,expiresAt:2000000000,nextClientSeq:p.seq,messages:mail.filter(m=>m.from!==p.id&&m.id>p.ack)};
 else if(data.action==='send'){a.equal(data.clientSeq,p.seq++);const id=mail.length+1;mail.push({id,from:p.id,data:data.data});json={messageId:id,duplicate:false};}
 else if(data.action==='ack'){p.ack=data.through;json={through:data.through};}
 else if(data.action==='abort'||data.action==='finish')json={deleted:true};
 else throw Error('unexpected room action '+data.action);
 return route.fulfill({json,headers:{'access-control-allow-origin':'*'}});
}
(async()=>{
 if(!origin){await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;}
 const options=process.env.HAMSTER_CHROME?{executablePath:process.env.HAMSTER_CHROME,args:['--no-sandbox']}:{};
 const b=await chromium.launch(options);
 try{
  const c1=await b.newContext({...devices['Pixel 7']}),c2=await b.newContext({viewport:{width:480,height:320},hasTouch:true});
  for(const c of [c1,c2]){
   await c.addInitScript(installRtc);
   await c.route(relay,mock);
   await c.route('https://4m3projects.github.io/**',r=>r.fulfill({status:404}));
   await c.route('https://www.cloudflare.com/**',r=>{otherRequests.push(r.request().url());return r.abort();});
  }
  const h=await c1.newPage(),g=await c2.newPage(),errors=[];
  for(const p of [h,g])p.on('pageerror',e=>errors.push(e.message));
  await h.goto(origin+'/hamsterrennen.html?v=82');await h.locator('#mode').selectOption('online');await h.locator('#setup-form button[type=submit]').click();
  a.equal(await h.locator('#online-stun').isChecked(),false);
  await h.locator('#online-seats').selectOption('3');a.equal(await h.locator('#online-stun').isHidden(),true);
  await h.locator('#online-seats').selectOption('2');await h.locator('#online-stun').check();
  a.equal(creations,0);a.deepEqual(await h.evaluate(()=>window.iceConfigs),[]);
  await h.locator('#online-connect').click();
  const link=await h.locator('input[readonly]').inputValue();
  const code=new URL(link).hash;a.match(code,/^#hamster-online=/);
  await g.goto(origin+'/hamsterrennen.html?v=82'+code);
  a.equal(await g.locator('#online-stun').isChecked(),false);a.equal(joins,0);a.deepEqual(await g.evaluate(()=>window.iceConfigs),[]);
  await g.locator('#online-connect').click();
  await h.waitForFunction(()=>window.iceConfigs.length>0,{},{timeout:20000});
  await g.waitForFunction(()=>window.iceConfigs.length>0,{},{timeout:26000});
  a.deepEqual(await h.evaluate(()=>window.iceConfigs),[{iceServers:[{urls:'stun:stun.cloudflare.com:3478'}]}]);
  a.deepEqual(await g.evaluate(()=>window.iceConfigs),[{iceServers:[]}]);
  a.deepEqual(otherRequests,[]);a.equal(creations,1);a.equal(joins,1);a.deepEqual(errors,[]);
  console.log('Opt-in before connection, two separate browser contexts, unchecked guest does not use external STUN, and larger rooms hide STUN');
 }finally{await b.close();if(server.listening)server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
