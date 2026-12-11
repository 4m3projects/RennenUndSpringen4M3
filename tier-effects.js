/* Local audio and the finish burst are presentation only. */
;((root)=>{
'use strict';
const rescueCues=[.55,.88,1.21,1.54];
const crosses=(a,b,t)=>a<t&&b>=t;
function snapshot(g){
 const {s,time,stride,speed,jumpTime,stars,hit,impact,hitSerial,recoveryTime,boardTime}=g;
 return {s,time,stride,speed,jumpTime,stars,hit,impact,hitSerial,recoveryTime,boardTime};
}
function cues(before,g,race){
 if(!before||g.done||g.time<=before.time)return [];
 const waterStart=before.recoveryTime==null&&g.recoveryTime!=null;
 const hit=g.impact>0&&(g.hit!==before.hit||g.hitSerial>before.hitSerial||g.impact>before.impact+.065);
 if(waterStart||hit)return [waterStart||['pond','ditch'].includes(g.hit)?'splash':'caught'];
 if(g.recoveryTime!=null){
  const from=before.recoveryTime??0,to=g.recoveryTime;
  const h=race.featureAt(g.course,g.s),r=race.raftRescuePose(h,g),old=race.raftRescuePose(h,before);
  if(r?.climbing&&!old?.climbing)return ['climb'];
  if(r?.swimming&&rescueCues.some(t=>crosses(from,to,t)))return ['waterPaddle'];
  return [];
 }
 if(g.boardTime!=null){
  if(before.boardTime==null)return ['woodStep'];
  return crosses(before.boardTime,g.boardTime,race.raftBoardTime*.66)?['raft']:[];
 }
 if(before.recoveryTime!=null)return ['woodStep'];
 if(before.boardTime!=null)return [];
 if(g.jumpTime>0&&before.jumpTime<=0)return ['climb'];
 if(g.jumpTime<=0&&before.jumpTime>0)return [race.platformAt(race.featureAt(g.course,g.s),g.s,g.lane,g.time)?'woodStep':'land'];
 if(g.stars>before.stars||Math.floor(g.s/race.total)>Math.floor(before.s/race.total))return ['point'];
 return g.speed>1&&g.jumpTime<=0&&Math.floor(g.stride/2.5)>Math.floor(before.stride/2.5)?['step']:[];
}
function create(race,sound,box,reduce,doc=root.document){
 let before=null,count=0,ended=false,timer;
 const colors=['#f5bb34','#7e49b3','#30ad74','#277ac6','#e65655','#fff6cf'];
 function reset(){
  before=null;count=0;ended=false;clearTimeout(timer);box.replaceChildren();
 }
 function countdown(number){
  if(number<1||number>5||number===count)return;
  count=number;sound.play('count');
 }
 function go(g){before=snapshot(g);sound.play('go');}
 function step(g){
  cues(before,g,race).forEach(name=>sound.play(name));before=snapshot(g);
 }
 function finish(won){
  if(ended)return;
  ended=true;sound.play(won?'finish':'point');
  if(!won||reduce.matches)return;
  const pieces=doc.createDocumentFragment();
  for(let i=0;i<36;i++){
   const node=doc.createElement('i'),a=i*2.399963,reach=18+(i*19%26);
   node.style.cssText=`--cx:${Math.cos(a)*reach}vw;--cy:${Math.sin(a)*reach*.8+13}vh;--r:${((i%2)?1:-1)*(150+i*9)}deg;--delay:${(i%6)*.024}s;--color:${colors[i%colors.length]}`;
   pieces.append(node);
  }
  box.replaceChildren(pieces);clearTimeout(timer);timer=setTimeout(()=>box.replaceChildren(),1280);
 }
 return {reset,countdown,go,step,finish};
}
const api={cues,snapshot,create};
if(typeof module==='object'&&module.exports)module.exports=api;else root.TierEffects=api;
})(globalThis);
