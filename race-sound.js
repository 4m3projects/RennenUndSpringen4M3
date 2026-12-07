/* Small synthesized sound effects. No audio files, streaming or background music. */
const RaceSound=(()=>{
 'use strict';
 const cues={
  count:[[560,0,.11,'sine',.16]],go:[[660,0,.075,'triangle',.13],[880,.085,.16,'triangle',.18]],
  step:[[110,0,.044,'triangle',.09,65]],
  climb:[[270,0,.06,'triangle',.15],[390,.055,.10,'triangle',.13]],
  land:[[114,0,.07,'triangle',.18,62]],
  dig:[[190,0,.11,'sawtooth',.09,70],[95,.06,.10,'sine',.12,45]],
  hide:[[365,0,.08,'sine',.15,190]],
  wheel:[[140,0,.07,'triangle',.12],[285,.055,.08,'triangle',.10]],
  raft:[[185,0,.08,'sine',.15],[130,.052,.11,'sine',.14]],
  dive:[[1320,0,.16,'triangle',.13,590],[1150,.16,.13,'sine',.12,490]],
  splash:[[255,0,.20,'sawtooth',.095,56],[195,.033,.14,'triangle',.09,85]],
  caught:[[474,0,.11,'triangle',.13,370],[318,.11,.14,'triangle',.14,227]],
  finish:[[72,0,.055,'triangle',.21,48],[523,.03,.11,'triangle',.18],[659,.135,.11,'triangle',.18],[784,.23,.12,'triangle',.18],[1047,.34,.23,'triangle',.20],[784,.34,.20,'sine',.12],[1319,.38,.16,'sine',.09]]
 };
 function create(makeContext=()=>new (globalThis.AudioContext||globalThis.webkitAudioContext)()){
  let ctx=null,master=null,enabled=false;
  function arm(){
   if(!enabled)return;
   try{
    if(!ctx){ctx=makeContext();master=ctx.createGain();master.gain.value=.44;master.connect(ctx.destination);}
    if(ctx.state==='suspended')Promise.resolve(ctx.resume()).catch(()=>{});
   }catch{}
  }
  function setEnabled(on){
   enabled=!!on;
   if(master){master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setTargetAtTime(enabled?.44:0,ctx.currentTime,.01);}
  }
  function play(name){
   if(!enabled||!master||ctx.state!=='running')return;
   const now=ctx.currentTime;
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
 function transitions(before,p){
  if(before.finished===null&&p.finished!==null)return ['finish'];
  if(before.effect!==p.effect&&p.effect)return [p.effect==='water'?'splash':'caught'];
  if(before.eagle<0&&p.eagle>=0)return ['dive'];
  if(!before.hidden&&p.hidden)return ['hide'];
  if(before.tunnel<0&&p.tunnel>=0)return ['dig'];
  if(before.climb<0&&p.climb>=0)return ['climb'];
  if(before.wheel<0&&p.wheel>=0)return ['wheel'];
  if(before.bridge<0&&p.bridge>=0)return ['raft'];
  if(before.land<=0&&p.land>0)return ['land'];
  return [];
 }
 function snapshot(p){const {finished,effect,eagle,hidden,tunnel,climb,wheel,bridge,land}=p;return {finished,effect,eagle,hidden,tunnel,climb,wheel,bridge,land};}
 return {create,transitions,snapshot};
})();
if(typeof module!=='undefined')module.exports=RaceSound;
