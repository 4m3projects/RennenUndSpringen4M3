/* Small synthesized sound effects. No audio files, streaming or background music. */
const RaceSound=(()=>{
 'use strict';
 const cues={
  count:[[560,0,.11,'sine',.16]],go:[[660,0,.075,'triangle',.13],[880,.085,.16,'triangle',.18]],
  point:[[765,0,.08,'sine',.10],[920,.07,.07,'sine',.076]],
  step:[[115,0,.052,'triangle',.14,75]],woodStep:[[205,0,.062,'triangle',.16,129]],wheelStep:[[235,0,.055,'triangle',.10,132]],
  nibble:[[385,0,.050,'triangle',.11,215],[460,.15,.046,'triangle',.11,290],[405,.32,.052,'triangle',.10,233],[320,.50,.045,'triangle',.09,205]],
  climb:[[270,0,.06,'triangle',.15],[390,.055,.10,'triangle',.13]],
  land:[[114,0,.07,'triangle',.18,62]],
  dig:[[130,0,.11,'sine',.19,64]],tunnelOut:[[158,0,.075,'sine',.13,92]],
  hide:[[365,0,.08,'sine',.15,190]],
  wheel:[[140,0,.07,'triangle',.12],[285,.055,.08,'triangle',.10]],
  raft:[[185,0,.08,'sine',.15],[130,.052,.11,'sine',.14]],
  // Two falling, slightly raspy calls at the start of the dive.
  dive:[[2290,0,.21,'triangle',.30,1260],[4450,.006,.155,'sine',.10,2580],
    [1950,.204,.23,'triangle',.25,930],[3730,.209,.16,'sine',.08,2020]],
  owlDive:[[410,0,.24,'sine',.22,255],[610,.008,.18,'triangle',.043,376],
    [360,.29,.26,'sine',.16,218],[546,.30,.18,'triangle',.039,310]],
  catCaught:[[183,0,.15,'triangle',.13,112],[205,.18,.10,'triangle',.08,125]],
  splash:[[255,0,.20,'sawtooth',.095,56],[195,.033,.14,'triangle',.09,85]],
  waterPaddle:[[370,0,.086,'sine',.055,135],[670,.041,.046,'sine',.025,410]],
  ringSplash:[[480,0,.094,'triangle',.055,250],[317,.017,.155,'sine',.078,108]],
  shoreDrip:[[580,0,.056,'sine',.048,365],[790,.094,.049,'sine',.037,525]],
  waterShake:[[630,.027,.049,'sine',.045,335],[1040,.11,.041,'sine',.035,710],[700,.16,.054,'sine',.042,405]],
  waterShakeSoft:[[770,.033,.047,'sine',.026,520],[970,.14,.036,'sine',.019,690]],
  caught:[[474,0,.11,'triangle',.13,370],[318,.11,.14,'triangle',.14,227]],
  finish:[[72,0,.055,'triangle',.21,48],[523,.03,.11,'triangle',.18],[659,.135,.11,'triangle',.18],[784,.23,.12,'triangle',.18],[1047,.34,.23,'triangle',.20],[784,.34,.20,'sine',.12],[1319,.38,.16,'sine',.09]]
 };
 // Filtered noise adds texture without downloading samples.
 const textures={
  catAlert:[[0,.32,3300,.18],[.23,.16,2200,.13]],
  flaxPull:[[0,.09,1900,.14],[.07,.11,1460,.11]],
  sand:[[0,.18,1950,.19],[.24,.19,1550,.18],[.55,.20,2050,.17]],
  step:[[0,.083,1150,.26]],woodStep:[[0,.063,2150,.19]],wheelStep:[[0,.072,1700,.16]],
  dig:[[0,.13,1100,.29],[.085,.11,1450,.26],[.17,.145,960,.25]],
  tunnelStep:[[0,.095,620,.23]],tunnelOut:[[0,.15,1600,.26]],
  land:[[0,.10,870,.18]],raft:[[0,.15,1700,.17]],raftOff:[[0,.15,1900,.18]],
  wheel:[[0,.10,1750,.15]],hide:[[0,.11,2200,.15]],splash:[[0,.27,1300,.3]],
  waterPaddle:[[0,.115,1840,.095],[.060,.073,2570,.055]],
  ringSplash:[[0,.19,1400,.19],[.048,.095,2490,.092]],
  shoreDrip:[[.014,.09,2180,.066]],
  waterShake:[[0,.064,3650,.13],[.066,.072,4140,.12],[.133,.075,3560,.105],[.198,.083,3110,.074]],
  waterShakeSoft:[[0,.080,3590,.077],[.075,.088,4030,.054],[.151,.075,3310,.040]],
  dive:[[0,.19,2800,.23],[.206,.21,2250,.19]],
 };
 function create(makeContext=()=>new (globalThis.AudioContext||globalThis.webkitAudioContext)()){
  let ctx=null,master=null,noise=null,enabled=false;
  function arm(){
   if(!enabled)return;
   try{
    if(!ctx){ctx=makeContext();master=ctx.createGain();master.gain.value=.44;master.connect(ctx.destination);}
    if(ctx.state==='suspended')return Promise.resolve(ctx.resume()).catch(()=>{});
   }catch{}
  }
  function setEnabled(on){
   enabled=!!on;
   if(master){master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setTargetAtTime(enabled?.44:0,ctx.currentTime,.01);}
  }
  function rustle(offset,duration,frequency,volume){
   if(!ctx.createBuffer||!ctx.createBufferSource||!ctx.createBiquadFilter)return;
   if(!noise){
    noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.32),ctx.sampleRate);
    const samples=noise.getChannelData(0);let seed=1209;
    for(let i=0;i<samples.length;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;samples[i]=seed/2147483648;}
   }
   const start=ctx.currentTime+offset, source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
   source.buffer=noise;filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=.75;
   gain.gain.setValueAtTime(.0001,start);
   gain.gain.exponentialRampToValueAtTime(volume,start+.007);
   gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
   source.connect(filter);filter.connect(gain);gain.connect(master);
   source.start(start);source.stop(start+duration+.01);
   source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
  }
  function play(name){
   if(!enabled||!master||ctx.state!=='running')return;
   const now=ctx.currentTime;
   for(const cue of textures[name]||[])rustle(...cue);
   for(const [hz,offset,duration,type,volume,end] of cues[name]||[]){
    const o=ctx.createOscillator(),g=ctx.createGain(),start=now+offset;
    o.type=type;o.frequency.setValueAtTime(hz,start);
    if(end)o.frequency.exponentialRampToValueAtTime(end,start+duration);
    g.gain.setValueAtTime(.0001,start);
    g.gain.exponentialRampToValueAtTime(volume,start+.013);
    g.gain.exponentialRampToValueAtTime(.0001,start+duration);
    o.connect(g);g.connect(master);o.start(start);o.stop(start+duration+.01);
    o.onended=()=>{o.disconnect();g.disconnect();};
   }
  }
  return {arm,setEnabled,play};
 }
 function transitions(before,p,waterCues=[],sandPause=0,flaxPause=0){
  if(before.finished===null&&p.finished!==null)return ['finish'];
  if(before.effect!==p.effect&&p.effect)return [p.effect==='water'?'splash':p.effect==='cat'?'catCaught':'caught'];
  if(p.effect==='water'){
   // Schedule each sound once on the same clock as its animation. If a
   // delayed frame crosses several cues, do not replay a stack of noise.
   let sound='';
   for(const [at,key] of waterCues)if(before.effectTime<at&&p.effectTime>=at)sound=key;
   return sound?[sound]:[];
  }
  if(!(before.cat>=0)&&p.cat>=0)return ['catAlert'];
  if(before.eagle<0&&p.eagle>=0)return ['dive'];
  if(!before.hidden&&p.hidden)return ['hide'];
  if(before.tunnel<0&&p.tunnel>=0)return ['dig'];
  if(before.tunnel>=0&&p.tunnel<0)return ['tunnelOut'];
  if(before.sandUntil==null&&p.sandUntil!=null)return ['sand'];
  if(sandPause>0&&p.sandUntil!=null&&p.sandUntil===before.sandUntil){
   const turn=p.sandUntil-sandPause/2;
   if(before.elapsed<turn&&p.elapsed>=turn)return ['sand'];
  }
  if(before.flaxUntil==null&&p.flaxUntil!=null)return [flaxPause>0?'flaxPull':'nibble'];
  if(flaxPause>0&&p.flaxUntil!=null&&p.flaxUntil===before.flaxUntil){
   const beats=flaxPause>2?[.36,.63]:[.36];
   if(beats.some(phase=>{const chew=p.flaxUntil-flaxPause*(1-phase);return before.elapsed<chew&&p.elapsed>=chew;}))return ['nibble'];
  }
  if(before.climb<0&&p.climb>=0)return ['climb'];
  if(before.wheel<0&&p.wheel>=0)return ['wheel'];
  if(before.bridge<0&&p.bridge>=0)return ['raft'];
  if(before.bridge>=0&&p.bridge<0)return ['raftOff'];
  if(before.land<=0&&p.land>0)return ['land'];
  if(p.moving&&!p.effect&&!p.hidden&&p.climb<0&&p.drop<0&&p.bridge<0){
   const underground=p.tunnel>=0,onWheel=p.wheel>=0;
   const beat=underground?Math.PI*2:onWheel?Math.PI*1.35:Math.PI;
   if(p.step>before.step&&Math.floor(p.step/beat)>Math.floor(before.step/beat)){
    return [underground?'tunnelStep':onWheel?'wheelStep':p.ledge>=0?'woodStep':'step'];
   }
  }
  return [];
 }
 function snapshot(p){const {finished,effect,effectTime,elapsed,eagle,hidden,tunnel,climb,wheel,bridge,land,step,flaxUntil,sandUntil,cat}=p;return {finished,effect,effectTime,elapsed,eagle,hidden,tunnel,climb,wheel,bridge,land,step,flaxUntil,sandUntil,cat};}
 return {create,transitions,snapshot};
})();
if(typeof module!=='undefined')module.exports=RaceSound;
