/* Hamsterrennen relay prototype. This is a separate, optional network mode.
 * Inject Game4M3Relay.createClient({storageKey: ...}) using a dedicated key.
 * In the confirmed online dialog only: await race.create(seats, config),
 * await race.join({gameId, joinKey}), or race.resume(). No methods make
 * requests merely by loading the script, opening the dialog or constructing.
 * UI drives await race.step({hidden: document.hidden}) (e.g. every 250 ms;
 * the controller throttles actual network requests) and reads race.snapshot().
 * Host shares race.invitation() deliberately and calls race.start() when
 * canStart=true. Test/prototype expects a full room; no early start.
 * config = {level:0..11, length: 'short'|'regular'|'long'|'veryLong',
 * difficulty:'easy'|'normal'|'hard'|'extreme'}; clock is epoch milliseconds.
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
 const api = factory();
 if (typeof module === 'object' && module.exports) module.exports = api;
 else root.HamsterRaceOnline = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
 const VERSION = 1, WIRE = 'h1:', POLL_MS = 2200, IDLE_MS = 6000, PROGRESS_MS = 4500;
 const START_DELAY = 10000, MAX_ELAPSED = 20 * 60 * 1000;
 const LENGTHS = ['short','regular','long','veryLong'], DIFFICULTIES = ['easy','normal','hard','extreme'];
 const POSES = ['run','climb','drop','tunnel','hide','wheel','raft'];
 const RESULTS = ['finished','out'];
 const int = (v, min, max) => Number.isSafeInteger(v) && v >= min && v <= max;
 const number = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
 const seat = v => int(v, 1, 8);
 const time = v => int(v, 1, 8640000000000000);
 const elapsed = v => int(v, 0, MAX_ELAPSED);
 const validConfig = c => c && int(c.level, 0, 11) && LENGTHS.includes(c.length) && DIFFICULTIES.includes(c.difficulty);
 const pickConfig = c => ({level:c.level, length:c.length, difficulty:c.difficulty});
 const validSample = p => p && elapsed(p.elapsedMs) && int(p.x, 0, 10000) &&
    int(p.y, -400, 400) && POSES.includes(p.pose);
 const validResult = r => r && elapsed(r.elapsedMs) && RESULTS.includes(r.outcome);
 function decode(raw) {
  if (typeof raw !== 'string' || raw.length > 100 || !raw.startsWith(WIRE)) return null;
  let a;
  try { a = JSON.parse(raw.slice(WIRE.length)); } catch (_) { return null; }
  if (!Array.isArray(a)) return null;
  if (a[0] === 'w' && a.length === 1) return {type:'ready'};
  if (a[0] === 's' && a.length === 6 && time(a[1]) && int(a[2], 2, 8) &&
      int(a[4],0,LENGTHS.length-1) && int(a[5],0,DIFFICULTIES.length-1)) {
   const config = {level:a[3], length:LENGTHS[a[4]], difficulty:DIFFICULTIES[a[5]]};
   if (validConfig(config)) return {type:'start', startAt:a[1], seats:a[2], config};
  }
  if (a[0] === 'p' && a.length === 5 && int(a[4],0,POSES.length-1)) {
   const sample = {elapsedMs:a[1], x:a[2], y:a[3], pose:POSES[a[4]]};
   if (validSample(sample)) return {type:'progress', ...sample};
  }
  if (a[0] === 'f' && a.length === 3 && int(a[2],0,RESULTS.length-1)) {
   const r = {elapsedMs:a[1], outcome:RESULTS[a[2]]};
   if (validResult(r)) return {type:'result', ...r};
  }
  return null;
 }
 function encode(event) {
  let a;
  switch (event?.type) {
   case 'ready': a = ['w']; break;
   case 'start':
    if (validConfig(event.config)) a=['s',event.startAt,event.seats,event.config.level,
      LENGTHS.indexOf(event.config.length),DIFFICULTIES.indexOf(event.config.difficulty)];
    break;
   case 'progress':
    a=['p',event.elapsedMs,event.x,event.y,POSES.indexOf(event.pose)]; break;
   case 'result':
    a=['f',event.elapsedMs,RESULTS.indexOf(event.outcome)]; break;
  }
  if (!a) throw Error('race_invalid_message');
  const raw = WIRE + JSON.stringify(a);
  if (!decode(raw)) throw Error('race_invalid_message');
  return raw;
 }
 const safeError = e => {
  const known = ['game_or_access_unknown','client_sequence_mismatch','invalid_response',
   'network_error','request_timeout','message_queue_full','rate_limited','storage_unavailable'];
  return known.includes(e?.code) ? e.code : 'relay_request_failed';
 };
 function initial(seats=0, config=null) {
  return {version:VERSION, seats, config, ready:[], readyQueued:false,
   startAt:0, localResult:null, resultQueued:false, runners:{}};
 }
 function restore(s, localSeat) {
  if (s?.version !== VERSION) throw Error('race_saved_state_invalid');
  if (localSeat === 1 && (!int(s.seats,2,8) || !validConfig(s.config)))
   throw Error('race_saved_state_invalid');
  if (s.startAt && (!time(s.startAt) || !int(s.seats,2,8) || s.seats<localSeat || !validConfig(s.config)))
   throw Error('race_saved_state_invalid');
  const d=initial(int(s.seats,2,8)?s.seats:0,validConfig(s.config)?pickConfig(s.config):null);
  d.ready=Array.isArray(s.ready)?[...new Set(s.ready.filter(n=>seat(n)&&n<=d.seats&&n!==1))]:[];
  d.readyQueued=s.readyQueued===true;
  d.startAt=s.startAt||0;
  if (d.startAt) {
   if (validResult(s.localResult)) d.localResult={elapsedMs:s.localResult.elapsedMs,outcome:s.localResult.outcome};
   d.resultQueued=!!d.localResult && s.resultQueued===true;
   for (let i=1;i<=d.seats;i++) {
    if (i===localSeat) continue;
    const r=s.runners?.[i];
    if (validSample(r?.progress) || validResult(r?.result)) {
     const entry=d.runners[i]={};
     if (validSample(r.progress)) entry.progress={elapsedMs:r.progress.elapsedMs,x:r.progress.x,y:r.progress.y,pose:r.progress.pose};
     if (validResult(r.result)) entry.result={elapsedMs:r.result.elapsedMs,outcome:r.result.outcome};
    }
   }
  }
  return d;
 }
 function createController(client,{now=Date.now}={}) {
  let active=false, busy=false, closing=false, state=null, issue=null, pollAt=0, retryAt=0, backoff=0, progressAt=0, latest=null;
  const session=()=>client.getSession();
  const assertIdle=()=>{if(busy)throw Error('race_busy');};
  const reset=()=>{
   issue=null; pollAt=0; retryAt=0; backoff=0; progressAt=0; latest=null;
  };
  function activate() {
   const s=session();
   if (!seat(s?.playerId)) throw Error('race_missing_session');
   state=restore(s.gameState,s.playerId); reset(); active=true;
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
  function canStart(s) {
   return !!(active && s?.playerId===1 && s.ready && s.joined===state.seats &&
    !s.pending && !state.startAt && state.ready.length===state.seats-1);
  }
  function snapshot() {
   const s=active?session():null, t=now();
   return {active, issue, retryAt, seat:s?.playerId??null, joined:s?.joined??0,
    readyGuests:state?.ready.length??0, seats:state?.seats??0, startAt:state?.startAt??0,
    phase:!active?'closed':state.startAt?(t<state.startAt?'countdown':state.localResult?'result':'race'):'lobby',
    canStart:canStart(s), config:state?.config?pickConfig(state.config):null,
    runners:JSON.parse(JSON.stringify(state?.runners??{})),
    localResult:state?.localResult?{...state.localResult}:null};
  }
  function accept(m, s, t) {
   const next=restore(state,s.playerId), from=m.from, event=decode(m.data);
   if (event && seat(from) && from!==s.playerId) {
    if (event.type==='ready' && s.playerId===1 && !next.startAt &&
        from<=next.seats && !next.ready.includes(from)) next.ready.push(from);
    if (event.type==='start' && from===1 && !next.startAt && s.ready &&
        event.seats===s.joined && event.seats>=s.playerId &&
        event.startAt<=t+START_DELAY+30000 && event.startAt>=t-MAX_ELAPSED) {
     next.startAt=event.startAt;next.seats=event.seats;next.config=event.config;
    }
    if (next.startAt && from<=next.seats && ['progress','result'].includes(event.type) &&
        t>=next.startAt-30000 && event.elapsedMs<=t-next.startAt+30000) {
     const r=next.runners[from]??{};
     if (!r.result && event.elapsedMs>=(r.progress?.elapsedMs??0)) {
      if(event.type==='result')r.result={elapsedMs:event.elapsedMs,outcome:event.outcome};
      else if (!r.progress || event.elapsedMs>r.progress.elapsedMs)
       r.progress={elapsedMs:event.elapsedMs,x:event.x,y:event.y,pose:event.pose};
      next.runners[from]=r;
     }
    }
   }
   client.accept(m.id,next);state=next;
  }
  function queue(event,next) {
   client.queue(encode(event),next);state=next;
  }
  async function step({hidden=false}={}) {
   const t=now();
   if(!active||busy||t<retryAt)return snapshot();
   busy=true;
   try {
    let s=session();
    if(s.pending){
     await client.sendPending();
     s=session();
    }
    if (t>=pollAt) {
     const response=await client.poll();s=session();
     for(const m of response.messages) accept(m,s,now());
     // A full batch remains throttled; large backlogs are deliberately
     // drained over subsequent steps rather than flooding the relay.
     pollAt=now()+(hidden?IDLE_MS:POLL_MS);
    }
    if(session().ackPending)await client.ackReceived();
    if(s.ready&&!s.pending) {
     if(s.playerId!==1&&!state.readyQueued&&!state.startAt)
      queue({type:'ready'},{...state,readyQueued:true});
     else if(state.localResult&&!state.resultQueued)
      queue({type:'result',...state.localResult},{...state,resultQueued:true});
     else if(!hidden&&latest&&t>=progressAt&&!state.localResult) {
      queue({type:'progress',...latest},state);
      latest=null;progressAt=t+PROGRESS_MS;
     }
     if(session().pending)await client.sendPending();
    }
    issue=null;backoff=0;retryAt=0;
   } catch(e) {
    issue=safeError(e);
    if (e?.status===404 || issue==='game_or_access_unknown') {
     client.clear();active=false;state=null;latest=null;
    } else if (issue==='client_sequence_mismatch') {
     // Requires manual intervention, not an automatic new room/sequence.
     active=false;latest=null;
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
   if(action==='finish' && (!state.localResult || !state.resultQueued ||
       s.pending || s.ackPending || Object.values(state.runners).filter(r=>r.result).length!==state.seats-1))
    throw Error('race_results_pending');
   busy=true;closing=true;
   try {await client[action]();active=false;state=null;reset();}
   finally {closing=false;busy=false;}
  }
  return Object.freeze({
   create(seats, config) {
    if(!int(seats,2,8)||!validConfig(config))throw Error('race_invalid_config');
    return enter('create',[seats,initial(seats,pickConfig(config))]);
   },
   join({gameId,joinKey}={}) {
    // IDs and join keys are validated by the injected relay's public SDK.
    return enter('join',[gameId,joinKey,initial()]);
   },
   resume(){assertIdle();activate();return snapshot();},
   invitation(){
    const s=active?session():null;
    return s?.playerId===1&&s.joinKey?{gameId:s.gameId,joinKey:s.joinKey}:null;
   },
   start(){
    assertIdle();
    if(!canStart(session()))throw Error('race_not_ready');
    const startAt=now()+START_DELAY;
    queue({type:'start',startAt,seats:state.seats,config:state.config},{...state,startAt});
    return startAt;
   },
   progress({elapsedMs,x,y,pose}={}){
    const t=now();
    if(!active||closing||!state.startAt||t<state.startAt||state.localResult)return false;
    const sample={elapsedMs:Math.round(elapsedMs),x:Math.round(x),y:Math.round(y),pose};
    if(!validSample(sample)||!number(elapsedMs,0,MAX_ELAPSED)||
       !number(x,0,10000)||!number(y,-400,400)||sample.elapsedMs>elapsedNow(t)+30000||
       (latest&&sample.elapsedMs<latest.elapsedMs))return false;
    latest=sample;return true;
   },
   result(elapsedMs,outcome){
    // Persist synchronously even if a poll is awaiting the network. The shared
    // client commits its response against the current session, not a stale copy.
    const t=now(), r={elapsedMs:Math.round(elapsedMs),outcome};
    if(!active||closing||!state.startAt||t<state.startAt||state.localResult||!number(elapsedMs,0,MAX_ELAPSED)||
       !validResult(r)||r.elapsedMs>elapsedNow(t)+30000)return false;
    const next={...state,localResult:r};
    client.saveGameState(next);state=next;latest=null;return true;
   },
   step,snapshot,
   stop(){assertIdle();active=false;state=null;reset();},
   leave(){assertIdle();client.clear();active=false;state=null;reset();},
   abort(){return close('abort');},
   finish(){return close('finish');}
  });
 }
 return Object.freeze({encode,decode,createController,timing:Object.freeze({POLL_MS,IDLE_MS,PROGRESS_MS,START_DELAY})});
});
