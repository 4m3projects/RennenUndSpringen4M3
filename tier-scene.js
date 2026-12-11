(function(){
'use strict';
// Pose channels: torso pitch and drop, fore paw and knee, hind paw and hock,
 // tail pitch. Heights are relative to the body lift from the race model.
const leapKeys=[
 [0,    0,    0,    .08,.43,.22,.33, .08,-.28,.25,-.45, 0],
 [.14, .04,-.16,   .07,.43,.18,.27, .07,-.19,.18,-.46, -.09],
 [.21, .29,-.06,   .24,.62,.34,.40, .07,-.63,.32,-.53, -.27],
 [.36, .20, .04,   .32,.75,.40,.48, .22,-.62,.39,-.44, -.33],
 [.54, .02, .02,   .43,.51,.37,.73, .37,-.10,.44,-.45, .05],
 [.70,-.16,-.02,   .16,.81,.31,.52, .33,-.12,.42,-.45, .30],
 [.84,-.23,-.04,   .07,.80,.27,.54, .23,-.31,.41,-.49, .24],
 [.91,-.08,-.15,   .07,.56,.18,.47, .07,-.34,.19,-.46, .10],
 [1,    0,    0,   .08,.43,.22,.33, .08,-.28,.25,-.45, 0]
];
function leapPose(t){
 const end=leapKeys.length-1;
 let i=1;while(i<end&&t>leapKeys[i][0])i++;
 const a=leapKeys[i-1],b=leapKeys[i];
 let f=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])));f=f*f*(3-2*f);
 return a.slice(1).map((v,k)=>v+(b[k+1]-v)*f);
}
// Renderer poses only. A stride never changes speed, collision, or jump timing.
// Time, pitch, torso lift, fore paw (height/reach), hind paw (height/reach).
// Each plant is followed by a back-sweep, then a clearly separate recovery.
const hareRun=[
 [0,-.17,.08,.063,.76,.34,.09],
 [.12,-.14,-.02,.058,.54,.10,.35],
 [.24,.01,-.14,.073,.30,.057,.36],
 [.36,.24,-.05,.27,.54,.059,-.15],
 [.46,.23,.14,.37,.73,.11,-.70],
 [.59,.14,.28,.40,.96,.29,-.65],
 [.73,-.04,.26,.31,1.00,.48,-.35],
 [.87,-.16,.19,.16,.91,.50,-.03],
 [1,-.17,.08,.063,.76,.34,.09]
];
const dogRun=[
 [0,-.12,.06,.06,.73,.29,-.42],
 [.19,-.10,-.04,.06,.30,.23,.10],
 [.37,.03,-.06,.20,.02,.06,.05],
 [.53,.14,.01,.34,.38,.06,-.55],
 [.66,.12,.19,.28,.65,.14,-.87],
 [.83,.02,.14,.14,.82,.33,-.77],
 [1,-.12,.06,.06,.73,.29,-.42]
];
const catRun=[
 [0,-.09,.025,.06,.78,.26,-.36],
 [.19,-.10,-.055,.06,.32,.28,.14],
 [.34,.015,-.09,.16,.07,.058,.15],
 [.53,.075,-.02,.27,.36,.065,-.54],
 [.70,.04,.12,.19,.91,.18,-.82],
 [.85,-.045,.075,.09,.96,.30,-.60],
 [1,-.09,.025,.06,.78,.26,-.36]
];
const deerRun=[
 [0,-.10,.10,.060,.78,.28,-.38],
 [.17,-.14,-.01,.058,.37,.22,.11],
 [.34,.02,-.04,.18,.07,.057,.12],
 [.49,.19,.11,.41,.42,.060,-.62],
 [.62,.18,.27,.39,.69,.19,-.84],
 [.77,.00,.25,.25,.88,.36,-.57],
 [.89,-.055,.16,.13,.88,.34,-.31],
 [1,-.10,.10,.060,.78,.28,-.38]
];
const boarRun=[
 [0,-.04,.025,.060,.55,.18,-.34],
 [.21,-.04,-.01,.061,.17,.13,.02],
 [.41,.025,.006,.14,.12,.06,-.12],
 [.59,.055,.04,.22,.42,.065,-.57],
 [.79,.01,.065,.16,.65,.16,-.63],
 [1,-.04,.025,.060,.55,.18,-.34]
];
const gaitKeys={hop:hareRun,gallop:dogRun,bound:catRun,spring:deerRun,canter:boarRun};
function stridePhase(x){return x-Math.floor(x);}
function gaitPose(gait,cycle,moving=true){
 const steady=[0,0,.065,.37,.065,-.32],keys=gaitKeys[gait];
 if(!moving)return steady;
 if(!keys)return [0,.015+.015*Math.cos(cycle*4*Math.PI),.065,.37,.065,-.32];
 const t=stridePhase(cycle);
 let i=1;while(i<keys.length-1&&t>keys[i][0])i++;
 const a=keys[i-1],b=keys[i];let f=(t-a[0])/(b[0]-a[0]);f=f*f*(3-2*f);
 return a.slice(1).map((v,k)=>v+(b[k+1]-v)*f);
}
const bound=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
function headingDelta(start,end){
 let d=end-start;if(d>Math.PI)d-=2*Math.PI;if(d< -Math.PI)d+=2*Math.PI;return d;
}
function turnTarget(from,to,lateral,speed){
 // Track heading grows to the left; positive local X and lane motion are rightward.
 return bound((headingDelta(from,to)/.344)*.78-bound(lateral,-1,1)*.92,-1,1)*bound(speed*1.35,0,1);
}
function easeTurn(old,target,seconds){
 return old+(target-old)*(1-Math.exp(-bound(seconds,0,.14)*10));
}
function tailSway(time,bend,moving,tail){
 const range=tail==='brush'?.023:tail==='wag'?.035:tail==='curl'?.021:.016;
 const reach=tail==='brush'?.27:tail==='wag'?.20:tail==='curl'?.29:tail==='rings'?.20:tail==='curltip'?.095:.05;
 return (moving?Math.sin(time*5.2)*range:0)+bound(bend,-1,1)*reach;
}
function hareEarPose(speed,bend,cycle,side){
 const v=bound(speed,0,1),flap=Math.sin(cycle*2*Math.PI+.7+side*.22)*v*.115;
 return {pitch:-.10-.91*Math.pow(v,.85)+flap,side:side*(.10+v*.12)+bound(bend,-1,1)*.30};
}
// [phase, torso pitch, height scale, fore reach/lift, hind reach/lift,
//  tail pitch, head pitch]. Feet are articulated independently of the jump arc.
const squirrelMount=[
 [0, .04,1, 0,0, 0,0, .04,.03],
 [.15,.17,.72, -.02,0, .04,0, -.22,-.13],
 [.31,.76,.98, .23,.14, -.18,0, -.54,-.27],
 [.48,.48,1.08, .03,.19, .12,.25, -.38,-.16],
 [.64,.18,1, -.02,.17, .14,.24, .24,.11],
 [.78,-.31,1, .24,.08, .03,.18, .56,.15],
 [.90,-.20,.76, .12,0, -.02,.05, .28,.07],
 [1,.02,1, 0,0, 0,0, .05,0]
];
const squirrelDismount=[
 [0,.02,1, 0,0, 0,0, .05,0],
 [.12,.28,.67, -.07,0, .08,0, -.17,-.16],
 [.28,.34,1.09, .24,.16, -.22,.02, -.68,-.18],
 [.42,-.11,1.02, .04,.20, .14,.22, -.43,.12],
 [.57,-.41,1, .18,.14, .03,.24, .37,.24],
 [.70,-.31,.86, .24,0, .01,.12, .68,.17],
 [.79,.03,.69, .08,0, 0,0, .37,.09],
 [.88,.14,1.09, .19,.10, -.16,0, -.19,-.04],
 [.96,.02,.92, -.09,0, .15,.11, -.03,.04],
 [1,.11,1, .11,.06, .04,0, .08,.02]
];
const squareEase=x=>{const t=bound(x,0,1);return t*t*(3-2*t);};
function squirrelPose(mode,progress,clock=0,throwing=0,speed=0){
 const keys=mode==='mount'?squirrelMount:mode==='dismount'?squirrelDismount:null;
 if(keys){
  const t=bound(progress,0,1);let i=1;
  while(i<keys.length-1&&t>keys[i][0])i++;
  const a=keys[i-1],b=keys[i],u=squareEase((t-a[0])/(b[0]-a[0]));
  return a.slice(1).map((v,n)=>v+(b[n+1]-v)*u);
 }
 const w=Math.sin(clock*8),tail=Math.sin(clock*4.8+.7),lift=Math.sin(clock*5.2)*.025;
 const toss=throwing>0?Math.sin(bound(throwing,0,1)*Math.PI):0;
 return [.025+.06*speed*w+.23*toss,1+lift, .205*toss,.21*toss, 0,0, tail*.14-.35*toss,.11*Math.sin(clock*2.7)-.14*toss];
}
function squirrelTransfer(mode,progress,back){
 const t=bound(progress,0,1);
 if(mode==='mount'){
  const q=bound((t-.15)/.73,0,1),p=1-(1-q)*(1-q);
  return {x:.86*(1-p),back:0,y:q===1?back:p*back+Math.sin(Math.PI*q)*.54,yaw:1.04-.45*squareEase((t-.69)/.31),ground:q===0};
 }
 const q=bound((t-.13)/.60,0,1),scurry=squareEase((t-.73)/.27);
 return {x:1.72*q+.54*scurry,back:q*.62+scurry*1.35,
  y:(1-q*q)*back+.57*Math.sin(Math.PI*q),yaw:.59-1.92*squareEase(t/.27)-.73*scurry,ground:q===1};
}
if(typeof module!=='undefined'&&module.exports){module.exports={leapPose,gaitPose,tailSway,headingDelta,turnTarget,easeTurn,hareEarPose,squirrelPose,squirrelTransfer};return;}
const R=window.TierRace,TAU=Math.PI*2;
const palette=['#284328','#34502a','#486431','#63773a','#827e3c'];
let seed=482913;
const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
function treeArt(k){
 const a=document.createElement('canvas');a.width=160;a.height=226;
 const c=a.getContext('2d');const brown=c.createLinearGradient(65,0,96,0);brown.addColorStop(0,'#2e2418');brown.addColorStop(.58,'#614628');brown.addColorStop(1,'#a87944');
 c.strokeStyle=brown;c.lineCap='round';c.lineWidth=17;
 c.beginPath();c.moveTo(81,222);c.bezierCurveTo(87,173,71,144,82,72);c.stroke();
 for(let i=0;i<8;i++){const y=65+rnd()*101,dx=(i%2?1:-1)*(12+rnd()*41);
  c.lineWidth=3+rnd()*7;c.beginPath();c.moveTo(82,y+32);c.quadraticCurveTo(82+dx*.5,y+15,82+dx,y-4);c.stroke();}
 for(let i=0;i<66;i++){
  const y=25+rnd()*131,w=(k%3===0?(y*.30+8):48)*(.65+.35*Math.sin(y*.025)),x=80+(rnd()-.5)*2*w;
  const r=9+rnd()*24;c.fillStyle=palette[Math.min(4,Math.floor(rnd()*4+(y<83?1:0)))];c.globalAlpha=.6+rnd()*.4;c.beginPath();c.ellipse(x,y,r,r*(.42+rnd()*.42),rnd(),0,TAU);c.fill();
 }
 c.globalAlpha=1;
 for(let i=0;i<31;i++){const y=26+rnd()*113,x=41+rnd()*76;c.fillStyle=i%2?'#b4a25345':'#dbc96d44';c.beginPath();c.ellipse(x,y,3+rnd()*10,2+rnd()*5,-.33,0,TAU);c.fill();}
 c.strokeStyle='#d5a36790';c.lineWidth=1.3;c.beginPath();c.moveTo(88,209);c.quadraticCurveTo(91,188,85,177);c.stroke();
 return a;
}
const trees=Array.from({length:8},(_,k)=>treeArt(k));
function makeProps(id,lap=0){const props=[];
for(let local=1;local<R.total;local+=2.8){
 const s=local+lap*R.total;
 for(let side of [-1,1]){
  const off=side*(8+rnd()*11), p=R.track(s+rnd()*2,off,id);
  props.push({...p,kind:'tree',art:Math.floor(rnd()*trees.length),h:5+rnd()*7});
  if(rnd()<.65){const deep=R.track(s,side*(15+rnd()*13),id);props.push({...deep,kind:'tree',art:Math.floor(rnd()*trees.length),h:7+rnd()*7});}
  const tuft=R.track(s+.6,side*(R.width+.65+rnd()*1.7),id);props.push({...tuft,kind:rnd()<.28?'stone':'grass',h:.28+rnd()*.28,petal:Math.floor(rnd()*4)});
  if(Math.round(s)%3!==0){const edge=R.track(s+.2,side*(R.width+.25),id);props.push({...edge,kind:'post',h:.68});}
 }
}
return props;}
const roundProps=makeProps('oval');
const openProps=[],autumnProps=[];let autumnTrees;
function create(canvas){
const c=canvas.getContext('2d',{alpha:false});
const racePC=Math.cos(.105),racePS=Math.sin(.105),previewPC=Math.cos(.12),previewPS=Math.sin(.12);
let W=0,H=0,dpr=1,F=1,CX=0,CY=0,X=0,Z=0,Y=0,sn=0,cs=1,pitchC=previewPC,pitchS=previewPS;
let courseId='oval';
const road=(s,lane=0)=>R.track(s,lane,courseId);
let renderBend=0,lastLane=0,lastDistance=0,lastFrame=-1;
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return false;const ratio=Math.min(window.devicePixelRatio||1,1.65);if(W!==w||H!==h||ratio!==dpr){W=w;H=h;dpr=ratio;canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);}c.setTransform(dpr,0,0,dpr,0,0);return true;}
function cameraPoint(x,y,z){
 const dx=x-X,dz=z-Z,dy=y-Y,forward=-sn*dx+cs*dz;
 return {x:dx*cs+dz*sn,y:dy*pitchC+forward*pitchS,z:forward*pitchC-dy*pitchS};
}
const near=.55;
function screen(p){const k=F/p.z;return {x:CX+p.x*k,y:CY-p.y*k,k,z:p.z};}
function proj(x,y,z){const p=cameraPoint(x,y,z);return p.z<near?null:screen(p);}
function solidFace(points,color){
 const camera=points.map(([s,n,y])=>{const p=road(s,n);return cameraPoint(p.x,y,p.z);});
 const clipped=[];
 for(let i=0;i<camera.length;i++){
  const a=camera[i],b=camera[(i+1)%camera.length],inside=a.z>=near;
  if(inside)clipped.push(a);
  if(inside!==(b.z>=near)){
   const t=(near-a.z)/(b.z-a.z);
   clipped.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:near});
  }
 }
 if(clipped.length>=3)poly(clipped.map(screen),color);
}

function poly(pts,color){if(pts.some(p=>!p))return;c.fillStyle=color;c.beginPath();for(let i=0;i<pts.length;i++)i?c.lineTo(pts[i].x,pts[i].y):c.moveTo(pts[i].x,pts[i].y);c.closePath();c.fill();}
function line(p,q,ink,w){if(!p||!q)return;c.strokeStyle=ink;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.stroke();}
function oval(x,y,rx,ry,fill){if(rx<=0||ry<=0)return;c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill();}
function strip(a,b,l,r,color){const pts=[[a,l],[a,r],[b,r],[b,l]].map(([s,n])=>{let p=road(s,n);return proj(p.x,0,p.z)});poly(pts,color);}
function star(p,time,index){const r=Math.max(2,Math.min(p.k*.33,21)),u=Math.cos(time*2.7+index)*.25+.75; c.save();c.translate(p.x,p.y);c.scale(u,1);c.beginPath();for(let i=0;i<10;i++){let a=i*Math.PI/5-Math.PI/2,sz=r*(i%2?.46:1);i?c.lineTo(Math.cos(a)*sz,Math.sin(a)*sz):c.moveTo(Math.cos(a)*sz,Math.sin(a)*sz);}c.closePath();c.shadowColor='#f9c642';c.shadowBlur=Math.min(11,r);c.fillStyle='#ffcb48';c.fill();c.shadowBlur=0;c.strokeStyle='#fff1a7';c.lineWidth=Math.max(1,r*.14);c.stroke();c.restore();}
const shades={orange:['#b44921','#d2682c','#e38235','#f4a24e'],white:['#9e7d52','#cbb88d','#ead9b5','#fff1d2'],dark:['#342822','#523022','#653d2b','#87563a'],nose:['#120f0c','#211a16','#302523','#483630'],ear:['#743a25','#a3543d','#bc6b52','#dc896b']};
// These profiles are renderer-only. Race simulation never reads the selected animal.
const animals=Object.freeze({
 fox:{fur:'orange',chest:'white',feet:'dark',gait:'trot',tail:'brush'},
 hare:{fur:'hare',chest:'cream',feet:'hare',gait:'hop',tail:'bob',size:[.90,.97,.94],head:[.79,.93,.73],ear:'long'},
 dog:{fur:'dog',chest:'cream',feet:'cream',gait:'gallop',tail:'wag',size:[1.20,1.12,1.11],head:[1.12,1.04,1.13],ear:'flop'},
 cat:{fur:'cat',chest:'cream',feet:'cream',gait:'bound',tail:'curl',size:[.88,.89,1.06],head:[.98,1.05,.64],ear:'point'},
 wildcat:{fur:'wild',chest:'hare',feet:'wild',gait:'stalk',tail:'rings',size:[1.11,.98,1.08],head:[1.08,1,.76],ear:'round'},
 deer:{fur:'deer',chest:'cream',feet:'hoof',gait:'spring',tail:'flag',size:[.98,1.42,1.13],head:[.75,.93,.92],ear:'deer'},
 boar:{fur:'boar',chest:'boar',feet:'hoof',gait:'canter',tail:'curltip',size:[1.24,.91,1.10],head:[1.10,1.05,1.08],ear:'boar'}
});
Object.assign(shades,{
 hare:['#644535','#89624b','#a67f60','#cba57b'],cream:['#907554','#bd9d71','#e8c99a','#ffebc1'],
 dog:['#653821','#965436','#b97748','#d99c65'],cat:['#6d666b','#99939c','#b9b6c1','#ded9df'],
 wild:['#565047','#807260','#a49678','#bdb192'],stripe:['#302a25','#3b352b','#4d4437','#695d4b'],
 pink:['#694149','#a86a75','#ca8b93','#e4a7aa'],
 deer:['#70462d','#a3764b','#bb8d58','#dbab6c'],hoof:['#251e1a','#39312a','#52443a','#6a5747'],
 boar:['#372c25','#514133','#6d5440','#8c7257'],snout:['#5c4440','#815e55','#ad8374','#c59b89']
});
// Reuse trigonometry and face indices: no extra draw calls for the new gait rig.
const clampShade=(n)=>Math.min(3,Math.max(0,n));
const mesh=(function(){
 const vertices=[],faces=[],n=8,m=5;
 for(let j=0;j<=m;j++){
  const v=Math.PI*j/m,sv=Math.sin(v),cv=Math.cos(v);
  for(let i=0;i<n;i++){const a=i*TAU/n;vertices.push([sv*Math.cos(a),cv,sv*Math.sin(a)]);}
 }
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){
  const k=(i+1)%n,shade=clampShade(Math.round(1.3+1.25*Math.cos((i+.5)*TAU/n)+.8*Math.cos((j+.5)*Math.PI/m)));
  faces.push([j*n+i,(j+1)*n+i,(j+1)*n+k,j*n+k,shade,i,j]);
 }
 return {vertices,faces};
})();
const ghostShades=['#474c51','#777c81','#9ca1a5','#c6cbcf'];
function animal(player,phase,alive,steer,lift,jumpTime,id,time,bend,speed,ghost=false,footing=null){
 const model=animals[id]??animals.fox,[sx,sy,sz]=model.size??[1,1,1],hop=model.gait==='hop';
 const rate=hop?.30:model.gait==='gallop'?.43:model.gait==='bound'?.48:model.gait==='stalk'?.57:model.gait==='spring'?.33:model.gait==='canter'?.53:.64,cycle=phase*rate;
 const faces=[],inLeap=jumpTime>0,progress=inLeap?1-jumpTime/R.jumpDuration:0;
 const pose=inLeap?leapPose(progress):null,run=gaitPose(model.gait,cycle,alive);
 const blend=inLeap?Math.min(1,progress*8,(1-progress)*8):0;
 const pitch=(pose?.[0]??0)*blend+run[0]*(1-blend)+(footing?.climbPitch??0);
 const drop=(pose?.[1]??0)*blend+run[1]*(1-blend);
 const aa=player.a-steer*.17+(footing?.turn??0),ss=Math.sin(aa),cc=Math.cos(aa),pc=Math.cos(pitch),ps=Math.sin(pitch);
 const px=player.x,pz=player.z,xx=sx*cc,xz=sx*ss,zx=-sz*ss,zz=sz*cc;
 // The squirrel's paws follow this actual back anchor, including the runner's bound.
 if(footing&&courseId==='squirrels')footing.saddle=lift+sy*(.60+.235*pc-.14*ps+drop);
 const worldPoint=(x,y,z)=>proj(px+x*xx+z*zx,footing?.inWater?Math.max(.018,y*sy+lift):y*sy+lift,pz+x*xz+z*zz);
 const point=(x,y,z)=>worldPoint(x,.60+(y-.60)*pc+z*ps+drop,z*pc-(y-.60)*ps);
 function body(cx,cy,cz,rx,ry,rz,key,rot=0,rigged=true,pattern,roll=0){
  const vs=[],C=Math.cos(rot),S=Math.sin(rot),cr=roll?Math.cos(roll):1,sr=roll?Math.sin(roll):0,project=rigged?point:worldPoint,colors=shades[key];
  for(const [vx,vy,vz] of mesh.vertices){const y=ry*vy,z=rz*vz,px=rx*vx,py=y*C-z*S,pz=cz+y*S+z*C;vs.push(roll?project(cx+px*cr+py*sr,cy+py*cr-px*sr,pz):project(cx+px,cy+py,pz));}
  for(const [i,j,k,l,shade,sector,band] of mesh.faces){
   const a=vs[i],b=vs[j],c=vs[k],d=vs[l];if(!a||!b||!c||!d)continue;
   // The ellipsoid is closed and opaque; its back faces cannot be seen.
   if((c.x-a.x)*(d.y-b.y)-(c.y-a.y)*(d.x-b.x)>=0)continue;
   const dark=pattern==='ear'||pattern==='bristles'?band===0:pattern==='tabby'&&sector%2===0&&band<3;
   faces.push([[a,b,c,d],(ghost?ghostShades:dark?shades.stripe:colors)[shade],(a.z+b.z+c.z+d.z)*.25]);
  }
 }
 function tri(v,ink){let p=v.map(a=>point(...a));if(p.every(Boolean))faces.push([p,ghost?ghostShades[2]:ink,p.reduce((a,b)=>a+b.z,0)/3]);}
 let shadow=footing?.shadow===null?null:proj(player.x,footing?.shadow??.012,player.z);if(shadow){oval(shadow.x+shadow.k*.09,shadow.y,shadow.k*.49,shadow.k*.16,lift+drop>.23?'#3b27132e':'#3b27134a');oval(shadow.x,shadow.y,shadow.k*.30,shadow.k*.1,lift+drop>.23?'#3b271326':'#3b27134b');}
 const [hw,hh,hd]=model.head??[1,1,1],cat=model.tail==='curl',wild=model.tail==='rings',dog=model.tail==='wag',deer=id==='deer',boar=id==='boar';
 const headLift=deer?.24:boar?-.09:0,bodyY=deer?.68:boar?.52:hop?.64:.61;
 body(0,bodyY,-.04,hop?.275:cat?.245:deer?.235:boar?.34:.29,hop?.245:cat?.22:boar?.315:.26,boar?.64:.56,model.fur,.05,true,wild?'tabby':boar?'bristles':null);
 body(0,(hop?.57:.65)+headLift*.60,.32,cat?.225:deer?.187:boar?.315:.27,hop?.205:deer?.32:.25,.30,model.chest,deer?.24:-.3);
 body(0,(hop?.88:.94)+headLift,.46,.255*hw,.24*hh,.31*hd,model.fur,-.14);
 body(0,(hop?.79:.865)+headLift,.46+.235*hd,(dog?.172:boar?.194:cat?.118:.145)*hw,.12,(cat?.160:.233)*hd,boar?'boar':model.chest,-.18);
 body(0,(hop?.83:.91)+headLift,.46+(cat?.35:.426)*hd,boar?.143:dog?.081:.063,boar?.092:.054,boar?.066:.060,boar?'snout':'nose');
 if(hop)for(const side of [-1,1])body(side*.175,.47,-.37,.157,.252,.285,model.fur,-.44);
 if(deer)body(0,.66,-.525,.17,.17,.09,'cream',-.23);
 if(boar)for(const side of [-1,1])tri([[side*.147,.704,.783],[side*.21,.708,.865],[side*.224,.807,.918]],'#e4cd9d');
 for(let sign of [-1,1]){
  let x=sign*.165*hw;
  if(model.ear==='long'){
   const ear=hareEarPose(speed,bend,cycle,sign),cc=Math.cos(ear.pitch),ss=Math.sin(ear.pitch),sl=Math.sin(ear.side),cl=Math.cos(ear.side);
   // Rotate about the ear root so both pink lining and outer ear stay attached.
   const earPart=(length,offset,rx,ry,rz,key,pattern)=>{
    const y=length*cc-offset*ss,z=length*ss+offset*cc;
    body(x+y*sl,.996+y*cl,.435+z,rx,ry,rz,key,ear.pitch,true,pattern,ear.side);
   };
   earPart(.35,0,.084,.415,.091,model.fur,'ear');
   earPart(.37,.058,.049,.309,.055,'pink');
  }else if(deer){
   body(x+sign*.09,1.37,.475,.095,.181,.077,model.fur,-.12,true,null,sign*.91);
   body(x+sign*.102,1.381,.518,.059,.127,.046,'cream',-.12,true,null,sign*.91);
  }else if(boar){
   const h=.94;
   tri([[x-.10,h,.35],[x+.106,h,.38],[x+sign*.078,1.18,.39]],shades.boar[1]);
   tri([[x-.10,h,.35],[x+sign*.078,1.18,.39],[x+.069,h+.045,.48]],shades.boar[3]);
  }else if(model.ear==='flop'){
   const lean=alive?.13*Math.sin(cycle*TAU+sign*.45):0;
   body(sign*.255,.985,.42,.108,.263,.143,'stripe',lean-.25);
  }else if(model.ear==='round'){
   body(x,1.18,.43,.105,.147,.089,'stripe',-.17);
   body(x,1.159,.482,.065,.092,.057,'pink',-.15);
  }else{
   const cat=model.ear==='point',peak=cat?1.31:1.43;
   tri([[x-.10,1.05,.43],[x+.105,1.08,.43],[x+sign*.043,peak,.44]],shades[model.fur][1]);
   tri([[x-.10,1.05,.43],[x+sign*.043,peak,.44],[x+.075,1.11,.54]],shades[model.fur][3]);
   tri([[x-.055,1.09,.49],[x+.060,1.10,.50],[x+sign*.038,peak-.085,.463]],cat?'#a16d78':'#6d3e2d');
  }
  body(sign*.202*hw,(hop?.955:1.0)+headLift,.46+.148*hd,hop?.052:.041,.040,.028,'nose');
  const footPose=alive&&!hop&&(dog||cat||deer||boar)?gaitPose(model.gait,cycle-(sign>0?(deer?.065:dog?.14:boar?.24:.085):0),true):run;
  for(let j=0;j<2;j++){
   const front=j===0,base=front?.34:-.35,k=front?2:4,n=front?2:6,xPaw=sign*(hop&&!front?.213:.197);
   let y=footPose[k],z=footPose[k+1];
   if(alive&&!gaitKeys[model.gait]){
    // Fox: diagonal trot. Wildcat: lower, longer and deliberately staggered.
    const u=stridePhase(cycle+(sign>0?.5:0)+(front?0:wild?.43:.5)),stance=wild?.61:.56;
    const reach=wild?.29:.21,q=u<=stance?u/stance:(u-stance)/(1-stance);
    z=base+(u<=stance?1-2*q:-Math.cos(q*Math.PI))*reach;
    y=.063+(u<=stance?0:Math.sin(q*Math.PI)*(wild?.13:.105));
   }
   if(footing?.climbing){
    const p=footing.climbProgress,reach=Math.sin(Math.PI*p);
    y+=reach*(front?.22:.11);
    z+=reach*(front?.31:-.16);
   }
   const hipY=hop?(front?.55:.56):wild?.52:deer?.64:boar?.43:.55;
   const hip=[xPaw,.60+(hipY-.60)*pc+base*ps+drop,base*pc-(hipY-.60)*ps];
   const flex=front?-.07:.105;
   let ky=(hip[1]+y)*.52+.045,kz=(hip[2]+z)*.50+flex;
   if(pose){
    const mix=(v,w)=>v+(w-v)*blend;
    ky=mix(ky,pose[n+2]);kz=mix(kz,pose[n+3]);y=mix(y,pose[n]);z=mix(z,pose[n+1]);
   }
   if(front&&footing?.grip){
    const {reach,plant,height}=footing.grip;
    const plantedY=(height-lift)/sy+.054,plantedZ=reach/sz;
    ky+=(plantedY-y)*plant*.31;kz+=(plantedZ-z)*plant*.37;
    y+=(plantedY-y)*plant;z+=(plantedZ-z)*plant;
   }
   // Mesh feet are centered above the sole. On the sloped ramp raise each
   // sole independently rather than tipping the entire rig through the wood.
   if(footing?.slope){
    const floor=footing.slope(z*sz)/sy;
    const min=(deer?.055:.061)+floor;
    if(y<min){ky+=(min-y)*.34;y=min;}
   }
   function segment(ay,az,by,bz,r,key){
    const dy=ay-by,dz=az-bz;
    body(xPaw,(ay+by)*.5,(az+bz)*.5,r,Math.sqrt(dy*dy+dz*dz)*.58,r,key,Math.atan2(dz,dy),false);
   }
   segment(hip[1],hip[2],ky,kz,deer?.051:boar?.076:front?.071:hop?.108:.090,model.fur);
   segment(ky,kz,y,z,deer?.043:hop&&!front?.071:.057,model.feet);
   body(xPaw,y,z,deer?.050:.068,.045,hop&&!front?.176:deer?.080:.103,model.feet,front?-.04:hop?.15:.04,false);
  }
 }
 const tail=(pose?.[10]??0)*blend,sway=tailSway(time,bend,alive,model.tail);
 if(hop)body(0,.61,-.605,.102,.107,.116,'cream',.24);
 else if(deer)body(sway,.70,-.621,.061,.090,.139,'deer',-.29);
 else if(boar){
  body(sway*.30,.55,-.601,.041,.046,.128,'boar',-.35);
  body(sway*.72,.59,-.732,.041,.085,.065,'boar',-.03);
  body(sway,.646,-.695,.038,.040,.072,'boar',.12);
 }
 else if(model.tail==='brush'){
  body(sway*.18,.55+tail*.12,-.52,.153,.144,.29,'orange',-.18-tail*.40);
  body(sway*.48,.54+tail*.31,-.84,.177,.169,.33,'orange',.09-tail*.57);
  body(.012+sway*.8,.50+tail*.49,-1.12,.126,.112,.23,'white',.24-tail*.64);
  body(.018+sway,.48+tail*.57,-1.27,.065,.067,.117,'white',.33-tail*.70);
 }else{
  for(let i=0;i<6;i++){
   const q=i/5,r=wild?.104*(1-.12*q):(dog?.086:.070)*(1-.48*q);
   const y=.58+(dog?.39:cat?.48:.12)*q*q+tail*.19*q;
   const z=-.49-q*(dog?.64:.86),rot=(dog?.87:cat?.94:.25)*q;
   body(sway*q+.05*q*q,y,z,r,r,.143,wild&&(i===1||i===3||i===5)?'stripe':dog&&i===5?'cream':model.fur,rot);
  }
 }
 faces.sort((a,b)=>b[2]-a[2]);for(const f of faces)poly(f[0],f[1]);
}
function vertex(s,n,y=0){const p=road(s,n);return proj(p.x,y,p.z);}
// Small 3D rig, not a billboard. Reuse the runner mesh and depth-sort all
// visible squirrel faces, including paws and a curling, independently hinged tail.
function squirrelArt(s,lane,base,yaw,pose,clock){
 const origin=road(s,lane),a=origin.a+yaw,ss=Math.sin(a),cc=Math.cos(a);
 const [pitch,squat,fore,foreY,hind,hindY,tailPitch,nod]=pose,pc=Math.cos(pitch),ps=Math.sin(pitch);
 const faces=[];
 const P=(x,y,z)=>proj(origin.x+x*cc-z*ss,base+y,origin.z+x*ss+z*cc);
 function body(cx,cy,cz,rx,ry,rz,key,rot=0,rigged=true){
  const vs=[],C=Math.cos(rot),S=Math.sin(rot),inks=squirrelInk[key];
  for(const [vx,vy,vz] of mesh.vertices){
   const ly=vy*ry,lz=vz*rz,y=cy+ly*C-lz*S,z=cz+ly*S+lz*C;
   vs.push(rigged?P(cx+vx*rx,.21+(y-.21)*pc+z*ps,z*pc-(y-.21)*ps):P(cx+vx*rx,y,z));
  }
  for(const [i,j,k,l,shade] of mesh.faces){
   const a=vs[i],b=vs[j],c=vs[k],d=vs[l];if(!a||!b||!c||!d)continue;
   if((c.x-a.x)*(d.y-b.y)-(c.y-a.y)*(d.x-b.x)>=0)continue;
   faces.push([[a,b,c,d],inks[shade],(a.z+b.z+c.z+d.z)*.25]);
  }
 }
 const torso=.23*squat,headY=.455*squat,headZ=.195,stretch=1+(1-squat)*.45;
 body(0,torso,-.012,.133,.188*squat,.218*stretch,'red');
 body(0,torso+.04,.105,.116,.135*squat,.146,'cream',-.27);
 body(0,headY,headZ,.136,.128,.145,'red',nod);
 body(0,headY-.044+nod*.07,.309,.094,.068,.102,'cream',nod);
 body(0,headY-.02+nod*.105,.398,.039,.034,.033,'paw');
 for(const side of [-1,1]){
  const x=side*.09,earZ=headZ-.048+nod*.06;
  body(x,headY+.115,earZ,.041,.092,.039,'red',-.33+nod*1.4);
  body(x+side*.012,headY+.112,earZ+.018,.025,.060,.019,'pink',-.33+nod*1.4);
  body(side*.117,headY+.014+nod*.045,.262,.024,.032,.034,'paw');
  body(side*.130,headY+.023+nod*.045,.274,.009,.010,.009,'cream');
  for(const f of [true,false]){
   const z=f?.14:-.15,reach=f?fore:hind,lift=f?foreY:hindY;
   const nearPaw=side===1?.018:0;
   // The paw touches the saddle/land unless this leg is lifting, even while the
   // torso compresses or rotates. The knee follows the moving foot.
   const bendZ=(z+reach*.56)+(f?.02:-.05),bendY=(f?.105:.084)+lift*.63;
   const topY=.176*squat+z*ps,topZ=z*pc;
   body(side*.094,(topY+bendY)*.5,(topZ+bendZ)*.5,f?.046:.064,
    Math.hypot(topY-bendY,topZ-bendZ)*.53+.026,f?.043:.064,'red',
    Math.atan2(topZ-bendZ,topY-bendY),false);
   const py=.035+lift,pz=z+reach+nearPaw;
   body(side*.102,(py+bendY)*.5,(pz+bendZ)*.5,.034,
    Math.hypot(py-bendY,pz-bendZ)*.53+.015,.036,'red',
    Math.atan2(pz-bendZ,py-bendY),false);
   body(side*.104,py,pz+.018,.045,.031,f?.071:.084,'paw',f?-.09:.02,false);
  }
 }
 // The tail curls upward, with the tip lagging the base on takeoff and landing.
 const twist=Math.sin(clock*5.4)*.079,rootY=torso-.059,rootZ=-.16;
 for(let i=0;i<5;i++){
  const t=i/4,r=.078+.056*Math.sin(t*Math.PI*.92);
  const y=.44*t,z=-.37*Math.sin(t*Math.PI*.75);
  const angle=tailPitch*(.48+.52*t)+Math.sin(clock*6-t*2.5)*.069*t;
  body(twist*t*t,rootY+y*Math.cos(angle)-z*Math.sin(angle),rootZ+y*Math.sin(angle)+z*Math.cos(angle),
   r,r*(.83+t*.14),r*(1.22+.29*Math.sin(t*Math.PI)),i>2?'tip':'brush',.15-angle);
 }
 faces.sort((a,b)=>b[2]-a[2]);for(const f of faces)poly(f[0],f[1]);
}
const squirrelInk={
 red:['#773820','#a34528','#cb6034','#f09255'],paw:['#342015','#4b2b24','#713b2b','#a46035'],
 cream:['#a86741','#d19a58','#edbd7b','#f9d59a'],pink:['#a24e42','#c46c58','#de8b72','#efaf89'],
 brush:['#773520','#9f4027','#c45c31','#df7f48'],tip:['#71351d','#ad522e','#d98048','#e49a55']
};
function squirrelMarker(o,frame){
 const {s,lane}=o.spot;
 const p=o.p;
 oval(p.x,p.y+Math.max(1,p.k*.04),p.k*.34,p.k*.081,'#453c245e');
 const a=s+.35,b=s-.37,l=lane-.46,r=lane+.46;
 line(vertex(b,l,.025),vertex(b,r,.025),'#f8ce77',Math.max(1.3,p.k*.065));
 line(vertex(b,l,.025),vertex(a,l,.025),'#f8ce77',Math.max(1.3,p.k*.065));
 line(vertex(b,r,.025),vertex(a,r,.025),'#f8ce77',Math.max(1.3,p.k*.065));
 squirrelArt(s,lane,.015,1.1+.2*Math.sin(frame*2+s),squirrelPose('wait',0,frame+s),frame+s);
 // A bobbing acorn above the pickup stays visible even when the runner's
 // head is directly between the camera and a squirrel sitting on the trail.
 const mark=vertex(s,lane,1.66+.10*Math.sin(frame*4+s));
 if(mark){
  const k=R.clamp(mark.k*.22,4,13),x=mark.x,y=mark.y;
  oval(x,y,k*1.17,k*1.17,'#513821');
  oval(x,y,k,k,'#ffe9a8');
  oval(x,y+k*.19,k*.48,k*.59,'#b97434');
  oval(x,y-k*.22,k*.55,k*.32,'#724c2a');
  line({x:x+k*.02,y:y-k*.43},{x:x+k*.22,y:y-k*.64},'#724c2a',Math.max(1,k*.17));
 }

}
function squirrelRider(g,id,support,frame){
 if(!(g.squirrelRide>0||g.squirrelOff>0)||g.ghost||g.done)return;
 const sy=animals[id]?.size?.[1]??1,back=support.saddle??(sy*.81+support.lift);
 const exit=g.squirrelOff>0?R.clamp(1-g.squirrelOff/R.squirrelOff,0,1):null;
 const entry=g.squirrelRide>0?R.clamp((R.squirrelRide-g.squirrelRide)/.44,0,1):1;
 const mode=exit!==null?'dismount':entry<1?'mount':'ride',progress=exit??entry;
 const arc=mode==='ride'?{x:0,back:0,y:back,yaw:.59}:squirrelTransfer(mode,progress,back);
 const settle=exit!==null?-.70*progress-Math.min(1.7,g.speed*R.squirrelOff*progress*.35):0;
 const stride=mode==='ride'?g.stride*.68:frame;
 const throwPhase=g.nutTime>0?R.clamp((R.nutAir-g.nutTime)/.28,0,1):0;
 const s=g.s-.20-arc.back+settle,lane=g.lane+arc.x;
 if(!vertex(s,lane,arc.y))return;
 if(arc.ground){
  const shadow=vertex(s,lane,.014);
  if(shadow)oval(shadow.x,shadow.y,shadow.k*.25,shadow.k*.076,'#45311e45');
 }
 squirrelArt(s,lane,arc.y,arc.yaw,squirrelPose(mode,progress,stride,throwPhase,g.speed/R.maxSpeed),frame);
}

function nutArt(o){
 const p=o.p,k=R.clamp(p.k*.14,1.6,9);
 if(o.tail)line(o.tail,p,'#ffe09b99',Math.max(1,k*.41));
 oval(p.x,p.y,k,k*.73,'#60391d');oval(p.x-k*.13,p.y-k*.13,k*.71,k*.52,'#dca95e');
}
function nutReaction(g,support){
 if(g.hit!=='nut'||!(g.impact>0)||g.ghost)return;
 const elapsed=R.clamp(R.nutImpact-g.impact,0,R.nutImpact);
 support.turn=2.58*smoothTurn(elapsed/.24)*smoothTurn(g.impact/.28);
}
function smoothTurn(x){const t=R.clamp(x,0,1);return t*t*(3-2*t);}
function nutBubble(g,support,id){
 if(g.hit!=='nut'||!(g.impact>0)||g.ghost)return;
 const p=vertex(g.s,g.lane,support.lift+(animals[id]?.size?.[1]??1)*1.62);if(!p)return;
 const en=document.documentElement.lang==='en',early=g.impact>R.nutImpact-.65;
 const caption=early?(en?'Ouch!':'Aua!'):(en?'Cut it out!':'Lass das!');
 const font=R.clamp(p.k*.28,9,18);
 c.save();c.font='800 '+font+'px system-ui';c.textAlign='center';c.textBaseline='middle';
 const w=c.measureText(caption).width+14,h=font+9,x=R.clamp(p.x+8,w/2+2,W-w/2-2),y=Math.max(h/2+4,p.y-4);
 c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,7);c.fillStyle='#ffedcd';c.fill();
 poly([{x:x-5,y:y+h/2-2},{x:x+2,y:y+h/2+5},{x:x+2,y:y+h/2-2}],'#ffedcd');
 c.fillStyle='#3f2820';c.fillText(caption,x,y);c.restore();
}

function slab(a,b,l1,r1,l2,r2,color,y=.018){
 poly([vertex(a,l1,y),vertex(a,r1,y),vertex(b,r2,y),vertex(b,l2,y)],color);
}
function water(h,frame,atPlayer){
 const start=Math.max(h.at,atPlayer-3.1),end=h.end;
 for(let a=start;a<end;a+=.85){
  const b=Math.min(end,a+.87),[l1,r1]=R.edges(h,a),[l2,r2]=R.edges(h,b);
  slab(a,b,l1-.15,r1+.15,l2-.15,r2+.15,'#395956');
  slab(a,b,l1+.08,r1-.08,l2+.08,r2-.08,Math.floor(a*2)%2?'#276b82':'#317f93',.026);
  if(Math.floor(a*2)%4===0){
   const f=.28+Math.sin(a+frame*2)*.13,l=l1+(r1-l1)*f;
   line(vertex(a,l,.031),vertex(a,l+(r1-l1)*.25,.031),'#b2e3dc9b',1.25);
  }
 }
 if(start===h.at)line(vertex(start,R.edges(h,start)[0],.04),vertex(start,R.edges(h,start)[1],.04),'#d0bc83',1.6);
 line(vertex(end,R.edges(h,end)[0],.04),vertex(end,R.edges(h,end)[1],.04),'#d0bc83',1.6);
}
function logArt(h){
 const mid=(h.at+h.end)*.5,p=vertex(mid,(h.left+h.right)*.5,.25);if(!p)return;
 const faces=[],n=8;
 function ring(edge,i){
  const a=i*TAU/n;return vertex(mid+Math.cos(a)*(h.span*.5),edge,.27+Math.sin(a)*.265);
 }
 const rings=[h.left,h.right].map(x=>Array.from({length:n},(_,i)=>ring(x,i)));
 for(let i=0;i<n;i++){const j=(i+1)%n;faces.push([[rings[0][i],rings[0][j],rings[1][j],rings[1][i]],
  ['#53331f','#7d492a','#ac6b39','#b97740','#754728','#58351f','#51331f','#51331f'][i]]);}
 faces.push([rings[0],'#d49c60'],[rings[1],'#d49c60']);
 faces.filter(f=>f[0].every(Boolean)).sort((a,b)=>b[0].reduce((r,x)=>r+x.z,0)/b[0].length-a[0].reduce((r,x)=>r+x.z,0)/a[0].length).forEach(f=>poly(...f));
}
function raftArt(o,frame){
 const {s,lane,y,halfWidth:w,halfDepth:d}=o.deck;
 const a=s-d,b=s+d,l=lane-w,r=lane+w;
 // Low floating logs, beveled hardwood deck, rope lashing and brass corners.
 for(const side of [l+.38,r-.38]){
  slab(a-.21,b+.22,side-.46,side+.46,side-.46,side+.46,'#304955',.038);
  slab(a-.13,b+.14,side-.35,side+.35,side-.35,side+.35,'#825238',.092);
  const nose=vertex(a-.18,side,.11);
  if(nose)oval(nose.x,nose.y,nose.k*.34,nose.k*.11,'#ce9e56');
  for(let j=0;j<3;j++){
   const shift=(j*.35+frame*.72)%1.05,from=a-.42-shift;
   line(vertex(from,side+shift*.65,.042),vertex(from-.12,side+.38+shift*.74,.042),'#b2d8d2a4',1.25);
  }
 }
 poly([vertex(a,l,.13),vertex(a,r,.13),vertex(a,r,y),vertex(a,l,y)],'#643e2a');
 const shades=['#c68544','#d39959','#b77a42','#dba762','#c38b4e','#d29950'];
 for(let i=0;i<8;i++){
  const p=a+(b-a)*i/8,q=a+(b-a)*(i+1)/8;
  slab(p+.018,q-.018,l+.045,r-.045,l+.045,r-.045,shades[(i+(o.index||0))%shades.length],y);
  const knot=l+.71+((i*3.71)%1.52)*(r-l-1.42)/1.52;
  line(vertex(p+.17,knot,y+.008),vertex(p+.20,Math.min(r-.18,knot+.52),y+.008),'#754e326d',1);
 }
 for(const side of [l+.20,r-.20]){
  const ink=o.ferry?'#f8d78e':['#f4cb79','#d9e8b3','#eecda5'][o.index%3];
  slab(a+.04,b-.04,side-.088,side+.088,side-.088,side+.088,ink,y+.019);
  for(const x of [a+.31,b-.31]){
   slab(x-.13,x+.13,side-.21,side+.21,side-.21,side+.21,'#6a4930',y+.027);
   const p=vertex(x,side,y+.04);if(p)oval(p.x,p.y,Math.max(1,p.k*.04),Math.max(.7,p.k*.018),'#ede1b0');
   line(vertex(x,side-.19,y+.038),vertex(x+.12,side+.21,y+.04),'#e8cc8d',1.8);
  }
 }
 for(const x of [a+.08,b-.08]){
  line(vertex(x,l+.06,y+.025),vertex(x,r-.06,y+.025),'#fff0bb',2.2);
 }
}

function waterLanding(h,g){
 const rescue=R.raftRescuePose(h,g);
 if(!rescue||rescue.p>=2.12)return;
 const t=R.clamp(rescue.p/.67,0,1),s=g.s;
 const p=vertex(s,g.lane,.045);if(!p)return;
 c.save();
 if(t>=1){
  for(let i=0;i<3;i++){
   const q=vertex(s+.17+i*.27,g.lane+Math.sin(rescue.p*18+i)*.17,.028);
   if(q){c.globalAlpha=(.46-i*.11)*(rescue.climbing?.66:1);oval(q.x,q.y,q.k*(.20+i*.12),q.k*.055,'#b8e3f2');}
  }
  c.restore();return;
 }
 c.globalAlpha=.92*(1-t);
 for(let i=0;i<2;i++){
  const radius=p.k*(.37+t*1.35+i*.27);
  c.beginPath();c.ellipse(p.x,p.y+2,radius,radius*.32,0,0,TAU);c.strokeStyle=i?'#77bfde':'#e5faff';c.lineWidth=2;c.stroke();
 }
 for(let i=0;i<10;i++){
  const a=i*TAU/10,spread=.14+t*(.85+(i%3)*.17),height=.12+Math.sin(Math.PI*t)*(.48+(i%4)*.13);
  const q=vertex(s+Math.sin(a)*spread,g.lane+Math.cos(a)*spread,height);
  if(q)oval(q.x,q.y,Math.max(1,q.k*.045),Math.max(1,q.k*.061),i%2?'#c5f6ff':'#247598');
 }
 c.restore();
}
function riverBank(h){
 for(const [a,b] of [[h.gate-2,h.at],[h.end,h.end+2.35]]){
  for(let x=a;x<b;x+=.42)slab(x,Math.min(b,x+.39),-R.width,R.width,-R.width,R.width,Math.round((x-a)/.42)%2?'#b08455':'#c69a62',.016);
 }
 for(const edge of [h.at,h.end]){
  line(vertex(edge,-R.width,.041),vertex(edge,R.width,.041),'#ead0a1',2.3);
  for(const side of [-1,1]){
   const lane=side*(R.width-.22);
   line(vertex(edge,lane,.012),vertex(edge,lane,.72),'#6b4a32',3);
   line(vertex(edge,lane,.55),vertex(edge,lane,.73),'#eed095',2.5);
  }
 }
}
function rampArt(h){
 const w=R.width,H=R.featureRise(h,h.gate),color=(b)=>Math.round((b-h.at)/.54)%2?'#ad713f':'#c99456';
 // Exposed triangular stringers and pairs of supports read as a real rise.
 for(const side of [-1,1]){
  const lane=side*(w-.045);
  solidFace([[h.at,lane,0],[h.gate,lane,0],[h.gate,lane,H]],'#6a4432');
  for(const x of [h.at+2.5,h.at+5,h.gate-.5]){
   const y=R.featureRise(h,x);
   line(vertex(x,lane,0),vertex(x,lane,y+.32),'#7a5237',3.3);
   line(vertex(x-.85,lane,.05),vertex(x,lane,y*.83),'#ad7547',2);
  }
 }
 solidFace([[h.gate,-w,0],[h.gate,w,0],[h.gate,w,H],[h.gate,-w,H]],'#805332');
 // An opaque, clipped base and slightly overlapping planks prevent seams
 // from showing the ground through the deck, even from up on the ramp.
 solidFace([[h.at,-w,0],[h.at,w,0],[h.gate,w,H],[h.gate,-w,H]],'#a76c3d');
 for(let b=h.gate;b>h.at;b-=.54){
  const a=Math.max(h.at,b-.55),p=R.featureRise(h,a),q=R.featureRise(h,b);
  solidFace([[a,-w,p],[a,w,p],[b,w,q],[b,-w,q]],color(b));
  line(vertex(a,-w+.09,p+.007),vertex(a,w-.09,p+.007),'#744d34a0',1.1);
  for(const side of [-1,1]){
   const l=side*(w-.17);
   line(vertex(a,l,p+.023),vertex(b,l,q+.023),'#f4d396',2.3);
  }
 }
 for(const side of [-1,1]){
  const lane=side*(w-.1);
  for(let a=h.at+.7;a<h.gate-.4;a+=1.02){
   const b=Math.min(h.gate-.42,a+1.06),p=R.featureRise(h,a),q=R.featureRise(h,b);
   line(vertex(a,lane,p),vertex(a,lane,p+.31),'#6b4c37',2.5);
   line(vertex(a,lane,p+.30),vertex(b,lane,q+.30),'#ddb17a',2.4);
  }
  const x=h.gate-.42,y=R.featureRise(h,x);
  line(vertex(x,lane,y),vertex(x,lane,y+1.14),'#543a28',3);
  poly([vertex(x,lane,y+1.11),vertex(x,lane-side*.71,y+.93),vertex(x,lane,y+.73)],side>0?'#ffe19b':'#f3c35b');
 }
 const M=(d,l)=>vertex(h.gate-d,l,R.featureRise(h,h.gate-d)+.042);
 for(const l of [-2.4,0,2.4])poly([M(1.0,l),M(1.64,l-.38),M(1.52,l),M(1.64,l+.38)],'#fbe5ad');
 line(vertex(h.gate,-w,H+.021),vertex(h.gate,w,H+.021),'#ffdf95',3.4);
}
function eagleArt(o,frame){
 const {s,lane,y,p}=o,k=p.k,flap=Math.sin(frame*7.4+o.offset);
 const P=(u,v,w)=>vertex(s+w,lane+u,y+v);
 poly([P(-.30,0,-.55),P(.31,0,-.55),P(.24,.38,.51),P(-.24,.38,.51)],'#4b301d');
 for(const sign of [-1,1]){
  const h=.63+flap*.38,tip=.37+flap*1.03;
  poly([P(sign*.14,.16,.29),P(sign*1.35,h,.15),P(sign*2.78,tip,-.91),P(sign*1.76,h*.87,-.57),P(sign*.23,.08,-.29)],'#71482b');
  poly([P(sign*.19,.22,.33),P(sign*1.35,h+.04,.2),P(sign*2.78,tip,-.91),P(sign*1.55,h*.94,-.06)],'#b28048');
  for(let i=0;i<5;i++){
   const x=1.68+i*.20;
   poly([P(sign*x,h+(tip-h)*i*.25,-.28-i*.07),P(sign*(x+.18),h+(tip-h)*(i+1)*.25,-.31-i*.07),P(sign*(x-.16),h+(tip-h)*i*.25,-.69-i*.09)],'#4b3324');
  }
 }
 poly([P(-.14,.20,-.35),P(.14,.20,-.35),P(.35,.15,-.79),P(-.35,.15,-.79)],'#94805f');
 const head=P(0,.35,.55);
 if(head){oval(head.x,head.y,head.k*.23,head.k*.22,'#f3dbb1');const bill=P(.03,.31,.78);if(bill)oval(bill.x,bill.y,Math.max(1,k*.12),Math.max(1,k*.085),'#eab23e');}
}
function landingRender(h,g,clock){
 const rescue=R.raftRescuePose(h,g),rise=R.crossingSurface(h,g.s);
 const board=h?.kind==='rafts'&&Number.isFinite(g.boardTime)?R.clamp(g.boardTime/R.raftBoardTime,0,1):null;
 const nearest=()=>{
  const decks=[0,1,2].map(i=>R.raftPose(h,clock,i));
  return decks.reduce((best,d)=>Math.abs(g.s-d.s)<Math.abs(g.s-best.s)?d:best);
 };
 const grip=(deck,dir,p)=>{
  const lip=deck?deck.s-dir*deck.halfDepth:h.at;
  return {reach:Math.max(.31,dir*(lip-g.s)+.13),height:deck?.y??0,
   plant:smoothTurn(p/.22)*smoothTurn((.92-p)/.25)};
 };
 const float=rescue?.p<2.33?null:R.platformAt(h,g.s,g.lane,clock);
 const wet=h&&h.kind!=='eagle'&&g.s>=h.at&&g.s<h.end;
 const slope=h?.kind==='eagle'&&g.s>=h.at&&g.s<=h.gate&&!g.jumpTime?
  z=>R.featureRise(h,Math.min(h.gate,g.s+z))-rise:null;
 // Shadow belongs on the deck, never at the water plane below its planks.
 const shadow=float?float.y+.008:wet?null:
  h?.kind==='eagle'&&g.s>h.gate&&g.s<h.end?null:rise+.012;
 if(rescue)return {lift:rescue.lift,shadow:rescue.p<2.33?null:shadow,slope:null,
  turn:rescue.turn,inWater:rescue.lift<0,swimming:rescue.swimming,climbing:rescue.climbing,
  climbProgress:rescue.climb,climbPitch:rescue.climbing?.42*Math.sin(rescue.climb*Math.PI):0,
  grip:rescue.climbing?grip(rescue.shore?null:nearest(),-1,rescue.climb):null};
 if(board!=null){
  const deck=nearest();
  return {lift:deck.y+.12*Math.sin(Math.PI*board),shadow,slope:null,climbing:true,climbProgress:board,
   climbPitch:.13*Math.sin(Math.PI*board),grip:grip(deck,1,board)};
 }
 // Use the physical deck as the sole plane as soon as the ferry paws are over it.
 if(float&&h?.kind==='ferry'&&g.jumpTime>0)return {lift:g.height+float.y,shadow,slope};
 return {lift:g.height+rise,shadow,slope};
}
function draw(g,frame,steer=0,id='fox',rivals=[]){
 if(!resize())return;
 if(courseId!==g.course){courseId=g.course||'oval';lastFrame=-1;}
 const special=R.featureAt(courseId,g.s),open=R.course(courseId).open,runner=road(g.s,g.lane), ahead=road(g.s+3,g.lane*.64), cam=road(g.s-4.9,g.lane*.90);
 const dt=frame-lastFrame,speed=R.clamp(g.speed/R.maxSpeed,0,1);
 if(lastFrame<0||dt<0||g.s<lastDistance){renderBend=0;lastLane=g.lane;}
 else if(dt>0){
  const maxLaneSpeed=Math.max(.35,Math.min(9,g.speed*.46));
  const laneRate=(g.lane-lastLane)/(dt*maxLaneSpeed);
  const target=turnTarget(cam.a,ahead.a,laneRate,speed);
  renderBend=easeTurn(renderBend,target,dt);
 }
 lastLane=g.lane;lastDistance=g.s;lastFrame=frame;
 const heading=Math.atan2(-(ahead.x-cam.x),ahead.z-cam.z);sn=Math.sin(heading);cs=Math.cos(heading);X=cam.x;Z=cam.z;Y=2.22+(special?.kind==='eagle'?R.featureRise(special,g.s)*.88:0);CX=W*.5;CY=H*.37;F=Math.max(H*.95,Math.min(W*.67,H*1.52));pitchC=racePC;pitchS=racePS;
 if(special?.kind==='eagle'&&g.s>=special.at-6&&g.s<=special.end+5){
  const t=R.clamp((g.s-(special.at-6))/6,0,1)*R.clamp((special.end+5-g.s)/5,0,1);
  const angle=.105+t*.047;pitchC=Math.cos(angle);pitchS=Math.sin(angle);Y+=t*.38;
 }
 const worldClock=g.time,woodland=courseId==='squirrels';
 const bg=c.createLinearGradient(0,0,0,H);bg.addColorStop(0,woodland?'#ecdbbc':'#cadabb');bg.addColorStop(.22,woodland?'#f8d99a':'#f7dfa1');bg.addColorStop(.47,woodland?'#a58552':'#9b9f5d');bg.addColorStop(1,woodland?'#73572c':'#586b35');c.fillStyle=bg;c.fillRect(0,0,W,H);
 const sun=c.createRadialGradient(W*.66,H*.12,0,W*.66,H*.12,H*.59);sun.addColorStop(0,'#ffecb67e');sun.addColorStop(1,'#ffe9a000');c.fillStyle=sun;c.fillRect(0,0,W,H*.59);
 let start=Math.floor(g.s/2)*2;
 for(let s=start+104;s>=start-8;s-=2){
  let tint=(Math.abs(Math.floor(s/2))%4);strip(s,s+2.035,-R.width-.74,R.width+.74,['#746443','#82714a','#82714b','#786b45'][tint]);
  strip(s,s+2.035,-R.width,R.width,['#b68b53','#ba8f56','#bb9159','#b68d54'][tint]);
  strip(s,s+2.036,-3.53,-3.24,'#c29a6270');strip(s,s+2.036,3.7,3.95,'#99734966');
  if(s<start+43){
   for(let j=0;j<4;j++){let tau=Math.sin(s*9.131+j*12.23)*.5+.5,p=road(s+.27+j*.46,-4.75+tau*9.5),sp=proj(p.x,.012,p.z);if(sp&&sp.y<H)oval(sp.x,sp.y,Math.max(.5,sp.k*.033),Math.max(.4,sp.k*.011),j%2?'#f0c78674':'#6d512b52');}
  }
 }
 const hazards=R.upcoming(g,-8,94);
 for(const h of hazards)if(h.kind!=='log'){
  if(h.kind==='eagle'){water({...h,at:h.at+9},frame,g.s);rampArt({...h,gate:h.at+9});}
  else{
   water(h,frame,g.s);
   if(h.kind==='ferry'||h.kind==='rafts')riverBank({...h,gate:h.at-(special.at-special.gate)});
  }
 }
 const end=Math.round((g.s+22)/R.total)*R.total;
 if(end<=g.laps*R.total&&end>=g.s-7&&end<g.s+104)for(let i=0;i<14;i++)for(let q=0;q<2;q++)strip(end-.30+q*.38,end+.10+q*.38,-R.width+i*R.width/7,-R.width+(i+1)*R.width/7,(i+q)%2?'#f7eed2':'#4c4433');
 const objects=[];
 if(special&&special.end>=g.s-10&&special.at<=g.s+94){
  const ferry=special.kind==='ferry',rafts=special.kind==='rafts';
  if(ferry||rafts){
   const decks=ferry?[R.ferryPose(special,worldClock)]:[0,1,2].map(i=>R.raftPose(special,worldClock,i));
   // Decks are part of the track surface. Sorting a deck's center against a
   // runner's ground shadow was painting the boards on top of planted paws.
   for(let i=decks.length-1;i>=0;i--)raftArt({deck:decks[i],ferry,index:i},frame);
  }else{
   const riders=[g,...rivals].filter(r=>r&&!r.ghost&&r.s>special.gate+.08&&r.s<special.end);
   const birds=riders.length?riders.map((r,i)=>({s:r.s+.28,lane:r.lane,y:R.featureRise(special,r.s)+1.62,offset:i*.45})):
    [{s:special.gate+4+Math.sin(frame*.85)*3.3,lane:Math.sin(frame*1.17)*3.15,y:4.7+Math.sin(frame*1.85)*.35,offset:0}];
   for(const bird of birds){const p=vertex(bird.s,bird.lane,bird.y);if(p)objects.push({kind:'eagle',p,...bird});}
  }
 }
 if(courseId==='squirrels'){
  const group=[g,...rivals].filter(r=>r&&!r.ghost&&!r.left);
  for(const spot of R.squirrelSpotsNear(g)){
   if(spot.s<g.s-.3||spot.s>g.s+58)continue;
   const p=vertex(spot.s,spot.lane,.035);
   if(p)objects.push({kind:'squirrel',p,spot});
  }
  for(const runner of group){
   if(!(runner.nutTime>0))continue;
   const target=group.find(r=>r!==runner&&r.id===runner.nutTarget);
   if(!target)continue;
   const t=R.clamp(1-runner.nutTime/R.nutAir,0,1);
   const point=u=>vertex(runner.s+(target.s-runner.s)*u,runner.lane+((runner.nutLane??target.lane)-runner.lane)*u,1.28+Math.sin(Math.PI*u)*2);
   const p=point(t);if(p)objects.push({kind:'nut',p,tail:point(Math.max(0,t-.11))});
  }
 }
 for(const h of hazards)if(h.kind==='log'){
  const p=vertex((h.at+h.end)*.5,(h.left+h.right)*.5);if(p)objects.push({kind:'log',p,h});
 }
 if(woodland&&!autumnTrees){
  autumnTrees=trees.map(tree=>{
   const a=document.createElement('canvas');a.width=tree.width;a.height=tree.height;
   const ctx=a.getContext('2d');ctx.filter='hue-rotate(-29deg) saturate(1.42)';ctx.drawImage(tree,0,0);return a;
  });
 }
 const loop=Math.floor(g.s/R.total),propGroups=open?[]:[roundProps];
 if(open){
  const pool=woodland?autumnProps:openProps;
  for(let i=Math.max(0,loop-1);i<=Math.min(g.laps,loop+1);i++){
   if(!pool[i])pool[i]=makeProps(woodland?'squirrels':'ridge',i);
   propGroups.push(pool[i]);
  }
 }
 for(const group of propGroups)for(const a of group){if(Math.abs(a.x-X)+Math.abs(a.z-Z)>150)continue;const p=proj(a.x,0,a.z);if(p&&p.z<108&&p.x>-p.k*a.h-W*.1&&p.x<W+p.k*a.h+W*.1)objects.push({...a,p});}
 for(let l=Math.max(0,loop-1);l<=Math.min(g.laps-1,loop+1);l++)R.stars.forEach((s,i)=>{let at=l*R.total+s.at;if(Math.abs(at-g.s)>95||g.seen.has(l+':'+i)||special&&at>=special.at&&at<=special.end)return;let p=road(at,s.lane),k=proj(p.x,.72+Math.sin(frame*3+i)*.12,p.z);if(k)objects.push({kind:'star',p:k,i});});
 if(end<=g.laps*R.total&&end>=g.s-7&&end<g.s+85){let p=road(end),q=proj(p.x,0,p.z);if(q)objects.push({kind:'gate',p:q,at:end});}
 for(const rival of rivals){
  if(!rival||rival.left||rival.done||Math.abs(R.relative(g.s,rival.s,courseId))>86)continue;
  const pos=road(rival.s,rival.lane),p=proj(pos.x,0,pos.z);
  if(p&&p.z>=1&&p.z<84&&p.x>-p.k*2&&p.x<W+p.k*2)objects.push({kind:'rival',pos,p,rival});
 }
 const fp=proj(runner.x,0,runner.z);if(fp)objects.push({kind:'runner',p:fp});
 objects.sort((a,b)=>b.p.z-a.p.z);
 for(let o of objects){let p=o.p,k=p.k;
  if(o.kind==='tree'){let h=o.h*k,w=h*.69; if(p.z<42)oval(p.x+k*.46,p.y,w*.43,h*.065,'#33462455');c.drawImage((woodland?autumnTrees:trees)[o.art],p.x-w*.5,p.y-h,w,h);}
  else if(o.kind==='grass'){
   if(p.z>50)continue;let d=k*o.h;c.fillStyle='#657f3d';c.beginPath();c.moveTo(p.x-d*.65,p.y);c.quadraticCurveTo(p.x-d*.9,p.y-d*.55,p.x-d*.83,p.y-d*.87);c.quadraticCurveTo(p.x-d*.18,p.y-d*.59,p.x,p.y);c.quadraticCurveTo(p.x+d*.17,p.y-d*.76,p.x+d*.68,p.y-d);c.quadraticCurveTo(p.x+d*.75,p.y-d*.48,p.x+d*.48,p.y);c.fill();
   let colors=['#ffd86c','#f0c5d6','#d2b5ee','#fff5cf'];for(let i=0;i<3;i++){let xx=p.x+(i-1)*d*.55,yy=p.y-d*(.48+i%2*.29);line({x:xx,y:yy},{x:p.x,y:p.y},'#536b33',Math.max(1,d*.08));oval(xx,yy,d*.19,d*.16,colors[o.petal]);}
  }else if(o.kind==='stone'){let d=k*o.h;oval(p.x,p.y,d*1.15,d*.27,'#47574070');poly([{x:p.x-d,y:p.y},{x:p.x-d*.73,y:p.y-d*.51},{x:p.x+d*.39,y:p.y-d*.76},{x:p.x+d*.92,y:p.y-d*.2},{x:p.x+d*.7,y:p.y}],'#887c5c');poly([{x:p.x-d*.73,y:p.y-d*.51},{x:p.x+d*.39,y:p.y-d*.76},{x:p.x+d*.62,y:p.y-d*.46},{x:p.x-d*.34,y:p.y-d*.24}],'#b4a886');}
  else if(o.kind==='post'){
   let top=proj(o.x,o.h,o.z);line(p,top,'#6b4d2c',Math.max(1,k*.17));if(top)line({x:p.x+k*.047,y:p.y},{x:top.x+k*.047,y:top.y},'#b88b4d',Math.max(.6,k*.058));
  } else if(o.kind==='log')logArt(o.h);
  else if(o.kind==='eagle')eagleArt(o,frame);
  else if(o.kind==='star')star(p,frame,o.i);
  else if(o.kind==='squirrel')squirrelMarker(o,frame);
  else if(o.kind==='nut')nutArt(o);
  else if(o.kind==='rival'){
   const r=o.rival,v=R.clamp(r.speed/R.maxSpeed,0,1),bend=turnTarget(road(r.s-3).a,road(r.s+3).a,0,v);
   // The time-trial shadow has no collision shape and never occludes the player.
   if(r.ghost){c.save();c.globalAlpha=.34;}
   const otherFeature=R.featureAt(courseId,r.s),support=landingRender(otherFeature,r,worldClock);
   nutReaction(r,support);
   animal(o.pos,r.stride,r.speed>.1||support.swimming,0,support.lift,r.jumpTime,r.animal,frame,bend,v,r.ghost,support);
   if(courseId==='squirrels'){squirrelRider(r,r.animal,support,frame);nutBubble(r,support,r.animal);}
   waterLanding(otherFeature,r);
   if(r.ghost)c.restore();
  }
  else if(o.kind==='runner'){const support=landingRender(special,g,worldClock);nutReaction(g,support);animal(runner,g.stride,g.speed>.1||support.swimming,support.turn||support.climbing?0:steer,support.lift,g.jumpTime,id,frame,renderBend,speed,false,support);
   if(courseId==='squirrels'){squirrelRider(g,id,support,frame);nutBubble(g,support,id);}
   waterLanding(special,g);
  }
  else if(o.kind==='gate'){
   let a=road(o.at,-R.width-.18),b=road(o.at,R.width+.18);
   let al=proj(a.x,0,a.z),bl=proj(b.x,0,b.z),ah=proj(a.x,2.7,a.z),bh=proj(b.x,2.7,b.z);
   line(al,ah,'#6d472a',Math.max(2,k*.22));line(bl,bh,'#6d472a',Math.max(2,k*.22));
   let at=proj(a.x,3.28,a.z),bt=proj(b.x,3.28,b.z);poly([ah,bh,bt,at],'#234b32');
   if(at&&bt&&ah&&bh){let x=(at.x+bt.x)/2,y=(at.y+bt.y+ah.y+bh.y)/4;c.save();c.translate(x,y);c.rotate(Math.atan2(bt.y-at.y,bt.x-at.x));c.fillStyle='#ffeab4';c.textAlign='center';c.textBaseline='middle';c.font='800 '+Math.min(25,Math.max(5,k*.36))+'px system-ui';c.fillText(document.documentElement.lang==='en'?(open?(end===0?'START':end>=g.laps*R.total?'FINISH':'PASS '+(Math.round(end/R.total)+1)):'START / FINISH'):(open?(end===0?'START':end>=g.laps*R.total?'ZIEL':'LAUF '+(Math.round(end/R.total)+1)):'START / ZIEL'),0,0);c.restore();}
  }
 }
 const fade=c.createLinearGradient(0,0,0,H);fade.addColorStop(0,'#fff0a512');fade.addColorStop(.55,'#ffffff00');fade.addColorStop(1,'#20361a14');c.fillStyle=fade;c.fillRect(0,0,W,H);
}
draw.preview=(id)=>{
 if(!resize())return;
 c.fillStyle='#21392a';c.fillRect(0,0,W,H);
 X=0;Z=-3.48;Y=1.38;sn=0;cs=1;pitchC=previewPC;pitchS=previewPS;CX=W*.5;CY=H*.49;F=H*1.52;
 animal({x:0,z:0,a:1.15},0,false,0,0,0,id,0,0,0);
};
return draw;
}
window.TierScene={create};
})();
