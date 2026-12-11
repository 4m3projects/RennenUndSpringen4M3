(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./tier-rules.js'));
 else root.TierGhost=factory(root.TierRace);
})(globalThis,function(R){
 'use strict';
 const prefix='rennen4m3:tierrennen:ghost:v1:',course=Math.round(R.total*1000),animals=new Set(['fox','hare','dog','cat','wildcat','deer','boar']);
 // 7 bytes per sample, plus the exact final sample. 2301 samples occupy about
 // 21.5 KB as Base64. Long runs downsample in place instead of growing the buffer.
 const bytes=7,maxSamples=2301,basePeriod=100,maxPeriod=3200,maxTime=7200;
 const finite=Number.isFinite,clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),q=(n,f,hi)=>clamp(Math.round(n*f),0,hi);
 function validLaps(laps){return Number.isInteger(laps)&&laps>=1&&laps<=5;}
 function key(laps,id){return prefix+(id==='oval'?laps:id+(id==='rafts'?':v4':'')+':'+laps);}
 const firstRescue=Math.round(R.jumpDuration*200)+1,firstBoard=238,steps=firstBoard-firstRescue-1,boardSteps=255-firstBoard;
 const decodePhase=(code,first,last,duration)=>code<first||code>last?null:Math.min((code-first)/(last-first)*duration,duration-1e-4);
 function interpolatePhase(a,b,t,ta,tb,f,duration){
  return a!=null&&b!=null?a+(b-a)*f:a!=null&&a+t-ta<duration?a+t-ta:
   b!=null&&tb-t<=b+.015?Math.max(0,b-(tb-t)):null;
 }
 function put(out,offset,s,lane,speed,stride,jump,rescue=null,board=null){
  const u=q(s,20,65535),v=q(stride,40,65535);
  out[offset]=u&255;out[offset+1]=u>>>8;
  out[offset+2]=clamp(Math.round(lane*25)+128,0,255);
  out[offset+3]=q(speed,10,255);out[offset+4]=board!=null?firstBoard+q(board,boardSteps/R.raftBoardTime,boardSteps):rescue!=null?firstRescue+q(rescue,steps/R.raftRescueTime,steps):q(jump,200,255);
  out[offset+5]=v&255;out[offset+6]=v>>>8;
 }
 function u16(a,n){return a[n]+a[n+1]*256;}
 function encode(a){
  let s='';for(let i=0;i<a.length;i+=4096)s+=String.fromCharCode(...a.subarray(i,i+4096));
  return btoa(s);
 }
 function decode(s){
  const raw=atob(s),a=new Uint8Array(raw.length);
  for(let i=0;i<a.length;i++)a[i]=raw.charCodeAt(i);
  return a;
 }
 function create(laps,animal,id='oval'){
  id=R.course(id).id;
  laps=Number(laps);
  if(!validLaps(laps)||laps!==R.lapCount(laps,id)||!animals.has(animal))return null;
  const data=new Uint8Array((maxSamples+1)*bytes);
  put(data,0,0,0,0,0,0);
  return {laps,id,animal,data,count:1,period:basePeriod,valid:true,previous:{time:0,s:0,lane:0,speed:0,stride:0,jumpTime:0,recoveryTime:null,boardTime:null}};
 }
 function shrink(rec){
  for(let i=2;i<rec.count;i+=2)rec.data.copyWithin((i/2)*bytes,i*bytes,(i+1)*bytes);
  rec.count=Math.ceil(rec.count/2);
  rec.period*=2;
 }
 function jumps(a,b,t,lo,hi){
  if(t>=hi-1e-8)return b;
  if(b>a+.01){
   const onset=hi-(R.jumpDuration-b);
   return t+1e-7<onset?0:clamp(R.jumpDuration-(t-onset),0,R.jumpDuration);
  }
  if(a>0&&b===0)return Math.max(0,a-(t-lo));
  return a+(b-a)*clamp((t-lo)/Math.max(hi-lo,1e-9),0,1);
 }
 function record(rec,g){
  if(!rec?.valid)return;
  const {time,s,lane,speed,stride,jumpTime}=g,prev=rec.previous;
  const recoveryTime=rec.id==='rafts'?(g.recoveryTime??null):null,boardTime=rec.id==='rafts'?(g.boardTime??null):null;
  if(![time,s,lane,speed,stride,jumpTime].every(finite)||time<prev.time-1e-6||time>maxTime){rec.valid=false;return;}
  if(time<=prev.time+1e-9){
   if(time===0){put(rec.data,0,s,lane,speed,stride,jumpTime);Object.assign(prev,{s,lane,speed,stride,jumpTime});}
   return;
  }
  for(let ms=rec.count*rec.period;ms<=time*1000+1e-6;ms=rec.count*rec.period){
   if(rec.count>=maxSamples){
    if(rec.period>=maxPeriod){rec.valid=false;return;}
    shrink(rec);continue;
   }
   const at=ms*.001,f=clamp((at-prev.time)/(time-prev.time),0,1);
   put(rec.data,rec.count++*bytes,prev.s+(s-prev.s)*f,prev.lane+(lane-prev.lane)*f,
    prev.speed+(speed-prev.speed)*f,prev.stride+(stride-prev.stride)*f,jumps(prev.jumpTime,jumpTime,at,prev.time,time),
    interpolatePhase(prev.recoveryTime,recoveryTime,at,prev.time,time,f,R.raftRescueTime),
    interpolatePhase(prev.boardTime,boardTime,at,prev.time,time,f,R.raftBoardTime));
  }
  Object.assign(prev,{time,s,lane,speed,stride,jumpTime,recoveryTime,boardTime});
 }
 function save(storage,rec,time){
  if(!rec?.valid||!finite(time)||time<=0||Math.abs(rec.previous.time-time)>.001||
   Math.abs(rec.previous.s-rec.laps*R.total)>.06)return false;
  try{
   const p=rec.previous;
   put(rec.data,rec.count*bytes,p.s,p.lane,p.speed,p.stride,p.jumpTime);
   storage.setItem(key(rec.laps,rec.id),JSON.stringify({course,...(rec.id==='oval'?{}:{layout:rec.id}),laps:rec.laps,animal:rec.animal,
    time:Math.round(time*1000),period:rec.period,frames:encode(rec.data.subarray(0,(rec.count+1)*bytes))}));
   return true;
  }catch{return false;}
 }
 function load(storage,laps,expectedBestTime,id='oval'){
  id=R.course(id).id;
  laps=Number(laps);
  if(!validLaps(laps)||laps!==R.lapCount(laps,id))return null;
  try{
   const raw=storage.getItem(key(laps,id));
   if(typeof raw!=='string'||raw.length>23000)return null;
   const obj=JSON.parse(raw);
   if(!obj||obj.course!==course||(obj.layout??'oval')!==id||obj.laps!==laps||!animals.has(obj.animal)||
    !Number.isInteger(obj.time)||obj.time<=0||obj.time>maxTime*1000||
    ![100,200,400,800,1600,maxPeriod].includes(obj.period)||
    typeof obj.frames!=='string'||obj.frames.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(obj.frames)||
    (expectedBestTime!==undefined&&(!finite(expectedBestTime)||Math.abs(obj.time*.001-expectedBestTime)>.00051)))return null;
   const data=decode(obj.frames),count=data.length/bytes-1,last=(count-1)*obj.period;
   if(!Number.isInteger(count)||count<1||count>maxSamples||last>obj.time+1||last+obj.period<obj.time-1)return null;
   const finish=Math.round(R.total*laps*20);
   const rafts=id==='rafts';
   let s=0;for(let i=0;i<data.length;i+=bytes){
    const d=u16(data,i),river=rafts?R.featureAt(id,d/20):null;
    if((i===0&&d>1)||(d<s&&!(river&&d>=Math.floor(river.gate*20)-1&&s<=river.end*20&&s-d<=165))||d>finish+1||Math.abs(data[i+2]-128)>Math.ceil(R.width*25)||
     data[i+3]>Math.ceil(R.maxSpeed*10)||(data[i+4]>=firstRescue&&!(river&&d>=Math.floor(river.gate*20)-1&&d<=river.end*20&&data[i+3]===0)))return null;
    s=d;
   }
   if(Math.abs(s-finish)>1)return null;
   return {laps,animal:obj.animal,time:obj.time*.001,period:obj.period*.001,count,data};
  }catch{return null;}
 }
 function at(replay,time){
  if(!replay||!finite(time)||time<0||time>replay.time+.00051)return null;
  const {count,period,data}=replay,i=Math.min(count-1,Math.floor(time/period));
  const a=i*bytes,b=a+bytes,ta=i*period,tb=i+1===count?replay.time:(i+1)*period;
  const f=tb<=ta?1:clamp((time-ta)/(tb-ta),0,1);
  const x=(n,m,scale)=>((1-f)*n+f*m)/scale;
  const s=x(u16(data,a),u16(data,b),20),lane=x(data[a+2]-128,data[b+2]-128,25);
  const speed=x(data[a+3],data[b+3],10),stride=x(u16(data,a+5),u16(data,b+5),40);
  const left=data[a+4],right=data[b+4];
  const phase=(first,last,duration)=>interpolatePhase(decodePhase(left,first,last,duration),decodePhase(right,first,last,duration),time,ta,tb,f,duration);
  const recoveryTime=phase(firstRescue,firstBoard-1,R.raftRescueTime),boardTime=phase(firstBoard,255,R.raftBoardTime);
  const jumpTime=recoveryTime!=null||boardTime!=null?0:jumps(left<firstRescue?left/200:0,right<firstRescue?right/200:0,time,ta,tb);
  const air=clamp((R.jumpDuration-jumpTime-.15)/.55,0,1);
  return {s,lane,speed,height:4*air*(1-air)*1.12,stride,jumpTime,recoveryTime,boardTime,animal:replay.animal};
 }
 return Object.freeze({create,record,save,load,at});
});
