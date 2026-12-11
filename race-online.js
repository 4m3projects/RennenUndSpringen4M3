/* Hamsterrennen relay prototype. This is a separate, optional network mode.
 * Inject Game4M3Relay.createClient({storageKey: ...}) using a dedicated key.
 * In the confirmed online dialog only: await race.create(seats, config),
 * await race.join({gameId, joinKey}), or race.resume(). No methods make
 * requests merely by loading the script, opening the dialog or constructing.
 * UI drives await race.step({hidden: document.hidden}) (e.g. every 250 ms;
 * the controller throttles actual network requests) and reads race.snapshot().
 * Host shares race.invitation() deliberately and calls race.start() when
 * canStart=true. Current relay versions can close empty seats before the countdown.
 * Optional encrypted profile adapter: createController(client,{roomProfiles}),
 * race.create(seats, config, selectedProfile), race.invitationLink(gamePage),
 * race.join(roomProfiles.parseInvite(fragment), selectedProfile).
 * Profiles are local to the session and displayed through snapshot().profiles.
 * config = {level:0..15, length: 'short'|'regular'|'long'|'veryLong',
 * difficulty:'easy'|'normal'|'hard'|'extreme'}; clock is epoch milliseconds. Receive confirmation before host deletion.
 * race.progress({elapsedMs,x,y,pose}) samples the local runner (never inputs).
 * race.result(elapsedMs, 'finished'|'out') submits a single terminal result.
 * Use snapshot().runners[seat] for the independent spectator view, not physics.
 * stop() pauses calls and preserves the room; leave() clears locally only,
 * abort() is the host's immediate delete. finish() is explicit and host-only;
 * UI must first establish that all guests have received the final results.
 * In fair online races the game should use fixed starting stats, not profiles.
 * Clock alignment and peer reports are best effort; never rank them globally.
 */
'use strict';
(function (root, factory) {
 const common=typeof module==='object'&&module.exports;
 const api=factory(common?require('./race-course-order.js'):HamsterCourseOrder,common?require('./race-motion.js'):root.HamsterRaceMotion);
 if (typeof module === 'object' && module.exports) module.exports = api;
 else root.HamsterRaceOnline = api;
})(typeof globalThis === 'object' ? globalThis : this, function (courses, motionModule) {
 const VERSION = 1, LEVEL_COUNT = courses.ids.length, WIRE = 'h1:', POLL_MS = 2200, IDLE_MS = 6000, PROGRESS_MS = 4500;
 const START_DELAY = 10000, MAX_ELAPSED = 20 * 60 * 1000;
 const LENGTHS = ['short','regular','long','veryLong'], DIFFICULTIES = ['easy','normal','hard','extreme'];
 const POSES = ['run','climb','drop','tunnel','hide','wheel','raft'];
 const RESULTS = ['finished','out'];
 const int = (v, min, max) => Number.isSafeInteger(v) && v >= min && v <= max;
 const number = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
 const seat = v => int(v, 1, 8);
 const time = v => int(v, 1, 8640000000000000);
 const elapsed = v => int(v, 0, MAX_ELAPSED);
 const validConfig = c => c && int(c.level, 0, LEVEL_COUNT-1) && LENGTHS.includes(c.length) && DIFFICULTIES.includes(c.difficulty);
 const pickConfig = c => ({level:c.level, length:c.length, difficulty:c.difficulty});
 const sameConfig=(a,b)=>a?.level===b?.level&&a?.length===b?.length&&a?.difficulty===b?.difficulty;
 const validSample = p => p && elapsed(p.elapsedMs) && int(p.x, 0, 10000) &&
    int(p.y, -400, 400) && POSES.includes(p.pose);
 const validResult = r => r && elapsed(r.elapsedMs) && RESULTS.includes(r.outcome) &&
   (r.x===undefined&&r.points===undefined||int(r.x,0,10000)&&int(r.points,0,255));
 const pickResult = r => ({elapsedMs:r.elapsedMs,outcome:r.outcome,...(r.x===undefined?{}:{x:r.x,points:r.points})});
 function decode(raw) {
  if (typeof raw !== 'string' || raw.length > 100 || !raw.startsWith(WIRE)) return null;
  let a;
  try { a = JSON.parse(raw.slice(WIRE.length)); } catch (_) { return null; }
  if (!Array.isArray(a)) return null;
  let round=1;
  if(a[0]==='r'){
   if(!int(a[1],2,Number.MAX_SAFE_INTEGER)||!Array.isArray(a[2])||a.length!==3||!['s','p','z','f','l'].includes(a[2][0]))return null;
   round=a[1];a=a[2];
  }
  const scoped=event=>round===1?event:{...event,round};
  if(a.length===1&&a[0]==='m')return {type:'multi'};
  if(a.length===2&&a[0]==='u'&&int(a[1],0,LEVEL_COUNT-1))return {type:'courseLimit',level:a[1]};
  if(a.length===1&&a[0]==='l')return scoped({type:'depart'});
  if (a[0] === 'w' && a.length === 1) return {type:'ready'};
  if (a[0] === 's' && a.length === 6 && time(a[1]) && int(a[2], 2, 8) &&
      int(a[4],0,LENGTHS.length-1) && int(a[5],0,DIFFICULTIES.length-1)) {
   const config = {level:a[3], length:LENGTHS[a[4]], difficulty:DIFFICULTIES[a[5]]};
   if (validConfig(config)) return scoped({type:'start', startAt:a[1], seats:a[2], config});
  }
  if (a[0] === 'p' && a.length === 5 && int(a[4],0,POSES.length-1)) {
   const sample = {elapsedMs:a[1], x:a[2], y:a[3], pose:POSES[a[4]]};
   if (validSample(sample)) return scoped({type:'progress', ...sample});
  }
  if (a[0] === 'z' && a.length === 1) return scoped({type:'received'});
  if (a[0] === 'f' && (a.length === 3 || a.length === 5 && int(a[3],0,10000) && int(a[4],0,255)) && int(a[2],0,RESULTS.length-1)) {
   const r = {elapsedMs:a[1], outcome:RESULTS[a[2]], ...(a.length===5?{x:a[3],points:a[4]}:{})};
   if (validResult(r)) return scoped({type:'result', ...r});
  }
  return null;
 }
 function encode(event) {
  let a;
  switch (event?.type) {
   case 'multi': a=['m'];break;
   case 'courseLimit': a=['u',event.level];break;
   case 'depart': a=['l'];break;
   case 'ready': a = ['w']; break;
   case 'start':
    if (validConfig(event.config)) a=['s',event.startAt,event.seats,event.config.level,
      LENGTHS.indexOf(event.config.length),DIFFICULTIES.indexOf(event.config.difficulty)];
    break;
   case 'progress':
    a=['p',event.elapsedMs,event.x,event.y,POSES.indexOf(event.pose)]; break;
   case 'received': a=['z']; break;
   case 'result':
    a=['f',event.elapsedMs,RESULTS.indexOf(event.outcome)];
    if(event.x!==undefined)a.push(event.x,event.points);
    break;
  }
  if (!a) throw Error('race_invalid_message');
  const raw = WIRE + JSON.stringify(event.round>1?['r',event.round,a]:a);
  if (!decode(raw)) throw Error('race_invalid_message');
  return raw;
 }
 const safeError = e => {
  const known = ['game_or_access_unknown','client_sequence_mismatch','invalid_response',
   'network_error','request_timeout','message_queue_full','rate_limited','storage_unavailable'];
  return known.includes(e?.code) ? e.code : 'relay_request_failed';
 };
 function initial(seats=0, config=null) {
  return {version:VERSION, seats, config, ready:[], readyQueued:false, receipts:[], receiptQueued:false,
   round:1, birdEdition:false, variedCourses:false, hostChooses:false, meadowEdition:false, multi:[], multiQueued:false, courseLimits:{}, limitQueued:false, levelLimit:null, departed:[], departing:false, departQueued:false, startAt:0, earlyLocked:false, localResult:null, resultQueued:false, runners:{}, ownProgress:null, watchThrough:0, watchSecret:""};
 }
 function restore(s, localSeat, roomProfiles) {
  if (s?.version !== VERSION) throw Error('race_saved_state_invalid');
  if (localSeat === 1 && (!int(s.seats,2,8) || !validConfig(s.config)))
   throw Error('race_saved_state_invalid');
  if (s.startAt && (!time(s.startAt) || !int(s.seats,2,8) || s.seats<localSeat || !validConfig(s.config)))
   throw Error('race_saved_state_invalid');
  const d=initial(int(s.seats,2,8)?s.seats:0,validConfig(s.config)?pickConfig(s.config):null);
  if(s.profileLobby!=null){
   const lobby=roomProfiles?.restoreLobby(s.profileLobby,localSeat);
   if(!lobby||lobby.seatCount!==d.seats||!d.config)throw Error('race_saved_state_invalid');
   d.profileLobby=lobby;
  }
  d.ready=Array.isArray(s.ready)?[...new Set(s.ready.filter(n=>seat(n)&&n<=d.seats&&n!==1))]:[];
  d.readyQueued=s.readyQueued===true;d.meadowEdition=s.meadowEdition===true;d.birdEdition=s.birdEdition===true;d.variedCourses=s.variedCourses===true;d.hostChooses=s.hostChooses===true;d.longFlax=s.longFlax===true;d.spacedShelters=s.spacedShelters===true;
  d.round=int(s.round,1,Number.MAX_SAFE_INTEGER)?s.round:1;
  const draft=s.roundDraft;
  if(localSeat===1&&draft?.round===d.round+1&&int(draft.round,2,Number.MAX_SAFE_INTEGER)&&time(draft.startAt)&&validConfig(draft.config))
   d.roundDraft={round:draft.round,startAt:draft.startAt,config:pickConfig(draft.config)};
  const guestList=a=>Array.isArray(a)?[...new Set(a.filter(n=>seat(n)&&n<=d.seats&&n>1))]:[];
  d.multi=guestList(s.multi);d.departed=guestList(s.departed);
  d.limitQueued=s.limitQueued===true;
  d.levelLimit=int(s.levelLimit,0,LEVEL_COUNT-1)?s.levelLimit:null;
  for(let i=2;i<=d.seats;i++){
   const limit=s.courseLimits?.[i];
   if(int(limit,0,LEVEL_COUNT-1))d.courseLimits[i]=limit;
  }
  d.multiQueued=s.multiQueued===true;d.departing=s.departing===true;d.departQueued=s.departQueued===true;
  d.receipts=Array.isArray(s.receipts)?[...new Set(s.receipts.filter(n=>seat(n)&&n<=d.seats&&n!==1))]:[];
  d.receiptQueued=s.receiptQueued===true;
  d.startAt=s.startAt||0;
  d.earlyLocked=s.earlyLocked===true;
  d.watchThrough=int(s.watchThrough,0,Number.MAX_SAFE_INTEGER)?s.watchThrough:0;
  d.watchSecret=localSeat===1&&typeof s.watchSecret==='string'&&/^[A-Za-z0-9_-]{43}$/.test(s.watchSecret)?s.watchSecret:'';
  d.ownProgress=validSample(s.ownProgress)?{...s.ownProgress}:null;
  if (d.startAt) {
   if (validResult(s.localResult)) d.localResult=pickResult(s.localResult);
   d.resultQueued=!!d.localResult && s.resultQueued===true;
   for (let i=1;i<=d.seats;i++) {
    if (i===localSeat) continue;
    const r=s.runners?.[i];
    if (validSample(r?.progress) || validResult(r?.result)) {
     const entry=d.runners[i]={};
     if (validSample(r.progress)) entry.progress={elapsedMs:r.progress.elapsedMs,x:r.progress.x,y:r.progress.y,pose:r.progress.pose};
     if (validResult(r.result)) entry.result=pickResult(r.result);
    }
   }
  }
  return d;
 }
 function createController(client,{now=Date.now,roomProfiles=null,direct=null,live=null,courseLimit=()=>courses.last}={}) {
  let active=false, busy=false, closing=false, state=null, issue=null, pollAt=0, retryAt=0, backoff=0, progressAt=0, latest=null;
  let motion=motionModule?.create(), roomMotion=null, sampleNow=null, sampleAt=0;
  const session=()=>client.getSession();
  const directMode=()=>state?.seats===2?direct?.status?.()??'fallback':'fallback';
  const directHealthy=()=>state?.seats===2&&direct?.duplex?.()===true;
  const hasFast=(s,t)=>!!(live&&motion&&state&&Array.from({length:state.seats},(_,i)=>i+1)
    .every(i=>i===s.playerId||state.runners[i]?.result||motion.ready(i,t)));
  function stepLive({hidden=false}={}){
   if(!live||!motionModule)return;
   const t=now();
   if(hidden||!active||closing||!state?.startAt||!sampleNow||t-sampleAt>1000||state.localResult||
      state.departing||t<state.startAt||directHealthy()||state.seats===2&&direct&&t<state.startAt+950){
    live.suspend();return;
   }
   const s=session();
   if(!s?.ready||s.joined!==state.seats){live.suspend();return;}
   if(!roomMotion){
    const binding={gameId:s.gameId,round:state.round,seat:s.playerId,secret:state.profileLobby?.roomKey};
    roomMotion={codec:motionModule.codec(binding),binding};
   }
   const ctx=roomMotion, outgoing=sampleNow;
   live.step({...s,seats:state.seats},{
    write:()=>ctx.codec.write(outgoing),
    async receive({from,age,data},receivedAt,transit,alive){
     if(ctx!==roomMotion||state?.runners[from]?.result)return;
     const p=await ctx.codec.read(data,from);
     if(!alive()||ctx!==roomMotion||!active||!state?.startAt||state.localResult||state.runners[from]?.result)return;
     motion.insert(from,p,receivedAt-age-transit,receivedAt,elapsedNow(now())+30000);
    }
   });
  }
  const localCourseLimit=()=>{const limit=courseLimit();return int(limit,0,LEVEL_COUNT-1)?limit:0;};
  const ownCourseLimit=()=>courses.min(state?.levelLimit??courses.last,localCourseLimit());
  const allowed=(level,cap)=>courses.atMost(level,cap)&&(level!==courses.meadow||state?.meadowEdition===true);
  // A v56 (or unannounced) seat does not prove access above the first level.
  const commonCourseLimit=()=>state?.hostChooses?ownCourseLimit():courses.min(ownCourseLimit(),...Array.from({length:Math.max(0,(state?.seats??1)-1)},(_,i)=>state.courseLimits[i+2]??0));
  const prepareDirect=s=>{
   if(direct&&state?.profileLobby)direct.prepare({gameId:state.round===1?s.gameId:s.gameId+':'+state.round,seat:s.playerId,seats:state.seats,ready:s.ready&&s.joined===2,secret:state.profileLobby.roomKey});
  };
  const assertIdle=()=>{if(busy)throw Error('race_busy');};
  const reset=()=>{
   resetMotion();issue=null; pollAt=0; retryAt=0; backoff=0; progressAt=0; latest=null;
  };
  function activate() {
   const s=session();
   if (!seat(s?.playerId)) throw Error('race_missing_session');
   state=restore(s.gameState,s.playerId,roomProfiles); reset(); active=true;
  }
  async function enter(action, args) {
   assertIdle();
   if(active)throw Error('race_already_open');
   busy=true;
   try {await client[action](...args);activate();}
   finally {busy=false;}
   return snapshot();
  }
  const elapsedNow=t=>Math.max(0,t-state.startAt);
  const allResults=()=>!!state?.localResult && Object.values(state.runners).filter(r=>r.result).length===state.seats-1;
  const canFinish=s=>!!(s?.playerId===1 && allResults() && state.resultQueued &&
    state.receipts.length===state.seats-1 && !s.pending && !s.ackPending && !state.roundDraft);
  const supportsRounds=()=>!!state&&state.multi.length===state.seats-1&&!state.departed.length;
  function nextRace(d,config,startAt,round){
   return {...d,config:pickConfig(config),startAt,round,localResult:null,resultQueued:false,runners:Object.fromEntries(d.departed.map(i=>[i,{result:{outcome:'out',elapsedMs:0,x:0,points:0}}])),
    receipts:[...d.departed],receiptQueued:false,ownProgress:null,roundDraft:null};
  }
  function resetMotion(){latest=null;sampleNow=null;sampleAt=0;progressAt=0;direct?.reset();live?.reset();motion?.clear();roomMotion=null;}
  function rosterReady(s){
   if(!s?.ready||s.joined!==state.seats||s.pending||state.startAt||!allowed(state.config.level,commonCourseLimit()))return false;
   for(let i=2;i<=state.seats;i++){
    if(!state.ready.includes(i)||state.profileLobby&&!Object.hasOwn(state.profileLobby.peers,i))return false;
   }
   return !state.profileLobby||state.profileLobby.sent;
  }
  function canStart(s){
   return !!(active&&s?.playerId===1&&!s.pending&&!state.startAt&&!state.earlyLocked&&
    (rosterReady(s)||!s.ready&&s.watchKey&&int(s.joined,2,state.seats-1)&&typeof client.startWithJoined==='function'));
  }
  function applyRoster(s,auto){
   if(!s?.ready||!int(s.joined,2,state.seats)||s.joined<s.playerId||state.startAt)return;
   if(s.joined===state.seats&&(!auto||state.earlyLocked))return;
   const next=restore({...state,seats:s.joined,earlyLocked:state.earlyLocked||auto,
    ...(state.profileLobby?{profileLobby:{...state.profileLobby,seatCount:s.joined}}:{})},s.playerId,roomProfiles);
   client.saveGameState(next);state=next;
  }
  function sendStart(){
   const startAt=now()+START_DELAY;
   queue({type:'start',startAt,seats:state.seats,config:state.config},{...state,startAt});
   return startAt;
  }
  function commitRepeat(s){
   if(s?.playerId!==1||s.pending||!state.roundDraft)return;
   const {config,startAt,round}=state.roundDraft,next=nextRace(state,config,startAt,round);
   client.saveGameState(next);state=next;resetMotion();
  }
  async function sendPending(){
   const r=await client.sendPending(),s=session();
   if(s?.playerId===1&&int(r?.messageId,1,Number.MAX_SAFE_INTEGER)&&r.messageId>state.watchThrough){
    const next={...state,watchThrough:r.messageId};
    client.saveGameState(next);state=next;
   }
   // Only clear the previous result and start the host's clock when the
   // exact persisted start packet has been acknowledged by the relay.
   commitRepeat(s);
  }
  function snapshot() {
   const s=active?session():null, t=now();
   const display={};
   if(s&&state?.profileLobby){
    for(let i=1;i<=Math.min(state.seats,Math.max(s.joined,s.playerId));i++)
     display[i]=roomProfiles.playerDisplay(s,i);
   }
   return {active, issue, retryAt, seat:s?.playerId??null, joined:s?.joined??0,
    readyGuests:state?.ready.length??0, seats:state?.seats??0, startAt:state?.startAt??0,
    phase:!active?'closed':state.startAt?(t<state.startAt?'countdown':state.localResult?'result':'race'):'lobby',
    canStart:canStart(s), canWatch:s?.playerId===1&&!!s.watchKey, earlyAvailable:!!(s?.watchKey&&!s.ready&&!state?.earlyLocked), earlyLocked:!!state?.earlyLocked, allResults:allResults(), canFinish:canFinish(s), round:state?.round??1,
    courseLimit:s?.playerId===1?commonCourseLimit():ownCourseLimit(), courseLocked:!!(s?.playerId===1&&s.ready&&!state.startAt&&state.ready.length===state.seats-1&&!allowed(state.config.level,commonCourseLimit())),
    meadowEdition:state?.meadowEdition===true, birdEdition:state?.birdEdition===true, variedCourses:state?.variedCourses===true, hostChooses:state?.hostChooses===true, longFlax:state?.longFlax===true, spacedShelters:state?.spacedShelters===true, canRepeat:canFinish(s)&&supportsRounds(), startPending:!!state?.roundDraft, somebodyLeft:!!state?.departed.length, closeAfterResults:!!(s?.playerId===1&&canFinish(s)&&!supportsRounds()),
    departing:!!state?.departing, departureSent:!!(s&&state.departQueued&&state.receiptQueued&&!s.pending&&!s.ackPending), receiptSent:!!s&&state.receiptQueued&&!s.pending, config:state?.config?pickConfig(state.config):null,
    runners:JSON.parse(JSON.stringify(state?.runners??{})),
    localResult:state?.localResult?{...state.localResult}:null,
    ...(s&&state?.profileLobby?{profiles:display}:{})};
  }
  async function accept(m, s, t) {
   if(direct&&typeof m.data==='string'&&m.data.startsWith('HRD1:')){
    prepareDirect(s);await direct.accept(m.data,m.from);client.accept(m.id,state);return;
   }
   if(state.profileLobby&&roomProfiles.looksLike(m.data)){
    const before=state;
    const inbound=await roomProfiles.receiveProfile(s,m,before);
    // result() may synchronously stage a local result while Web Crypto
    // decrypts. Only merge the profile field into the latest live state.
    const next={...state,profileLobby:inbound.profileLobby};
    client.accept(m.id,next);state=next;return;
   }
   const next=restore(state,s.playerId,roomProfiles), from=m.from, event=decode(m.data);
   if (event && seat(from) && from!==s.playerId) {
    const round=event.round??1;
    if(event.type==='multi'&&s.playerId===1&&!next.startAt&&from<=next.seats&&!next.multi.includes(from))next.multi.push(from);
    if(event.type==='courseLimit'&&!next.hostChooses&&s.playerId===1&&from<=next.seats&&(!next.startAt||!Object.hasOwn(next.courseLimits,from))){
     next.courseLimits[from]=event.level;
    }
    if(event.type==='depart'&&from>1&&from<=next.seats&&round<=next.round&&!next.departed.includes(from)){
     next.departed.push(from);
     if(round<next.round&&!next.receipts.includes(from))next.receipts.push(from);
     if(next.startAt&&!next.runners[from]?.result){
      const r=next.runners[from]??{};
      next.runners[from]={...r,result:{outcome:'out',elapsedMs:r.progress?.elapsedMs??0,x:r.progress?.x??0,points:0}};
     }
    }
    if (event.type==='ready' && s.playerId===1 && !next.startAt &&
        from<=next.seats && !next.ready.includes(from)) next.ready.push(from);
    if (event.type==='start' && from===1 && s.ready &&
        (round===1?!next.startAt:round===next.round+1&&allResults()&&!next.departing) &&
        event.seats===s.joined && event.seats>=s.playerId && (round===1||next.hostChooses||allowed(event.config.level,ownCourseLimit())) &&
        (!next.profileLobby||(event.seats===next.seats&&(round>1||sameConfig(event.config,next.config)))) &&
        event.startAt<=t+START_DELAY+30000 && event.startAt>=t-MAX_ELAPSED) {
     const restarted=round>1;
     Object.assign(next,nextRace(next,event.config,event.startAt,round),{seats:event.seats});
     if(restarted)resetMotion();
    }
    if(next.startAt&&round===next.round&&event.type==='received'&&s.playerId===1&&from<=next.seats&&next.runners[from]?.result&&!next.receipts.includes(from))
     next.receipts.push(from);
    if (next.startAt && round===next.round && from<=next.seats && ['progress','result'].includes(event.type) &&
        t>=next.startAt-30000 && event.elapsedMs<=t-next.startAt+30000) {
     const r=next.runners[from]??{};
     if (!r.result && (event.type==='result'||event.elapsedMs>=(r.progress?.elapsedMs??0))) {
      // A resumed tab may have sent a later progress timestamp than its
      // authoritative finish. Do not lose that result and block the room.
      if(event.type==='result')r.result=pickResult(event);
      else if (!r.progress || event.elapsedMs>r.progress.elapsedMs)
       r.progress={elapsedMs:event.elapsedMs,x:event.x,y:event.y,pose:event.pose};
      next.runners[from]=r;
     }
    }
   }
   client.accept(m.id,next);state=next;
  }
  function queue(event,next) {
   const scoped=['start','result','progress','received','depart'].includes(event.type);
   client.queue(encode(scoped?{...event,round:event.round??next.round}:event),next);state=next;
  }
  async function receivePending({hidden=false}={}){
   const response=await client.poll(),s=session();
   // A lost response to start is reconciled from the server-closed roster.
   if(response.startedEarly===true||s.ready&&s.joined<state.seats)applyRoster(s,s.playerId===1);
   for(const m of response.messages)await accept(m,s,now());
   if(session().ackPending)await client.ackReceived();
   // A full batch remains throttled; large backlogs are deliberately
   // drained over subsequent steps rather than flooding the relay.
   pollAt=now()+(hidden?IDLE_MS:POLL_MS);
   return response.messages.length===16;
  }
  async function step({hidden=false}={}) {
   const t=now();
   stepLive({hidden});
   if(!active||busy||t<retryAt)return snapshot();
   busy=true;
   try {
    let s=session();
    if(s.pending){
     await sendPending();
     s=session();
    }
    if(!s.pending)commitRepeat(s);
    if(t>=pollAt)await receivePending({hidden});
    else if(session().ackPending)await client.ackReceived();
    s=session();
    if(!hidden)prepareDirect(s);
    if(s.ready&&!s.pending) {
     if(roomProfiles&&state.profileLobby&&!state.startAt&&!state.profileLobby.sent&&await roomProfiles.queueProfile(client))
      state=restore(session().gameState,s.playerId,roomProfiles);
     else if(s.playerId===1&&state.earlyLocked&&rosterReady(s))sendStart();
     else if(s.playerId!==1&&!state.startAt&&(!state.profileLobby||state.profileLobby.sent)){
      if(!state.multiQueued){queue({type:'multi'},{...state,multiQueued:true});await sendPending();}
      if(!state.hostChooses&&!state.limitQueued){queue({type:'courseLimit',level:ownCourseLimit()},{...state,limitQueued:true});await sendPending();}
      if(!state.readyQueued)queue({type:'ready'},{...state,readyQueued:true});
     }
     else if(state.localResult&&!state.resultQueued)
      queue({type:'result',...state.localResult},{...state,resultQueued:true});
     else if(s.playerId!==1&&allResults()&&state.departing&&!state.departQueued)
      queue({type:'depart'},{...state,departQueued:true});
     else if(s.playerId!==1&&allResults()&&!state.receiptQueued)
      queue({type:'received'},{...state,receiptQueued:true});
     else if(!hidden&&latest&&t>=progressAt&&!state.localResult&&(s.playerId!==1||state.watchSecret||!directHealthy()&&!hasFast(s,t))) {
      queue({type:'progress',...latest},s.playerId===1?{...state,ownProgress:latest}:state);
      latest=null;progressAt=t+PROGRESS_MS;
     }else if(!hidden&&!state.localResult&&direct?.next()){
      client.queue(direct.next(),state);direct.shift();
     }
     if(session().pending)await sendPending();
    }
    issue=null;backoff=0;retryAt=0;
   } catch(e) {
    issue=safeError(e);
    if (e?.status===404 || issue==='game_or_access_unknown') {
     client.clear();active=false;state=null;resetMotion();
    } else if (issue==='client_sequence_mismatch') {
     // Requires manual intervention, not an automatic new room/sequence.
     active=false;resetMotion();
    } else {
     const retryMs=number(e?.retryAfter,0,60)?e.retryAfter*1000:0;
     backoff=Math.min(30000,Math.max(3000,backoff*2));
     retryAt=now()+Math.max(backoff,retryMs);
    }
   } finally {busy=false;}
   return snapshot();
  }
  async function close(action) {
   assertIdle();
   if(!active||session()?.playerId!==1)throw Error('race_host_only');
   const s=session();
   if(action==='finish' && !canFinish(s))
    throw Error('race_results_pending');
   busy=true;closing=true;
   try {await client[action]();active=false;state=null;reset();}
   finally {closing=false;busy=false;}
  }
  return Object.freeze({
   create(seats, config, selectedProfile) {
    if(!int(seats,2,8)||!validConfig(config))throw Error('race_invalid_config');
    if(!courses.atMost(config.level,localCourseLimit()))throw Error('race_course_locked');
    const next=initial(seats,pickConfig(config));next.levelLimit=localCourseLimit();next.meadowEdition=true;next.birdEdition=true;next.variedCourses=true;next.hostChooses=!!roomProfiles;next.longFlax=!!roomProfiles;next.spacedShelters=!!roomProfiles?.spacedShelters;
    if(roomProfiles)next.profileLobby=roomProfiles.host(seats,selectedProfile);
    return enter('create',[seats,next]);
   },
   join(invite={},selectedProfile) {
    const {gameId,joinKey}=invite;
    // The injected SDK validates standard relay IDs and separate join keys.
    // In a profiled room the invite supplies the isolated profile key and
    // the race configuration; never put the key into the API payload.
    let next=initial();next.levelLimit=localCourseLimit();
    if(roomProfiles){
     const lobby=roomProfiles.guest(invite,selectedProfile);
     const [,level,length,difficulty]=invite.rules;
     const config={level,length,difficulty};
     if(!validConfig(config))throw Error('race_invalid_config');
     const hostChooses=roomProfiles.hostChooses(invite);
     if(!hostChooses&&!courses.atMost(level,localCourseLimit()))throw Error('race_course_locked');
     next={...initial(lobby.seatCount,config),profileLobby:lobby,meadowEdition:roomProfiles.meadowRules(invite),birdEdition:roomProfiles.sharperBirds(invite),variedCourses:roomProfiles.variedCourses(invite),longFlax:roomProfiles.longFlax(invite),spacedShelters:roomProfiles.spacedShelters?.(invite)===true,hostChooses,levelLimit:hostChooses?null:localCourseLimit()};
    }
    return enter('join',[gameId,joinKey,next]);
   },
   resume(){assertIdle();activate();return snapshot();},
   invitation(){
    const s=active?session():null;
    return s?.playerId===1&&s.joinKey&&!state.profileLobby?{gameId:s.gameId,joinKey:s.joinKey}:null;
   },
   invitationLink(page){
    const s=active?session():null;
    return s?.playerId===1&&s.joinKey&&state.profileLobby?roomProfiles.link(s,state.profileLobby,state.config,page,state.meadowEdition,state.birdEdition,state.variedCourses,state.hostChooses,state.longFlax,state.spacedShelters):null;
   },
   start(){
    assertIdle();
    const s=session();
    if(!canStart(s))throw Error('race_not_ready');
    if(rosterReady(s))return sendStart();
    busy=true;
    return (async()=>{
     try{await client.startWithJoined(s.joined);applyRoster(session(),true);pollAt=0;}
     finally{busy=false;}
    })();
   },
   async repeat(level){
    assertIdle();
    if(!active||!canFinish(session())||!supportsRounds()||!allowed(level,commonCourseLimit())||
       !int(state.round+1,2,Number.MAX_SAFE_INTEGER))throw Error('race_not_ready');
    busy=true;
    try{
     // Recheck the room before scheduling, not merely the last painted UI:
     // a guest may explicitly leave after sending their result receipt.
     if(await receivePending()||!canFinish(session())||!supportsRounds()||!allowed(level,commonCourseLimit()))throw Error('race_not_ready');
     const config={...state.config,level},startAt=now()+START_DELAY,round=state.round+1;
     queue({type:'start',startAt,seats:state.seats,config,round},{...state,roundDraft:{config,startAt,round}});
     return startAt;
    }finally{busy=false;}
   },
   depart(){
    if(!active||session()?.playerId===1||!state.startAt||!state.localResult)return false;
    const next={...state,departing:true};
    client.saveGameState(next);state=next;return true;
   },
   allowWatch({module,base}={}){
    const s=active?session():null;
    if(s?.playerId!==1||!s.watchKey||!module)throw Error('race_host_only');
    const watchSecret=state.watchSecret||module.newKey();
    const url=module.createInvite('hamster',base,s.gameId,s.watchKey,watchSecret);
    if(!state.watchSecret){const next={...state,watchSecret};client.saveGameState(next);state=next;}
    return url;
   },
   watchState(){
    const s=active?session():null;
    if(!state?.watchSecret||s?.playerId!==1||!s.watchKey||s.pending||!state.startAt)return null;
    return {gameId:s.gameId,token:s.token,secret:state.watchSecret,through:Math.max(s.receivedThrough,state.watchThrough),
     data:{v:1,round:state.round,level:state.config.level,runners:Array.from({length:state.seats},(_,i)=>{
      const r=i===0?{result:state.localResult,progress:state.ownProgress}:state.runners[i+1];
      const result=r?.result,progress=r?.progress;
      return [result?.x??progress?.x??0,result?.outcome??null,result?.elapsedMs??null,result?.points??null];
     })}};
   },
   progress({elapsedMs,x,y,pose}={},{hidden=false}={}){
    const t=now();
    if(!active||closing||!state.startAt||t<state.startAt||state.localResult)return false;
    const sample={elapsedMs:Math.round(elapsedMs),x:Math.round(x),y:Math.round(y),pose};
    if(!validSample(sample)||!number(elapsedMs,0,MAX_ELAPSED)||
       !number(x,0,10000)||!number(y,-400,400)||sample.elapsedMs>elapsedNow(t)+30000||
       (sampleNow&&sample.elapsedMs<sampleNow.elapsedMs))return false;
    latest=sample;sampleNow=sample;sampleAt=t;if(!hidden)direct?.send(sample);stepLive({hidden});return true;
   },
   result(elapsedMs,outcome,metrics){
    // Persist synchronously even if a poll is awaiting the network. The shared
    // client commits its response against the current session, not a stale copy.
    const t=now(), r={elapsedMs:Math.round(elapsedMs),outcome,...(metrics?{x:Math.round(metrics.x),points:metrics.points}:{})};
    if(!active||closing||!state.startAt||t<state.startAt||state.localResult||!number(elapsedMs,0,MAX_ELAPSED)||
       !validResult(r)||r.elapsedMs>elapsedNow(t)+30000)return false;
    const next={...state,localResult:r};
    client.saveGameState(next);state=next;latest=null;sampleNow=null;live?.suspend();return true;
   },
   step,snapshot,stepLive,
   directStatus:directMode,
   motionStatus(){
    const t=now(),s=session();
    if(directMode()==='direct')return 'direct';
    if(motion&&s&&state&&Array.from({length:state.seats},(_,i)=>i+1).some(i=>i!==s.playerId&&!state.runners[i]?.result&&motion.ready(i,t)))return 'live';
    return directMode();
   },
   motionPosition(seat,baseline){
    if(!state?.startAt||!motion)return baseline;
    const t=now(),p=directMode()==='direct'?direct?.position(null,elapsedNow(t)+30000):null;
    return motion.position(seat,baseline,t,p);
   },
   directPosition(pos){return state?.startAt?direct?.position(pos,elapsedNow(now())+30000)??pos:pos;},
   stop(){assertIdle();active=false;state=null;reset();},
   leave(){assertIdle();client.clear();active=false;state=null;reset();},
   abort(){return close('abort');},
   finish(){return close('finish');}
  });
 }
 return Object.freeze({encode,decode,createController,timing:Object.freeze({POLL_MS,IDLE_MS,PROGRESS_MS,START_DELAY})});
});
