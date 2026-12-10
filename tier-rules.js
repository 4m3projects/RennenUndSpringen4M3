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
function step(g,dt,inp={}){
  if(g.done)return g;dt=clamp(Number(dt)||0,0,.1);
  const old=g.s, prevSpeed=g.speed;
  if(inp.jump&&g.jumpTime<=0)g.jumpTime=jumpDuration;
  g.jumpTime=Math.max(0,g.jumpTime-dt);
  const air=clamp((jumpDuration-g.jumpTime-.15)/.55,0,1);
  g.height=4*air*(1-air)*1.12;
  g.speed=clamp(g.speed+(inp.brake?-16:7*clamp(Number(inp.gas)||0,0,1))*dt,0,maxSpeed);
  const v=(prevSpeed+g.speed)/2;
  g.lane=clamp(g.lane+clamp(Number(inp.steer)||0,-1,1)*dt*Math.min(v*.46,9),-width+.42,width-.42);
  const curve=track(g.s).curve,ds=v*dt/(1+curve*g.lane/rad),finish=g.laps*total;
  g.s=Math.min(finish,g.s+ds);
  g.time+=ds>0?dt*Math.min(1,(finish-old)/ds):dt;
  g.stride+=v*dt*.61;
  for(let j=0;j<stars.length;j++){let st=stars[j],l=Math.floor((old+1.2)/total);for(let n=Math.max(0,l-1);n<=Math.min(l+1,g.laps-1);n++){let at=n*total+st.at,key=n+':'+j;if(old<=at+1.2&&g.s>=at-1.2&&Math.abs(g.lane-st.lane)<=1.18&&!g.seen.has(key)){g.seen.add(key);g.stars++;}}}
  if(g.s>=finish){g.done=true;g.speed=0;g.height=0;g.jumpTime=0;}
  return g;
}
function inJumpField(x,y,w,h,controlsTop){
  return x>=w*.14&&x<=w*.86&&y>=h*.17&&y<=Math.min(h*.83,controlsTop-16);
}
function inSwipeField(x,y,w,h,controlsTop){
  return x>=8&&x<=w-8&&y>=8&&y<=Math.min(h-8,controlsTop-16);
}
function verticalSwipe(dx,dy,elapsed,height){
  const distance=Math.abs(dy),need=clamp(height*.10,24,44);
  if(elapsed<0||elapsed>850||distance<need||distance<Math.abs(dx)*1.45)return null;
  const strength=clamp((distance-need)/Math.max(1,height*.36),0,1);
  return dy<0?{direction:'gas',seconds:.23+.40*strength}:{direction:'brake',seconds:.14+.23*strength};
}
const api={track,total,stars,maxSpeed,width,jumpDuration,create,step,clamp,inJumpField,inSwipeField,verticalSwipe};
if(typeof module!=='undefined')module.exports=api;else root.TierRace=api;
})(globalThis);
