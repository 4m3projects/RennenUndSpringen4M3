/* A replay is only a display track, never a second physics simulation. */
const RaceGhost=(()=>{
'use strict';
const CAP=1100;
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const create=()=>({gap:95,frames:[]});
function snapshot(p,time){
 const flags=(p.moving?1:0)|(p.hidden?2:0)|(p.caught?4:0)|(p.safe?8:0)|(p.flaxUntil!=null?16:0)|(p.sandUntil!=null?32:0);
 return [Math.round(time*1000),Math.round(p.x*10),Math.round(p.y*10),p.face<0?-1:1,Math.round(p.step*10),flags,
  Math.round((p.motion||0)*100),p.wheel,p.drop,p.climb,p.tunnel,p.bridge,Math.round((p.wheelCharge||0)*100),p.ledge];
}
function sample(trace,p,time,force=false){
 const f=snapshot(p,time), last=trace.frames.at(-1),delta=last?f[0]-last[0]:Infinity;
 if(delta<0||(!force&&delta<trace.gap))return false;
 if(delta===0){trace.frames[trace.frames.length-1]=f;return true;}
 if(trace.frames.length>=CAP){
  trace.frames=trace.frames.filter((_,i)=>!(i%2));
  trace.gap=Math.min(1800000,trace.gap*2);
 }
 trace.frames.push(f);return true;
}
function restore(trace,xMax){
 if(!trace||!Number.isFinite(trace.gap)||trace.gap<50||!Array.isArray(trace.frames)||trace.frames.length>CAP+1)return create();
 let prior=-1;
 const frames=[];
 for(const a of trace.frames){
  if(!Array.isArray(a)||a.length!==14||!a.every(Number.isFinite)||a[0]<=prior||a[1]<0||a[1]>xMax*10+2||Math.abs(a[2])>2000)continue;
  frames.push(a);prior=a[0];
 }
 return {gap:trace.gap,frames};
}
function at(trace,time,fur){
 const fs=trace?.frames;
 if(!fs?.length)return null;
 const ms=Math.round(time*1000), last=fs.at(-1);
 let lo=0,hi=fs.length-1;
 while(lo<hi){const m=Math.floor((lo+hi+1)/2);if(fs[m][0]<=ms)lo=m;else hi=m-1;}
 const a=fs[lo],b=fs[lo+1]||a,f=a===b?0:clamp((ms-a[0])/(b[0]-a[0]),0,1);
 const mix=i=>a[i]+(b[i]-a[i])*f;
 const completed=ms>=last[0];
 return {fur,x:mix(1)/10,y:mix(2)/10,face:a[3],step:mix(4)/10,moving:!completed&&!!(a[5]&1),hidden:!!(a[5]&2),
  caught:!!(a[5]&4),safe:!!(a[5]&8),motion:mix(6)/100,wheel:a[7],drop:a[8],climb:a[9],tunnel:a[10],bridge:a[11],wheelCharge:mix(12)/100,ledge:a[13],
  land:0,ghostNibble:!completed&&!!(a[5]&16),ghostRolling:!completed&&!!(a[5]&32),elapsed:Math.min(ms,last[0])/1000,ghost:true};
}
function compare(trace,time,runner){
 const terminalAt=runner.caught&&runner.effect?Math.max(0,runner.elapsed-(runner.effectTime||0)):runner.elapsed;
 // Keep the end of the run at impact, not at the animated splash/flight endpoint.
 if(runner.caught&&time>=terminalAt){
  return {...at(trace,terminalAt,runner.fur),fur:runner.fur,x:runner.effect?runner.failedAt:runner.x,
   y:runner.failedY??0,face:runner.face,elapsed:terminalAt,ghost:true,ghostOut:true,
   moving:false,caught:false,hidden:false,climb:-1,drop:-1,ledge:-1,tunnel:-1,bridge:-1,wheel:-1,ghostRolling:false,ghostNibble:false};
 }
 return at(trace,time,runner.fur);
}
function places(lanes){
 const sorted=[...lanes].sort((a,b)=>Number(!!a.out)-Number(!!b.out)||b.x-a.x);
 const result=new Map;
 let rank=0,previous;
 sorted.forEach((lane,i)=>{
  if(!previous||Math.abs(lane.x-previous.x)>.15||!!lane.out!==!!previous.out)rank=i+1;
  result.set(lane.i,rank);previous=lane;
 });
 return result;
}
return {create,sample,restore,at,compare,places};
})();
if(typeof module!=='undefined')module.exports=RaceGhost;
