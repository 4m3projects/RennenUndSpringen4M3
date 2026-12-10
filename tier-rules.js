(function(root){
'use strict';
const rad=23, halfTurn=Math.PI*rad/2, lengths=[73,halfTurn,45,halfTurn,73,halfTurn,45,halfTurn], total=lengths.reduce((a,b)=>a+b,0), maxSpeed=20, width=5.1, jumpDuration=.84;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
function track(s,lane=0){
  let z=0,x=0,a=0; s=((s%total)+total)%total;
  for(let i=0;i<8;i++){
    let d=Math.min(lengths[i],s),b=a+(i%2?d/rad:0);
    if(i%2){x+=rad*(Math.cos(b)-Math.cos(a));z+=rad*(Math.sin(b)-Math.sin(a));}
    else{x-=d*Math.sin(a);z+=d*Math.cos(a);}
    if(s<=lengths[i])return {x:x+Math.cos(b)*lane,z:z+Math.sin(b)*lane,a:b,curve:i%2};
    s-=lengths[i];a=b;
  }
}
const stars=[{at:16,lane:-2.3},{at:30,lane:-2.3},{at:52,lane:2.5},{at:78,lane:1.6},{at:113,lane:0},{at:148,lane:1.5},{at:193,lane:-2.5},{at:231,lane:0},{at:275,lane:2.4},{at:335,lane:-1.6}];
function create(laps=1){return{laps:clamp(Math.trunc(Number(laps)||1),1,5),s:0,lane:0,speed:0,time:0,stars:0,seen:new Set(),done:false,stride:0,jumpTime:0,height:0};}
const laneEdge=width-.42, bodyWidth=1.30, bodyGap=2.06;
function motion(g,dt,inp,sideFloor=0){
  const prevSpeed=g.speed;
  let jumpTime=Math.max(0,(inp.jump&&g.jumpTime<=0?jumpDuration:g.jumpTime)-dt);
  const air=clamp((jumpDuration-jumpTime-.15)/.55,0,1),height=4*air*(1-air)*1.12;
  const speed=clamp(prevSpeed+(inp.brake?-16:7*clamp(Number(inp.gas)||0,0,1))*dt,0,maxSpeed);
  const v=(prevSpeed+speed)/2;
  const lane=clamp(g.lane+clamp(Number(inp.steer)||0,-1,1)*dt*Math.max(sideFloor,Math.min(v*.46,9)),-laneEdge,laneEdge);
  const curve=track(g.s).curve,ds=v*dt/(1+curve*lane/rad);
  return {s:g.s+ds,lane,speed,jumpTime,height};
}
function apply(g,m,dt){
  const old=g.s,ds=Math.max(0,m.s-old),finish=g.laps*total;
  const curve=track(old).curve;
  g.lane=m.lane;g.speed=m.speed;g.height=m.height;g.jumpTime=m.jumpTime;
  g.s=Math.min(finish,old+ds);
  g.time+=ds>0?dt*Math.min(1,(finish-old)/ds):dt;
  g.stride+=ds*(1+curve*m.lane/rad)*.61;
  for(let j=0;j<stars.length;j++){let st=stars[j],l=Math.floor((old+1.2)/total);for(let n=Math.max(0,l-1);n<=Math.min(g.laps-1,l+1);n++){let at=n*total+st.at,key=n+':'+j;if(old<=at+1.2&&g.s>=at-1.2&&Math.abs(g.lane-st.lane)<=1.18&&!g.seen.has(key)){g.seen.add(key);g.stars++;}}}
  if(g.s>=finish){g.done=true;g.speed=0;g.height=0;g.jumpTime=0;}
  return g;
}
function step(g,dt,inp={}){
  if(g.done)return g;dt=clamp(Number(dt)||0,0,.1);
  return apply(g,motion(g,dt,inp),dt);
}
function relative(a,b){
  const d=b-a;return d-Math.round(d/total)*total;
}
function createGrid(laps,animals){
  const slots=[0,-2.12,2.12,4.24,-4.24];
  return animals.slice(0,5).map((animal,i)=>Object.assign(create(laps),{lane:slots[i],animal,id:i}));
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
       if(other===g||other.done||other.left||Math.abs(other.lane-g.lane)>=bodyWidth)return false;
       const gap=relative(g.s,other.s);return gap>=bodyGap-1e-6&&gap<=bodyGap+.16;
     });
     return motion(g,part,input,stuck?1.65:0);
    });
    for(let pass=0;pass<states.length*2;pass++){
      let changed=false;
      for(let a=0;a<states.length;a++)for(let b=a+1;b<states.length;b++){
        const ma=next[a],mb=next[b],ga=states[a],gb=states[b];if(!ma||!mb)continue;
        const oldGap=relative(ga.s,gb.s),delta=oldGap+(mb.s-gb.s)-(ma.s-ga.s);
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
      if(x&&y&&Math.abs(relative(x.s,y.s))<bodyGap-1e-6&&Math.abs(x.lane-y.lane)<bodyWidth-1e-6)overlap=true;
    }
    if(overlap)next.forEach((m,k)=>{if(m){m.s=states[k].s;m.lane=states[k].lane;m.speed=Math.min(m.speed,states[k].speed);}});
    for(let k=0;k<states.length;k++)if(next[k])apply(states[k],next[k],part);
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
    if(p===g||p.done||p.left)return m;const d=relative(g.s,p.s);
    return d>-2.4&&d<14&&Math.abs(p.lane-x)<bodyWidth+.33?Math.min(m,d):m;
  },20);
  if(clearance(wanted)<13){
    let best=-Infinity;const ideal=wanted;
    for(const test of [-3.35,-1.7,0,1.7,3.35]){
      const score=clearance(test)-Math.abs(test-g.lane)*1.02-Math.abs(test-ideal)*.35;
      if(score>best){best=score;wanted=test;}
    }
  }
  const front=clearance(g.lane);
  return {steer:clamp((wanted-g.lane)*.84,-.83,.83),gas:front>2.65?clamp((top-g.speed)*.72,0,1):0,brake:false};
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
const api={track,total,stars,maxSpeed,width,jumpDuration,create,step,clamp,inJumpField,inSwipeField,heldSwipe,moveHeldSwipe,createGrid,stepPack,botInput,ordered,relative,bodyWidth,bodyGap,raceProgress};
if(typeof module!=='undefined')module.exports=api;else root.TierRace=api;
})(globalThis);
