(function(root){
'use strict';
const rad=23, halfTurn=Math.PI*rad/2, lengths=[73,halfTurn,45,halfTurn,73,halfTurn,45,halfTurn], total=lengths.reduce((a,b)=>a+b,0), maxSpeed=20, width=5.1, jumpDuration=.84;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
function ovalTrack(s,lane=0){
  let z=0,x=0,a=0; s=((s%total)+total)%total;
  for(let i=0;i<8;i++){
    let d=Math.min(lengths[i],s),b=a+(i%2?d/rad:0);
    if(i%2){x+=rad*(Math.cos(b)-Math.cos(a));z+=rad*(Math.sin(b)-Math.sin(a));}
    else{x-=d*Math.sin(a);z+=d*Math.cos(a);}
    if(s<=lengths[i])return {x:x+Math.cos(b)*lane,z:z+Math.sin(b)*lane,a:b,curve:i%2};
    s-=lengths[i];a=b;
  }
}
// Stable IDs are persisted and sent in invitations. Point-to-point passes
// join smoothly at a checkpoint rather than wrapping back to the start.
const log=(at,left,right)=>({kind:'log',at,span:1.05,left,right,clear:.49});
const pond=(at,left,right)=>({kind:'pond',at,span:12,left,right,clear:Infinity});
const ditch=(at)=>({kind:'ditch',at,span:2.55,left:-width,right:width,clear:.28});
const crossing=(kind,at,span)=>({kind,at,span,left:-width,right:width,clear:Infinity});
const courses=[
 {id:'oval',hazards:[]},
 {id:'logs',hazards:[log(44,-5.1,.55),log(132,-.65,5.1),log(218,-5.1,1.35),log(319,-1.15,5.1)]},
 {id:'pond',hazards:[log(40,0,5.1),pond(130,-7.2,.8),log(218,-5.1,.4),pond(322,-.7,7.2)]},
 {id:'ditch',hazards:[log(40,-5.1,.4),ditch(124),pond(213,-6.8,.5),ditch(317)]},
 {id:'ridge',open:true,hazards:[log(44,-.45,5.1),pond(104,-7.4,.85),ditch(172),log(224,-5.1,.6),ditch(282),pond(335,-.75,7.3)]},
 {id:'ferry',open:true,feature:'ferry',hazards:[log(52,-5.1,.5),pond(125,-7.4,.7),crossing('ferry',207,15),log(297,-.75,5.1)]},
 {id:'rafts',open:true,feature:'rafts',hazards:[pond(55,-7.2,.2),log(150,-.7,5.1),crossing('rafts',207,23),ditch(307)]},
 {id:'eagle',open:true,feature:'eagle',hazards:[log(54,-5.1,.3),ditch(135),crossing('eagle',207,32),pond(322,-.7,7.2)]},
 {id:'squirrels',open:true,hazards:[log(81,-5.1,.10),pond(163,-.6,7.25),log(259,.1,5.1),ditch(327)]}
].map((c,i)=>Object.freeze({...c,level:i+1,hazards:Object.freeze(c.hazards.map(Object.freeze))}));
Object.freeze(courses);
const course=id=>courses.find(c=>c.id===id)||courses[0];
const animals=Object.freeze(['fox','hare','dog','cat','wildcat','deer','boar']);
const animalUnlock=Object.freeze(Object.fromEntries(animals.map((a,i)=>[a,i+1])));
const animalChoices=(unlocked,mode)=>animals.filter(a=>mode==='online'||animalUnlock[a]<=Math.max(1,Number(unlocked)||1));
function nextUnlock(unlocked,id){
 const n=clamp(Math.trunc(Number(unlocked)||1),1,courses.length),l=course(id).level;
 return l===n?Math.min(courses.length,n+1):n;
}
// The pickup remains available to each racer independently. No animal species gets
// a wider pickup radius, stronger shot, or a longer ride.
const squirrelSpots=Object.freeze([[33,0],[95,-2.1],[148,2.2],[207,0],[276,-2.4],[346,2.25]].map(([s,lane])=>Object.freeze({s,lane})));
const squirrelRide=4.8,squirrelOff=.62,nutAir=.52,nutImpact=1.8;
const allSquirrelSpots=Array.from({length:5},(_,i)=>i?squirrelSpots.map(p=>({...p,s:p.s+i*total})):squirrelSpots);
function squirrelSpotsNear(g){return g.course==='squirrels'?(allSquirrelSpots[clamp(Math.floor(g.s/total),0,4)]):[];}
function squirrelHint(g){
 if(g.course!=='squirrels')return '';
 if(g.nutTime>0)return 'squirrelToss';
 if(g.squirrelOff>0)return 'squirrelOff';
 if(g.squirrelRide>0)return 'squirrelRide';
 return squirrelSpotsNear(g).some(p=>p.s>=g.s-.28&&p.s<=g.s+19)?'squirrelNear':'';
}
function squirrelStep(states,g,oldS,oldLane,dt){
 if(g.done||g.left){g.squirrelRide=g.squirrelOff=g.nutTime=0;return;}
 const oldOff=g.squirrelOff||0,oldRide=g.squirrelRide||0,oldShot=g.nutTime||0;
 g.squirrelOff=Math.max(0,oldOff-dt);
 g.squirrelRide=Math.max(0,oldRide-dt);
 g.nutTime=Math.max(0,oldShot-dt);
 g.nutCooldown=Math.max(0,(g.nutCooldown||0)-dt);
 if(oldShot>0&&g.nutTime===0){
  const rival=states[g.nutTarget];
  if(rival&&!rival.done&&!rival.left&&!rival.ghost&&!rival.impact&&rival.s>=g.s+1&&rival.s-g.s<=18&&
     Math.abs(rival.lane-g.nutLane)<=1.18&&rival.height<=.65){
   rival.hit='nut';rival.hitSerial++;rival.impact=nutImpact;rival.speed=0;rival.height=0;rival.jumpTime=0;
   if(rival.squirrelRide>0){rival.squirrelRide=0;rival.squirrelOff=squirrelOff;rival.nuts=0;}
  }
  g.nutTarget=-1;
 }
 if(oldRide>0&&(g.squirrelRide===0||g.nuts===0&&g.nutTime===0)){
  g.squirrelRide=0;g.squirrelOff=squirrelOff;
 }
 if(!oldRide&&!oldOff&&g.s>oldS){
  const pickup=squirrelSpotsNear(g).find(p=>p.s>oldS&&p.s<=g.s&&
    Math.abs(oldLane+(g.lane-oldLane)*(p.s-oldS)/(g.s-oldS)-p.lane)<=1.22);
  if(pickup&&g.height<.68){
   g.squirrelRide=squirrelRide;g.nuts=2;g.nutCooldown=.44;
  }
 }
 if(g.squirrelRide>0&&g.nuts>0&&g.nutTime===0&&g.nutCooldown===0){
  let best=-1,nearest=13;
  for(let i=0;i<states.length;i++){
   const r=states[i],gap=r.s-g.s;
   if(r!==g&&!r.done&&!r.left&&!r.ghost&&r.course===g.course&&gap>=2.55&&gap<nearest&&Math.abs(r.lane-g.lane)<1.9){
    best=i;nearest=gap;
   }
  }
  if(best>=0){
   g.nutTarget=best;g.nutLane=states[best].lane;g.nutTime=nutAir;g.nutCooldown=1.12;g.nuts--;
  }
 }
}
function lapCount(laps){return clamp(Math.trunc(Number(laps)||1),1,5);}
function pathAngle(s,id){
 const base=.67*Math.sin(s*.024)*Math.sin(s*.008)+.17*Math.sin(s*.051);
 return id==='squirrels'?.53*Math.sin(s*.027+.3)*Math.sin(s*.010)+.20*Math.sin(s*.039):base;
}
function makePath(id){
 const path=[{x:0,z:0}];
 for(let step=1;step<=Math.ceil(total)+115;step++){
  const a=pathAngle(step-.5,id),p=path[step-1];path.push({x:p.x-Math.sin(a),z:p.z+Math.cos(a)});
 }
 return path;
}
const path=makePath('ridge'),squirrelPath=makePath('squirrels');
function baseTrack(s,lane,line,id){
 const u=clamp(s,0,line.length-2),i=Math.floor(u),p=line[i],q=line[i+1];
 const a=pathAngle(s,id),curvature=(pathAngle(s+.1,id)-pathAngle(s-.1,id))*5;
 return {x:p.x+(q.x-p.x)*(u-i)+Math.cos(a)*lane+(s<0?-s*Math.sin(a):0),
         z:p.z+(q.z-p.z)*(u-i)+Math.sin(a)*lane+(s<0?s*Math.cos(a):0),a,curve:curvature*rad};
}
function passOffsets(line,id){
 const end=baseTrack(total,0,line,id),delta=end.a-pathAngle(0,id),entries=[{x:0,z:0,a:0,co:1,si:0}];
 for(let i=1;i<=5;i++){
  const p=entries[i-1],a=p.a+delta;
  entries.push({x:p.x+end.x*p.co-end.z*p.si,z:p.z+end.x*p.si+end.z*p.co,a,co:Math.cos(a),si:Math.sin(a)});
 }
 return entries;
}
const openPasses=passOffsets(path,'ridge'),woodPasses=passOffsets(squirrelPath,'squirrels');
function track(s,lane=0,id='oval'){
 if(!course(id).open)return ovalTrack(s,lane);
 const woodland=id==='squirrels',lap=clamp(Math.floor(s/total),0,5);
 const spot=baseTrack(s-lap*total,lane,woodland?squirrelPath:path,id),o=(woodland?woodPasses:openPasses)[lap];
 return {x:o.x+spot.x*o.co-spot.z*o.si,z:o.z+spot.x*o.si+spot.z*o.co,a:o.a+spot.a,curve:spot.curve};
}
function upcoming(g,min=-1,max=25){
 const c=course(g.course);if(!c.hazards.length)return [];
 const lap=Math.floor(g.s/total),result=[];
 for(let n=Math.max(0,lap-1);n<=Math.min(g.laps-1,lap+1);n++){
   c.hazards.forEach((h,i)=>{
    const at=n*total+h.at,end=at+h.span;
    if(end>=g.s+min&&at<=g.s+max)result.push({...h,at,end,key:n+':'+i});
   });
 }
 return result;
}
// The pond curves outward; the silhouette and collision use the same boundary.
function edges(h,s){
 const bulge=h.kind==='pond'?Math.sin(clamp((s-h.at)/h.span,0,1)*Math.PI):1;
 return h.kind==='pond'?(h.left< -width?[h.left,h.right-1.6*(1-bulge)]:[h.left+1.6*(1-bulge),h.right]):[h.left,h.right];
}
const blocks=(h,s,lane,margin=0)=>{
 const [l,r]=edges(h,s);
 return lane+margin>=l&&lane-margin<=r;
};
const stars=[{at:16,lane:-2.3},{at:30,lane:-2.3},{at:52,lane:2.5},{at:78,lane:1.6},{at:113,lane:0},{at:148,lane:1.5},{at:193,lane:-2.5},{at:231,lane:0},{at:275,lane:2.4},{at:335,lane:-1.6}];
function create(laps=1,id='oval'){const c=course(id);return{course:c.id,laps:lapCount(laps,c.id),strikes:new Set(),impact:0,hit:null,hitSerial:0,s:0,lane:0,speed:0,time:0,stars:0,seen:new Set(),done:false,stride:0,jumpTime:0,height:0};}
const laneEdge=width-.42, bodyWidth=1.30, bodyGap=2.06;
const lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
const ferryCycle=7, shoreClearance=.92, raftSafety=.62, raftSplash=.94;
const deckTop=.34, deckDepth=1.84, rimClearance=.76, raftBoardTime=.30;
const raftRescueTime=2.68, rescueSwim=.43, rescueClimb=1.82, rescueTurn=2.33;
const rescueEase=t=>ease(clamp(t,0,1));
const raftApproach=(deck,direction)=>deck.s+direction*(deck.halfDepth+rimClearance);
const boardPose=(s,lane,ferry,index=0)=>({s,lane,y:deckTop,halfDepth:deckDepth,halfWidth:ferry?3.92:1.55,index});
function ferryPose(h,time){
 const t=((time%ferryCycle)+ferryCycle)%ferryCycle;
 const position=t<1.6?0:t<3.75?ease((t-1.6)/2.15):t<4.65?1:1-ease((t-4.65)/2.35);
 return {...boardPose(lerp(h.at+1.65,h.end-1.65,position),0,true),docked:t<=1.46,arrived:t>=3.75&&t<4.65};
}
const raftOffsets=[3.45,11.4,19.35];
function raftPose(h,time,i){
 const f=time*(1.15+i*.16)+[0,2.52,4.35][i];
 return boardPose(h.at+raftOffsets[i],3.36*Math.sin(f),false,i);
}
const features=Object.freeze(Object.fromEntries(courses.filter(c=>c.feature).map(c=>{
 const h=c.hazards.find(h=>h.kind===c.feature);
 return [c.id,Object.freeze({...h,end:h.at+h.span,gate:h.at+(h.kind==='eagle'?9:-shoreClearance)})];
})));
const featurePasses=Object.fromEntries(Object.entries(features).map(([id,f])=>[id,Array.from({length:5},(_,i)=>i?
 Object.freeze({...f,at:f.at+i*total,end:f.end+i*total,gate:f.gate+i*total}):f)]));
const featureAt=(id,s=0)=>Object.hasOwn(featurePasses,id)?featurePasses[id][clamp(Math.floor(s/total),0,4)]:null;
function featureRise(h,s){
 if(h?.kind!=='eagle'||s<=h.at||s>=h.end)return 0;
 if(s<=h.gate)return (s-h.at)/9*2.35;
 const t=(s-h.gate)/(h.end-h.gate);
 return 2.35*(1-t)+Math.sin(Math.PI*t)*4.7;
}
function platformAt(h,s,lane,time,inset=0){
 if(!h||h.kind==='eagle')return null;
 const decks=h.kind==='ferry'?[ferryPose(h,time)]:[0,1,2].map(i=>raftPose(h,time,i));
 return decks.find(d=>Math.abs(s-d.s)<=d.halfDepth-inset&&Math.abs(lane-d.lane)<=d.halfWidth-inset)??null;
}
// Shared dry bank and deck height. The smooth shoreline transition is only
// a rendering baseline for the airborne arc; it never creates walkable water.
function crossingSurface(h,s){
 if(!h)return 0;
 if(h.kind==='eagle')return featureRise(h,s);
 return deckTop*ease(clamp((s-h.gate)/(shoreClearance+.7),0,1))*ease(clamp((h.end+shoreClearance-s)/(shoreClearance+.7),0,1));
}
function landingPose(h,time,target,lane){
 if((h.kind==='ferry'&&target===1)||target===3)return {s:h.end+shoreClearance,lane};
 const deck=h.kind==='ferry'?ferryPose(h,time):raftPose(h,time,target);
 // Place the widest paws and longest strides well inside the wooden rim.
 return {s:deck.s,lane:h.kind==='ferry'?clamp(lane,-deck.halfWidth+.95,deck.halfWidth-.95):deck.lane};
}
const raftJumpTime=from=>from<0?.60:.64;
function raftTransfer(h,t,from,lane,inset=raftSafety){
 const next=from+1;
 if(next===3)return 'raftShore';
 const deck=raftPose(h,t+raftJumpTime(from),next);
 return Math.abs(lane-deck.lane)<=deck.halfWidth-inset?'raftJump':'raftWait';
}
function raftRescuePose(h,g){
 const p=g.recoveryTime;
 if(h?.kind!=='rafts'||!Number.isFinite(p)||p<0||p>=raftRescueTime)return null;
 const shore=g.s<h.at+1.6,deck=shore?0:deckTop;
 const climb=clamp((p-rescueClimb)/(rescueTurn-rescueClimb),0,1);
 const turn=Math.PI*rescueEase((p-.11)/.34)*(1-rescueEase((p-rescueTurn)/(raftRescueTime-rescueTurn)));
 const swimming=p>=rescueSwim&&p<rescueClimb,climbing=p>=rescueClimb&&p<rescueTurn;
 const lift=p<.24?lerp(deckTop,-.34,rescueEase(p/.24)):
  lerp(-.34,deck,rescueEase(climb/.61))+(swimming?.048*Math.sin((p-rescueSwim)*24)*rescueEase((p-rescueSwim)/.14)*rescueEase((rescueClimb-p)/.14):0);
 return {p,turn,swimming,climbing,climb,lift,shore};
}
function raftWet(h,g){
 const rescue=raftRescuePose(h,g);
 return !!rescue&&rescue.p<rescueTurn;
}
function featureHint(g){
 const h=featureAt(g.course,g.s);if(!h||g.s<h.at-20||g.s>h.end+.05)return '';
 if(h.kind==='eagle')return g.s>h.gate+.1?'eagleCarry':'eagleJump';
 if(h.kind==='ferry'){
  if(g.s<h.gate-.1)return 'ferryWait';
  if(g.s>h.at+.1)return 'ferryRide';
  return ferryPose(h,g.time).docked?'ferryJump':'ferryWait';
 }
 const rescue=raftRescuePose(h,g);
 if(rescue)return rescue.p<rescueSwim?'raftSplash':rescue.climbing?'raftClimb':rescue.p<rescueTurn?'raftSwim':'raftTurn';
 if(g.jumpTime>0||g.boardTime!=null)return 'raftAir';
 let from=g.feature?.raft??-1;
 if(!g.feature&&g.s>h.at+.1)from=g.s>h.at+16.9?2:g.s>h.at+8?1:0;
 return raftTransfer(h,g.time,from,g.lane);
}
function scripted(g,h,dt,inp){
 const f=g.feature,t=g.time+dt;
 const state=(s,lane,speed,height,jumpTime,feature)=>({s,lane,speed,height,jumpTime,feature,scripted:true});
 const launch=(phase,duration,extra={})=>state(g.s,g.lane,0,0,jumpDuration,{phase,duration,elapsed:0,fromS:g.s,fromLane:g.lane,
  ...(phase==='jump'?{landing:landingPose(h,t+duration,extra.raft,g.lane)}:{}),...extra});
 const target=(s,lane,speed)=>state(s,lane,speed,0,0,null);
 if(f?.phase==='rescue'){
  const elapsed=Math.min(raftRescueTime,f.elapsed+dt);
  const deck=f.from<0?null:raftPose(h,t,f.from);
  const lip=deck?raftApproach(deck,1):h.at+.39;
  const destination=deck?.s??h.gate,lane=deck?.lane??f.bankLane;
  if(elapsed>=raftRescueTime)return state(destination,lane,0,0,0,deck?{phase:'ride',raft:f.from}:null);
  const swim=rescueEase((elapsed-rescueSwim)/(rescueClimb-rescueSwim));
  const climb=rescueEase(((elapsed-rescueClimb)/(rescueTurn-rescueClimb)-.20)/.80);
  // The climb starts at the same moving lip the paddle path aims for.
  // From there the runner follows that deck all the way onto its center.
  return state(lerp(lerp(f.startS,lip,swim),destination,climb),
   lerp(f.startLane,lane,swim),0,0,0,{...f,elapsed});
 }
 if(f?.phase==='board'){
  const elapsed=Math.min(raftBoardTime,f.elapsed+dt),deck=raftPose(h,t,f.raft);
  const lane=deck.lane+f.offset;
  if(elapsed>=raftBoardTime)return state(deck.s,lane,0,0,0,{phase:'ride',raft:f.raft});
  const p=rescueEase((elapsed/raftBoardTime-.13)/.87);
  return state(lerp(raftApproach(deck,-1),deck.s,p),lane,0,0,0,{...f,elapsed});
 }
 if(f?.phase==='raftJump'){
  const elapsed=Math.min(f.duration,f.elapsed+dt),p=elapsed/f.duration;
  const lane=clamp(g.lane+clamp(Number(inp.steer)||0,-1,1)*2.1*dt,-laneEdge,laneEdge);
  const deck=f.raft===3?null:raftPose(h,t,f.raft),to=deck?raftApproach(deck,-1):h.end+shoreClearance;
  if(p>=1){
   if(!deck)return target(to,lane,9);
   // Judge the landing at actual contact time. The body stays in the clear
   // channel until its front paws reach the rim. A miss never overlaps a raft's
   // swept width, even if the wood arrives right after the splash.
   const offset=lane-deck.lane;
   if(Math.abs(offset)<=deck.halfWidth-raftSafety)
    return state(to,lane,0,0,0,{phase:'board',elapsed:0,raft:f.raft,offset});
   return {...state(to,lane,0,0,0,{phase:'rescue',elapsed:0,from:f.raft-1,bankLane:f.fromLane,startS:to,startLane:lane}),splash:true};
  }
  return state(lerp(f.fromS,to,ease(p)),lane,0,Math.sin(Math.PI*p)*1.22,jumpDuration*(1-p),{...f,elapsed});
 }
 if(f?.phase==='jump'||f?.phase==='eagle'){
  const elapsed=Math.min(f.duration,f.elapsed+dt),p=elapsed/f.duration;
  const destination=f.phase==='eagle'?{s:h.end+shoreClearance,lane:f.fromLane}:landingPose(h,t,f.raft,f.fromLane);
  const to=p>=1?destination:(f.landing??destination);
  if(p>=1){
   if(f.phase==='eagle'||f.raft===3||(h.kind==='ferry'&&f.raft===1))return target(to.s,to.lane,9);
   return state(to.s,to.lane,0,0,0,{phase:'ride',raft:f.raft});
  }
  return state(h.kind==='ferry'?Math.max(g.s,lerp(f.fromS,to.s,ease(p))):lerp(f.fromS,to.s,ease(p)),lerp(f.fromLane,to.lane,ease(p)),0,
   f.phase==='eagle'?0:Math.sin(Math.PI*p)*1.22,jumpDuration*(1-p),{...f,elapsed});
 }
 if(f?.phase==='ride'){
  const deck=h.kind==='ferry'?ferryPose(h,t):raftPose(h,t,f.raft);
  if(h.kind==='ferry')return deck.arrived?launch('jump',.48,{raft:1}):state(deck.s,g.lane,0,0,0,f);
  const next=f.raft+1,previous=raftPose(h,g.time,f.raft);
  // Slide relative to the deck (not the bank) and keep all paws clear of its rim.
  const safe=deck.halfWidth-raftSafety,offset=clamp(g.lane-previous.lane+clamp(Number(inp.steer)||0,-1,1)*4.3*dt,-safe,safe);
  const lane=clamp(deck.lane+offset,-laneEdge,laneEdge);
  if(inp.jump)return launch('raftJump',raftJumpTime(f.raft),{raft:next});
  return state(deck.s,lane,0,0,0,f);
 }
 if(g.s<h.gate-1e-5||g.s>h.end)return null;
 if(h.kind==='eagle'&&inp.jump)return launch('eagle',2.45);
 if(h.kind==='ferry'&&inp.jump&&ferryPose(h,t).docked)return launch('jump',.53,{raft:0});
 if(h.kind==='rafts'&&inp.jump)return launch('raftJump',raftJumpTime(-1),{raft:0});
 const lane=clamp(g.lane+clamp(Number(inp.steer)||0,-1,1)*4*dt,-width+.42,width-.42);
 return state(h.gate,lane,0,0,0,null);
}
function motion(g,dt,inp,sideFloor=0){
  const h=featureAt(g.course,g.s),special=h&&scripted(g,h,dt,inp);
  if(special)return special;
  if(g.hit==='nut'&&g.impact>0)return {s:g.s,lane:g.lane,speed:0,height:0,jumpTime:0};
  const prevSpeed=g.speed;
  let jumpTime=Math.max(0,(inp.jump&&g.jumpTime<=0?jumpDuration:g.jumpTime)-dt);
  const air=clamp((jumpDuration-jumpTime-.15)/.55,0,1),height=4*air*(1-air)*1.12;
  const speed=clamp(prevSpeed+(inp.brake?-16:7*clamp(Number(inp.gas)||0,0,1))*dt,0,g.impact>0?g.hit==='log'?9:6:maxSpeed);
  const v=(prevSpeed+speed)/2;
  const lane=clamp(g.lane+clamp(Number(inp.steer)||0,-1,1)*dt*Math.max(sideFloor,Math.min(v*.46,9)),-laneEdge,laneEdge);
  const curve=track(g.s,0,g.course).curve,ds=v*dt/(1+curve*lane/rad);
  if(h&&g.s<h.gate&&g.s+ds>=h.gate){
   if(h.kind==='eagle'&&jumpTime>.34)return scripted({...g,s:h.gate,lane},h,dt,{jump:true});
   return {s:h.gate,lane,speed:0,jumpTime:0,height:0};
  }
  return {s:g.s+ds,lane,speed,jumpTime,height,clearDock:!!(h&&g.s>h.end&&g.s<h.end+(h.kind==='rafts'?23:8))};
}
function apply(g,m,dt){
  const old=g.s,oldLane=g.lane,ds=Math.max(0,m.s-old),finish=g.laps*total;
  const curve=track(old,0,g.course).curve;
  g.lane=m.lane;g.speed=m.speed;g.height=m.height;g.jumpTime=m.jumpTime;
  g.impact=Math.max(0,g.impact-dt);
  if(m.scripted)g.feature=m.feature;
  if(g.course==='rafts'){
   g.recoveryTime=m.feature?.phase==='rescue'?m.feature.elapsed:null;
   g.boardTime=m.feature?.phase==='board'?m.feature.elapsed:null;
  }
  if(m.splash){g.hit='pond';g.hitSerial++;g.impact=raftSplash;}
  if(ds>0)for(const h of upcoming(g,0,ds)){
   if(g.strikes.has(h.key)||['ferry','rafts','eagle'].includes(h.kind))continue;
   const hitAt=clamp((old+m.s)*.5,h.at,h.end);
   const ratio=(hitAt-old)/ds,lane=oldLane+(m.lane-oldLane)*ratio;
   if(!blocks(h,hitAt,lane,.23)||m.height>=h.clear)continue;
   g.strikes.add(h.key);g.hit=h.kind;g.hitSerial++;g.impact=h.kind==='log'?.75:1.15;
   g.speed=Math.min(g.speed,h.kind==='log'?6:4);
  }
  g.s=Math.min(finish,m.scripted?m.s:old+ds);
  g.time+=ds>0?dt*Math.min(1,(finish-old)/ds):dt;
  if(!m.scripted)g.stride+=ds*(1+curve*m.lane/rad)*.61;
  else if(g.recoveryTime!=null||g.boardTime!=null)g.stride+=Math.hypot(m.s-old,m.lane-oldLane)*.48;
  for(let j=0;j<stars.length;j++){let st=stars[j],l=Math.floor((old+1.2)/total);for(let n=Math.max(0,l-1);n<=Math.min(g.laps-1,l+1);n++){let at=n*total+st.at,key=n+':'+j;if(old<=at+1.2&&g.s>=at-1.2&&Math.abs(g.lane-st.lane)<=1.18&&!g.seen.has(key)){g.seen.add(key);g.stars++;}}}
  if(g.s>=finish){g.done=true;g.speed=0;g.height=0;g.jumpTime=0;}
  return g;
}
function step(g,dt,inp={}){
  if(g.done)return g;dt=clamp(Number(dt)||0,0,.1);
  const count=course(g.course).hazards.length?Math.max(1,Math.ceil(dt*60)):1;
  for(let n=0;n<count&&!g.done;n++){
   const oldS=g.s,oldLane=g.lane;apply(g,motion(g,course(g.course).feature||g.course==='squirrels'?dt/count:dt,n?{...inp,jump:false}:inp),dt/count);
   if(g.course==='squirrels')squirrelStep([g],g,oldS,oldLane,dt/count);
  }
  return g;
}
function relative(a,b,id){
  const d=b-a;return course(id).open?d:d-Math.round(d/total)*total;
}
function createGrid(laps,animals,id){
  const slots=[0,-2.12,2.12,4.24,-4.24];
  return animals.slice(0,5).map((animal,i)=>Object.assign(create(laps,id),{lane:slots[i],animal,id:i}));
}
function stepPack(states,dt,inputs=[]){
  dt=clamp(Number(dt)||0,0,.1);
  const count=Math.max(1,Math.ceil(dt*60)),part=dt/count;
  for(let i=0;i<count;i++){
    const next=states.map((g,k)=>{
     if(g.done||g.left)return null;
     const input=i===0?(inputs[k]||{}):{...inputs[k],jump:false};
     // Steering out of a standstill behind a runner must not depend on forward
     // speed, which the contact solver limits to that runner's speed.
     const stuck=g.speed<3.6&&Math.abs(Number(input.steer)||0)>.05&&states.some(other=>{
       if(other===g||other.done||other.left||other.feature||Math.abs(other.lane-g.lane)>=bodyWidth)return false;
       const gap=relative(g.s,other.s,g.course);return gap>=bodyGap-1e-6&&gap<=bodyGap+.16;
     });
     return motion(g,part,input,stuck?1.65:0);
    });
    for(let pass=0;pass<states.length*2;pass++){
      let changed=false;
      for(let a=0;a<states.length;a++)for(let b=a+1;b<states.length;b++){
        const ma=next[a],mb=next[b],ga=states[a],gb=states[b];if(!ma||!mb||ma.scripted||mb.scripted||ma.clearDock||mb.clearDock)continue;
        const oldGap=relative(ga.s,gb.s,ga.course),delta=oldGap+(mb.s-gb.s)-(ma.s-ga.s);
        if(Math.abs(delta)>=bodyGap-1e-8||Math.abs(mb.lane-ma.lane)>=bodyWidth-1e-8)continue;
        changed=true;
        if(Math.abs(oldGap)>=bodyGap-1e-8){
          const rear=oldGap>0?ma:mb,front=oldGap>0?mb:ma,previousRear=oldGap>0?ga:gb,previousFront=oldGap>0?gb:ga;
          const limit=previousRear.s+Math.abs(oldGap)-bodyGap+front.s-previousFront.s;
          rear.s=Math.max(previousRear.s,Math.min(rear.s,limit));rear.speed=Math.min(rear.speed,front.speed);
        }else{
          // Place the animals on their original sides. The lateral correction is split,
          // and at a verge the other animal takes the remaining displacement instead.
          const left=ga.lane<=gb.lane?ma:mb,right=ga.lane<=gb.lane?mb:ma;
          const mid=clamp((left.lane+right.lane)*.5,-laneEdge+bodyWidth*.5,laneEdge-bodyWidth*.5);
          left.lane=mid-bodyWidth*.5;right.lane=mid+bodyWidth*.5;
        }
      }
      if(!changed)break;
    }
    // A dense pile-up may have mutually conflicting constraints. Keep the last
    // valid positions for this small substep rather than let anyone clip through.
    let overlap=false;
    for(let a=0;a<next.length;a++)for(let b=a+1;b<next.length;b++){
      const x=next[a],y=next[b];
      if(x&&y&&!x.scripted&&!y.scripted&&!x.clearDock&&!y.clearDock&&Math.abs(relative(x.s,y.s,states[a].course))<bodyGap-1e-6&&Math.abs(x.lane-y.lane)<bodyWidth-1e-6)overlap=true;
    }
    if(overlap)next.forEach((m,k)=>{if(m&&!m.scripted){m.s=states[k].s;m.lane=states[k].lane;m.speed=Math.min(m.speed,states[k].speed);}});
    const previous=states[0]?.course==='squirrels'?states.map(g=>[g.s,g.lane]):null;
    for(let k=0;k<states.length;k++)if(next[k])apply(states[k],next[k],part);
    if(previous)for(let k=0;k<states.length;k++)if(next[k])squirrelStep(states,states[k],...previous[k],part);
  }
  return states;
}
function ordered(states){
  return states.map((_,i)=>i).sort((a,b)=>{
    const x=states[a],y=states[b];return Number(!!x.left)-Number(!!y.left)||Number(y.done)-Number(x.done)||(x.done&&y.done?x.time-y.time:y.s-x.s)||a-b;
  });
}
function botInput(g,states,i){
  const profile=[{}, {lane:-1.85,top:19.2,delay:.18}, {lane:1.55,top:18.3,delay:.34}, {lane:-.75,top:19.6,delay:.12}][i]||{lane:2.2,top:18.7,delay:.28};
  const {lane,top,delay}=profile;
  if(g.done||g.time<delay)return {};
  let wanted=lane+.48*Math.sin(g.s*.028+i*1.6);
  const clearance=x=>states.reduce((m,p)=>{
    if(p===g||p.done||p.left||p.feature)return m;const d=relative(g.s,p.s,g.course);
    return d>-2.4&&d<14&&Math.abs(p.lane-x)<bodyWidth+.33?Math.min(m,d):m;
  },20);
  if(clearance(wanted)<13){
    let best=-Infinity;const ideal=wanted;
    for(const test of [-3.35,-1.7,0,1.7,3.35]){
      const score=clearance(test)-Math.abs(test-g.lane)*1.02-Math.abs(test-ideal)*.35;
      if(score>best){best=score;wanted=test;}
    }
  }
  if(g.course==='squirrels'&&!g.squirrelRide&&!g.squirrelOff){
   const pickup=squirrelSpotsNear(g).find(p=>p.s-g.s>0&&p.s-g.s<23);
   if(pickup&&clearance(pickup.lane)>3)wanted=pickup.lane;
  }
  let jump=false;
  const crossing=featureAt(g.course,g.s);
  if(crossing&&g.s>=crossing.at-6&&g.s<=crossing.end){
   const f=g.feature;
   if(crossing.kind==='rafts'){
    if(f?.phase==='rescue'||f?.phase==='board')return {};
    const from=f?.raft??-1,cue=raftTransfer(crossing,g.time,from,g.lane,raftSafety+.27);
    const next=from+1,source=from<0?null:raftPose(crossing,g.time,from);
    const future=next===3?g.lane:raftPose(crossing,g.time+raftJumpTime(from),next).lane;
    const aim=source?clamp(future,source.lane-source.halfWidth+raftSafety,source.lane+source.halfWidth-raftSafety):future;
    return {gas:1,brake:false,steer:g.jumpTime||cue==='raftJump'||cue==='raftShore'?0:clamp((aim-g.lane)*3.3,-1,1),
     jump:g.s>=crossing.gate-.007&&!g.jumpTime&&(cue==='raftJump'||cue==='raftShore')};
   }
   return {gas:1,brake:false,steer:f?0:clamp(-g.lane*.78,-1,1),
    jump:(g.s>=crossing.gate-.007)&&!g.jumpTime};
  }
  const hazard=upcoming(g,0,21).find(h=>h.at>=g.s-1);
  if(hazard?.kind==='ditch'){
   const lead=hazard.at-g.s;
   jump=g.jumpTime<=0&&lead<=Math.max(1.05,g.speed*.29)&&lead>=-.2;
  }else if(hazard&&(blocks(hazard,hazard.at+hazard.span*.5,wanted,.48)||
                      blocks(hazard,hazard.at+hazard.span*.5,g.lane,.48))){
   const [l,r]=edges(hazard,hazard.at+hazard.span*.5);
   const options=[l-.82,r+.82].filter(x=>Math.abs(x)<=laneEdge);
   if(options.length)wanted=options.sort((a,b)=>(Math.abs(a-g.lane)-(clearance(a)*.12))-(Math.abs(b-g.lane)-(clearance(b)*.12)))[0];
  }
  // A racer behind may make a lane change unsafe, but should not prevent
  // a bot that has just recovered from a nut from accelerating again.
  const front=['squirrels','rafts'].includes(g.course)?states.reduce((m,p)=>{
   const gap=p.s-g.s;return p!==g&&!p.done&&!p.left&&gap>0&&Math.abs(p.lane-g.lane)<bodyWidth+.33?Math.min(m,gap):m;
  },20):clearance(g.lane);
  return {steer:clamp((wanted-g.lane)*.84,-.83,.83),gas:front>2.65?clamp((top-g.speed)*.72,0,1):0,brake:false,jump};
}
const finishRunoutTime=.64;
function finishView(g,seconds){
 if(!g.done||!Number.isFinite(seconds)||seconds<0)return g;
 const u=clamp(seconds/finishRunoutTime,0,1),extra=4.2*(1-(1-u)*(1-u));
 // Display only; g.s, ranking, replay and official time never advance past the line.
 return {...g,s:g.s+extra,stride:g.stride+extra*.61,speed:13.12*(1-u)};
}
function raceProgress(g){
  const length=g.laps*total,remaining=Math.max(0,length-g.s);
  return g.done?{percent:100,left:0}:{percent:clamp(Math.floor(g.s*100/length),0,99),left:Math.max(1,Math.ceil(remaining))};
}
function inJumpField(x,y,w,h,controlsTop){
  return x>=w*.14&&x<=w*.86&&y>=h*.17&&y<=Math.min(h*.83,controlsTop-16);
}
function inSwipeField(x,y,w,h,controlsTop){
  return x>=8&&x<=w-8&&y>=8&&y<=Math.min(h-8,controlsTop-16);
}
function heldSwipe(dx,dy,span){
  const x=Math.abs(dx),y=Math.abs(dy),need=clamp(span*.085,22,40);
  if(x>=need&&x>=y*1.25)return dx<0?'left':'right';
  if(y>=need&&y>=x*1.25)return dy<0?'gas':'brake';
  return null;
}
function moveHeldSwipe(state,x,y,span){
  const current=state.direction,dx=x-state.x,dy=y-state.y;
  // Follow the turning point instead of measuring every reversal against the touch origin.
  // Use a smaller, still deliberate deadband once steering has started.
  const next=heldSwipe(dx,dy,current?span*.72:span);
  if(next){
    state.direction=next;state.x=x;state.y=y;
  }else if(current&&(current==='right'?dx:current==='left'?-dx:current==='gas'?-dy:dy)>2){
    state.x=x;state.y=y;
  }
  return state.direction;
}
const api={track,total,stars,courses,squirrelSpotsNear,squirrelHint,squirrelRide,squirrelOff,nutAir,nutImpact,course,lapCount,nextUnlock,animals,animalUnlock,animalChoices,featureAt,featureHint,featureRise,crossingSurface,platformAt,ferryPose,raftPose,raftWet,raftSplash,raftRescuePose,raftRescueTime,raftBoardTime,upcoming,edges,blocks,maxSpeed,width,jumpDuration,create,step,clamp,inJumpField,inSwipeField,heldSwipe,moveHeldSwipe,createGrid,stepPack,botInput,ordered,relative,bodyWidth,bodyGap,raceProgress,finishRunoutTime,finishView};
if(typeof module!=='undefined')module.exports=api;else root.TierRace=api;
})(globalThis);
