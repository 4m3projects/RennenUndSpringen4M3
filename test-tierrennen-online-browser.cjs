const decodeQR=require('jsqr');
const {chromium}=require('playwright'),a=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs/promises');
const dist=process.env.TIER_DIST||__dirname,resolved=path.resolve(dist);
const response=(res,code,obj)=>{res.statusCode=code;res.setHeader('content-type','application/json');res.end(JSON.stringify(obj));};
const useCrossing=process.env.TIER_CROSS_ONLINE==='1';
const course=process.env.TIER_COURSE||'oval',courseTitle={oval:'Waldoval',ridge:'Höhenpfad',logs:'Baumstammpfad',ditch:'Grabenrunde',ferry:'Floßfähre',rafts:'Floßsprünge',eagle:'Adlerrampe',squirrels:'Eichhörnchenwald'}[course];
const squirrelRace=course==='squirrels',cue=process.env.TIER_CHECK_CUE==='1',legacy=process.env.TIER_LEGACY_GUEST||'';
const fallback=process.env.TIER_LIVE_FALLBACK==='1';
const state={create:0,join:0,close:0,send:0,control:0,live:0,rooms:new Map()};
const {spawn}=require('node:child_process');let actualTestRoom=null;
const token=s=>s.repeat(64).slice(0,64);
function callReal(packet,auth){
 return new Promise((resolve,reject)=>{
  const args=['-sS','-m','15','-w','\n%{http_code}','-H','Origin: https://4m3projects.github.io','-H','Content-Type: application/json','--data-binary','@-'];
  if(auth)args.push('-H','X-Game4M3-Token: '+auth);
  const c=spawn('curl',[...args,'https://api.game4m3.net/'],{stdio:['pipe','pipe','ignore']});let data='';
  c.stdout.on('data',v=>{data+=v;});c.on('error',reject);c.on('close',code=>{
   const split=data.lastIndexOf('\n');if(code!==0||split<0)return reject(new Error('real relay not reached'));
   try{resolve({status:Number(data.slice(split+1)),body:JSON.parse(data.slice(0,split))});}catch{reject(Error('non-JSON real response'));}
  });c.stdin.end(JSON.stringify(packet));
 });
}
const server=http.createServer(async(req,res)=>{
 try{
 if(req.url==='/relay'){
  if(req.method==='GET')return response(res,200,{ok:true,...(fallback?{live:true}:{})});
  const chunks=[];for await(const c of req)chunks.push(c);
  const p=JSON.parse(Buffer.concat(chunks).toString()),auth=req.headers['x-game4m3-token'];if(process.env.TRACE_NET)console.log('relay',p.action);
  if(process.env.TIER_ACTUAL_RELAY&&!fallback){
   if(['create','join','send'].includes(p.action))state[p.action]++;
   if(['abort','finish'].includes(p.action))state.close++;
   if(p.action==='send'){a.match(p.data,/^TRD1:/);a.equal(p.data.includes('a=candidate'),false);}
   const real=await callReal(p,auth);
   if(p.action==='create'&&real.body?.gameId&&real.body?.token)actualTestRoom={gameId:real.body.gameId,token:real.body.token};
   if(real.body?.deleted)actualTestRoom=null;
   return response(res,real.status,real.body);
  }
  let r=state.rooms.get(p.gameId),seat=r?.tokens.indexOf(auth);
  const result=(r,seat)=>({gameId:r.id,ready:r.joined===2,joined:r.joined,expiresAt:Math.floor(Date.now()/1000)+3600,playerId:seat});
  if(p.action==='create'){
   a.equal(p.players,2);a.deepEqual(Object.keys(p).sort(),['action','players']);
   const id=String(1000010000+(++state.create));r={id,joined:1,tokens:['',token('a'),token('b')],joinKey:token('c'),next:[0,1,1],msgs:[],n:0,seen:[0,0,0],live:[]};state.rooms.set(id,r);
   return response(res,200,{...result(r,1),token:r.tokens[1],joinKey:r.joinKey});
  }
  if(p.action==='join'){
   a.deepEqual(Object.keys(p).sort(),['action','gameId','joinKey']);
   if(!r||p.joinKey!==r.joinKey||r.joined===2)return response(res,404,{error:'unknown_game'});
   r.joined=2;state.join++;return response(res,200,{...result(r,2),token:r.tokens[2]});
  }
  if(!r||!seat||seat<1)return response(res,404,{error:'unknown_game'});
  if(p.action==='live'){
   if(!fallback)return response(res,501,{error:'live_not_supported'});
   if(r.joined!==2)return response(res,409,{error:'waiting_for_players'});
   if('data' in p){a.match(p.data,/^TRL1:/);a.ok(Buffer.byteLength(p.data)<=512);r.live[seat]={data:p.data,at:Date.now()};}
   state.live++;
   const other=r.live[3-seat];
   return response(res,200,{playerId:seat,stored:'data' in p,live:other?[{from:3-seat,data:other.data,age:Date.now()-other.at}]:[]});
  }
  if(p.action==='poll')return response(res,200,{...result(r,seat),nextClientSeq:r.next[seat],messages:r.msgs.filter(m=>m.from!==seat&&m.id>r.seen[seat]).slice(0,16)});
  if(p.action==='send'){
   a.match(p.data,/^TR[DC]1:/);a.equal(p.data.includes('a=candidate'),false);a.equal(p.clientSeq,r.next[seat]++);if(p.data.startsWith('TRC1:'))state.control++;
   const id=++r.n;r.msgs.push({id,from:seat,data:p.data});state.send++;
   return response(res,200,{messageId:id,duplicate:false});
  }
  if(p.action==='ack'){
   r.seen[seat]=p.through;return response(res,200,{through:p.through});
  }
  if(['finish','abort'].includes(p.action)){state.close++;state.rooms.delete(r.id);return response(res,200,{deleted:true});}
  return response(res,400,{error:'unsupported'});
 }
 const url=new URL(req.url,'http://local'),name=url.pathname==='/tierrennen.html'?'tierrennen.html':url.pathname.slice(1);
 const file=path.resolve(dist,name);if(!file.startsWith(resolved+path.sep))return response(res,404,{});
 let bytes=await fs.readFile(file);
 if(['online/game4m3-relay.js','game4m3-live.js'].includes(name))bytes=String(bytes).replace('https://api.game4m3.net/','/relay');
 res.setHeader('content-type',file.endsWith('.html')?'text/html; charset=UTF-8':file.endsWith('.css')?'text/css':'text/javascript');res.end(bytes);
 }catch(e){console.error(e);return response(res,500,{error:'test_error'});}
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/tierrennen.html';
 const testURL=url;
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const c1=await b.newContext({viewport:{width:950,height:660}}),c2=await b.newContext({viewport:{width:390,height:744},hasTouch:true,isMobile:true});
  // Start close to the finish, but still execute actual authoritative physics over WebRTC.
  await c1.addInitScript(({check,crossing,squirrelRace})=>{let rules;const advanced=new WeakSet();Object.defineProperty(window,'TierRace',{get:()=>rules,set(r){rules=r;const create=r.createGrid,stepPack=r.stepPack;r.createGrid=(...args)=>{
   const g=create(...args),finish=g[0].laps*r.total;
   if(crossing){const h=r.featureAt(g[0].course);g[0].s=h.at-3;g[1].s=h.at-9;}
   else if(squirrelRace){Object.assign(g[0],{s:37,lane:0,squirrelRide:4.8,nuts:2,nutCooldown:4});g[1].s=32.4;g[1].lane=0;}
   else if(check){
    const first=r.course(g[0].course).hazards.find(h=>h.kind===(g[0].course==='logs'?'log':'ditch'));
    g[0].s=first.at-1;g[1].s=first.at-4;
    g[0].lane=g[1].lane=-2;
   }else{g[0].s=finish-19;g[1].s=finish-34;}
   g.forEach(x=>{x.speed=8;});
   return g;
  };r.stepPack=(g,dt,inp)=>{
   if((check||squirrelRace)&&!advanced.has(g)&&g[1].time>3){
    advanced.add(g);const finish=g[0].laps*r.total;
    g[0].s=finish-2;g[1].s=finish-9;g.forEach(x=>{x.speed=8;});
   }
   const result=stepPack(g,dt,crossing?g.map((p,i)=>r.botInput(p,g,i+1)):squirrelRace?[{gas:1},{gas:1}]:inp);
   if(squirrelRace&&g[0].hit==='nut'&&g[0].squirrelOff>0)window.tierNutDismount=true;
   return result;
  };}});},{check:cue,crossing:useCrossing,squirrelRace});
  const h=await c1.newPage(),g=await c2.newPage(),errors=[];
  if(legacy)await g.route('**/tier-online.js?*',route=>route.fulfill({path:legacy,contentType:'text/javascript'}));
  if(fallback){
   const disable=()=>{window.RTCPeerConnection=class {constructor(){throw Error('direct unavailable for test');}};};
   await h.addInitScript(disable);await g.addInitScript(disable);
  }else if(!process.env.TIER_NATIVE_RTC){
   for(const [self,peer] of [[h,g],[g,h]]){
    let out=Promise.resolve();
    await self.exposeFunction('_sendPeer',packet=>{out=out.catch(()=>{}).then(()=>peer.evaluate(msg=>window._receivePeer?.(msg),packet));return out;});
    await self.addInitScript(()=>{
     class LocalPeer{
      constructor(){
       this.connectionState='new';this.iceGatheringState='complete';
       window._receivePeer=m=>{
        if(m.type==='open')this.open();
        else if(m.type==='data'&&this.channel?.readyState==='open')this.channel.onmessage?.({data:m.data});
        else if(m.type==='close'&&this.channel?.readyState==='open'){this.channel.readyState='closed';this.channel.onclose?.();}
       };
      }
      open(){if(this.channel?.readyState==='connecting'){this.channel.readyState='open';this.channel.onopen?.();}}
      createDataChannel(label){
       return this.channel={label,readyState:'connecting',bufferedAmount:0,
        send:data=>{window._sendPeer({type:'data',data});},
        close:()=>{if(this.channel.readyState!=='closed'){this.channel.readyState='closed';window._sendPeer({type:'close'});}}};
      }
      async createOffer(){return {type:'offer',sdp:'v=0\r\na=candidate:1 1 UDP 1 192.0.2.1 9999 typ host\r\n'};}
      async createAnswer(){return {...await this.createOffer(),type:'answer'};}
      async setLocalDescription(d){this.localDescription=d;}
      async setRemoteDescription(d){
       this.remoteDescription=d;
       if(d.type==='offer')this.ondatachannel?.({channel:this.createDataChannel('tierrennen-v1')});
       else{this.open();await window._sendPeer({type:'open'});}
      }
      close(){this.channel?.close();}
     }
     window.RTCPeerConnection=LocalPeer;
    });
   }
  }
  for(const p of [h,g])p.on('pageerror',e=>{errors.push(e.message);if(process.env.TRACE_NET)console.log('page error',e.message);});
  if(course!=='oval')await c1.addInitScript(()=>localStorage.setItem('rennen4m3:tierrennen:unlocked','9'));
  await h.goto(testURL);await h.locator('#course').selectOption(course);if(process.env.TRACE_NET)console.log('host ready');await h.locator('#variant').selectOption('online');await h.locator('#start').click();
  a.equal(state.create,0);a.equal(await h.locator('#onlineCreate').isDisabled(),true);
  a.equal(await h.locator('#onlineStun').isChecked(),false);
  await h.locator('#onlineConsent').check();await h.locator('#onlineCreate').click();
  await h.locator('#onlineInviteLink').waitFor();
  const link=await h.locator('#onlineInviteLink').inputValue();a.match(link,/#tier-online=/);
  await h.locator('#onlineQrToggle').click();a.equal(await h.locator('#onlineQrImage').isVisible(),true);
  const pixels=await h.locator('#onlineQrImage').evaluate(e=>({w:e.width,h:e.height,data:Array.from(e.getContext('2d').getImageData(0,0,e.width,e.height).data)}));
  const decoded=decodeQR(Uint8ClampedArray.from(pixels.data),pixels.w,pixels.h)?.data;a.equal(decoded,link);
  await g.goto(decoded);if(process.env.TRACE_NET)console.log('guest invitation loaded');await g.locator('#onlineLobby').waitFor();
  a.match(await g.locator('#roomCourse').textContent(),new RegExp(courseTitle));a.equal(new URL(g.url()).hash,'');a.equal(state.join,0);a.equal(await g.locator('#onlineJoin').isDisabled(),true);
  a.equal(await g.locator('#onlineStun').isChecked(),false);
  a.equal(await g.locator('#onlineAnimal option:enabled').count(),7);
  await g.locator('#onlineAnimal').selectOption('boar');await g.locator('#onlineConsent').check();await g.locator('#onlineJoin').click();
  try{await h.waitForFunction(()=>!document.getElementById('onlineStart').disabled,{},{timeout:58000});}catch(e){console.error('Host:',await h.locator('#onlineStatus').textContent(),'Guest:',await g.locator('#onlineStatus').textContent());throw e;}
  console.log((fallback?'mock HTTP Live':process.env.TIER_NATIVE_RTC?'real WebRTC':'simulated peer transport')+' connected, verified encrypted relay traffic, consent, link and QR rendering');
  const results=async()=>{
   if(squirrelRace){
    await Promise.all([h.locator('#obstacleHint[data-hit="true"]').filter({hasText:/Aua!/}).waitFor({timeout:17000}),
      g.locator('#obstacleHint').filter({hasText:/Nuss unterwegs/}).waitFor({timeout:17000})]);
    a.match(await h.locator('#speed').innerText(),/Tempo 0 %/);
    a.ok(await h.evaluate(()=>window.tierNutDismount===true));
    await h.locator('#obstacleHint[data-hit="true"]').filter({hasText:/Lass das!/}).waitFor({timeout:3500});
   }
   if(cue){
    const expected=course==='logs'?/Gestrauchelt/:/Platsch/;
    const match=async p=>{
     const hint=p.locator('#obstacleHint[data-hit="true"]').filter({hasText:expected});
     await hint.waitFor({timeout:20000});await hint.waitFor({state:'hidden',timeout:4500});
    };
    await Promise.all(legacy?[match(h)]:[match(h),match(g)]);
    if(legacy)a.equal(await g.locator('#obstacleHint[data-hit="true"]').count(),0);
   }
   await Promise.all([h.locator('#result').waitFor({timeout:26000}),g.locator('#result').waitFor({timeout:26000})]);
   await h.waitForFunction(()=>!document.getElementById('again').disabled,{},{timeout:10000});
   a.match(await h.locator('#standings').innerText(),/Wildschwein/);a.match(await g.locator('#standings').innerText(),/Fuchs/);
   a.match(await h.locator('#resultText').innerText(),useCrossing?/Platz [12]\/2/:/Platz 1\/2/);
   a.match(await h.locator('#resultText').innerText(),new RegExp(courseTitle));
   a.match(await g.locator('#resultText').innerText(),new RegExp(courseTitle));
   a.match(await g.locator('#resultText').innerText(),useCrossing?/Platz [12]\/2/:/Platz 2\/2/);
   if(useCrossing)a.notEqual((await h.locator('#resultText').innerText()).match(/Platz [12]\/2/)[0],(await g.locator('#resultText').innerText()).match(/Platz [12]\/2/)[0]);
  };
  await h.locator('#onlineStart').click();
  a.match(await h.locator('#onlineRoute').textContent(),fallback?/Server-Live/:/Direkt/);
  await results();console.log('first race confirmed on both sides');
  await h.locator('#again').click();await h.locator('#result').waitFor({state:'hidden',timeout:4000});
  await results();console.log('second race confirmed in same room');
  a.equal(state.create,1);a.equal(state.join,1);a.ok(state.send>=2);
  if(fallback){a.ok(state.live>10);a.equal(state.control,9);}else{a.equal(state.live,0);a.equal(state.control,0);}
  await h.locator('#menu').click();await h.locator('#modal').getByRole('button',{name:'Beenden'}).click();
  await h.locator('#setup').waitFor();await g.waitForFunction(()=>/unterbrochen|beendet|nicht mehr/.test(document.getElementById('onlineRaceStatus').textContent),{},{timeout:14500});
  a.equal(state.rooms.size,0);a.equal(state.close,1);a.deepEqual(errors,[]);
  console.log('room closed cleanly');
 }finally{await b.close();if(actualTestRoom){const {gameId,token}=actualTestRoom;await callReal({action:'abort',gameId},token).catch(()=>{});}server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
