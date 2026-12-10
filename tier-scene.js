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
if(typeof module!=='undefined'&&module.exports){module.exports={leapPose};return;}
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
const trees=Array.from({length:8},(_,k)=>treeArt(k)),props=[];
for(let s=1;s<R.total;s+=2.8){
 for(let side of [-1,1]){
  const off=side*(8+rnd()*11), p=R.track(s+rnd()*2,off);
  props.push({...p,kind:'tree',art:Math.floor(rnd()*trees.length),h:5+rnd()*7});
  if(rnd()<.65){const deep=R.track(s,side*(15+rnd()*13));props.push({...deep,kind:'tree',art:Math.floor(rnd()*trees.length),h:7+rnd()*7});}
  const tuft=R.track(s+.6,side*(R.width+.65+rnd()*1.7));props.push({...tuft,kind:rnd()<.28?'stone':'grass',h:.28+rnd()*.28,petal:Math.floor(rnd()*4)});
  if(Math.round(s)%3!==0){const edge=R.track(s+.2,side*(R.width+.25));props.push({...edge,kind:'post',h:.68});}
 }
}
function create(canvas){
const c=canvas.getContext('2d',{alpha:false});
let W=0,H=0,dpr=1,F=1,CX=0,CY=0,X=0,Z=0,Y=0,sn=0,cs=1,pitch=.12;
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return false;const ratio=Math.min(window.devicePixelRatio||1,1.65);if(W!==w||H!==h||ratio!==dpr){W=w;H=h;dpr=ratio;canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);}c.setTransform(dpr,0,0,dpr,0,0);return true;}
function proj(x,y,z){const dx=x-X,dz=z-Z,dy=y-Y,forward=-sn*dx+cs*dz,zz=forward*Math.cos(pitch)-dy*Math.sin(pitch),vy=dy*Math.cos(pitch)+forward*Math.sin(pitch);
 if(zz<.55)return null;
 return {x:CX+(dx*cs+dz*sn)*F/zz,y:CY-vy*F/zz,k:F/zz,z:zz};}
function poly(pts,color){if(pts.some(p=>!p))return;c.fillStyle=color;c.beginPath();for(let i=0;i<pts.length;i++)i?c.lineTo(pts[i].x,pts[i].y):c.moveTo(pts[i].x,pts[i].y);c.closePath();c.fill();}
function line(p,q,ink,w){if(!p||!q)return;c.strokeStyle=ink;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.stroke();}
function oval(x,y,rx,ry,fill){if(rx<=0||ry<=0)return;c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill();}
function strip(a,b,l,r,color){const pts=[[a,l],[a,r],[b,r],[b,l]].map(([s,n])=>{let p=R.track(s,n);return proj(p.x,0,p.z)});poly(pts,color);}
function star(p,time,index){const r=Math.max(2,Math.min(p.k*.33,21)),u=Math.cos(time*2.7+index)*.25+.75; c.save();c.translate(p.x,p.y);c.scale(u,1);c.beginPath();for(let i=0;i<10;i++){let a=i*Math.PI/5-Math.PI/2,sz=r*(i%2?.46:1);i?c.lineTo(Math.cos(a)*sz,Math.sin(a)*sz):c.moveTo(Math.cos(a)*sz,Math.sin(a)*sz);}c.closePath();c.shadowColor='#f9c642';c.shadowBlur=Math.min(11,r);c.fillStyle='#ffcb48';c.fill();c.shadowBlur=0;c.strokeStyle='#fff1a7';c.lineWidth=Math.max(1,r*.14);c.stroke();c.restore();}
const shades={orange:['#b44921','#d2682c','#e38235','#f4a24e'],white:['#9e7d52','#cbb88d','#ead9b5','#fff1d2'],dark:['#342822','#523022','#653d2b','#87563a'],nose:['#120f0c','#211a16','#302523','#483630'],ear:['#743a25','#a3543d','#bc6b52','#dc896b']};
// These profiles are renderer-only. Race simulation never reads the selected animal.
const animals=Object.freeze({
 fox:{fur:'orange',chest:'white',feet:'dark',gait:'walk',tail:'brush'},
 hare:{fur:'hare',chest:'cream',feet:'hare',gait:'hop',tail:'bob',size:[.91,1,.84],head:[.85,1,.77],ear:'long'},
 dog:{fur:'dog',chest:'cream',feet:'cream',gait:'gallop',tail:'wag',size:[1.19,1.11,1.06],head:[1.1,1.02,.93],ear:'flop'},
 cat:{fur:'cat',chest:'cream',feet:'cream',gait:'prowl',tail:'curl',size:[.91,.90,1],head:[.94,.97,.72],ear:'point'},
 wildcat:{fur:'wild',chest:'hare',feet:'wild',gait:'prowl',tail:'rings',size:[1.11,.98,1.08],head:[1.08,1,.76],ear:'round'}
});
Object.assign(shades,{
 hare:['#644535','#89624b','#a67f60','#cba57b'],cream:['#907554','#bd9d71','#e8c99a','#ffebc1'],
 dog:['#653821','#965436','#b97748','#d99c65'],cat:['#6d666b','#99939c','#b9b6c1','#ded9df'],
 wild:['#565047','#807260','#a49678','#bdb192'],stripe:['#302a25','#3b352b','#4d4437','#695d4b'],
 pink:['#694149','#a86a75','#ca8b93','#e4a7aa']
});
function animal(player,phase,alive,steer,lift,jumpTime,id){
 const model=animals[id]??animals.fox,[sx,sy,sz]=model.size??[1,1,1],hop=model.gait==='hop',cycle=phase*(hop?.76:1);
 const faces=[],u=Math.sin(phase*Math.PI*2),inLeap=jumpTime>0,progress=inLeap?1-jumpTime/R.jumpDuration:0;
 const pose=inLeap?leapPose(progress):null,bob=alive&&!inLeap?(hop?Math.pow(.5+.5*Math.sin(cycle*TAU),2)*.14:(Math.cos(phase*Math.PI*4)+1)*.025):0;
 const aa=player.a-steer*.17,ss=Math.sin(aa),cc=Math.cos(aa),pc=Math.cos(pose?.[0]??0),ps=Math.sin(pose?.[0]??0);
 const rig=(x,y,z)=>[x,.60+(y-.60)*pc+z*ps+(pose?.[1]??0),z*pc-(y-.60)*ps];
 const worldPoint=(x,y,z)=>proj(player.x+x*sx*cc-z*sz*ss,y*sy+bob+lift,player.z+x*sx*ss+z*sz*cc);
 const point=(x,y,z)=>worldPoint(...rig(x,y,z));
 function body(cx,cy,cz,rx,ry,rz,key,rot=0,rigged=true){
  const n=8,m=5,vs=[],C=Math.cos(rot),S=Math.sin(rot);
  for(let j=0;j<=m;j++){let v=Math.PI*j/m;for(let i=0;i<n;i++){let a=i*TAU/n,x=rx*Math.sin(v)*Math.cos(a),y=ry*Math.cos(v),z=rz*Math.sin(v)*Math.sin(a);vs.push((rigged?point:worldPoint)(cx+x,cy+y*C-z*S,cz+y*S+z*C));}}
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
   let f=[vs[j*n+i],vs[(j+1)*n+i],vs[(j+1)*n+(i+1)%n],vs[j*n+(i+1)%n]];
   if(f.some(p=>!p))continue;
   const shade=clampShade(Math.round(1.3+1.25*Math.cos((i+.5)*TAU/n)+.8*Math.cos((j+.5)*Math.PI/m)));
   faces.push([f,shades[key][shade],f.reduce((sum,p)=>sum+p.z,0)/4]);
  }
 }
 function tri(v,ink){let p=v.map(a=>point(...a));if(p.every(Boolean))faces.push([p,ink,p.reduce((a,b)=>a+b.z,0)/3]);}
 let shadow=proj(player.x,.012,player.z);if(shadow){oval(shadow.x+shadow.k*.09,shadow.y,shadow.k*.49,shadow.k*.16,lift>.3?'#3b27132e':'#3b27134a');oval(shadow.x,shadow.y,shadow.k*.30,shadow.k*.1,lift>.3?'#3b271326':'#3b27134b');}
 const [hw,hh,hd]=model.head??[1,1,1];
 body(0,.61,-.04,.29,.26,.56,model.fur,.05);
 body(0,.65,.32,.27,.25,.30,model.chest,-.3);
 body(0,.94,.46,.255*hw,.24*hh,.31*hd,model.fur,-.14);
 body(0,.865,.46+.235*hd,.145*hw,.12,.233*hd,model.chest,-.18);
 body(0,.91,.46+.426*hd,.070,.055,.060,'nose');
 if(hop) for(const side of [-1,1]) body(side*.18,.41,-.37,.15,.25,.29,model.fur,-.5);
 if(id==='wildcat'){
  for(const z of [-.32,-.12,.08])body(0,.804,z,.205,.064,.033,'stripe',-.22);
  for(const side of [-1,1]) body(side*.19,.68,-.08,.12,.148,.037,'stripe',.38);
 }
 for(let sign of [-1,1]){
  let x=sign*.165*hw;
  if(model.ear==='long'){
   const lean=alive?.13*Math.sin(cycle*TAU):0;
   body(x,1.355,.42,.085,.38,.093,model.fur,lean-.14);
   body(x,1.365,.475,.051,.292,.061,'pink',lean-.14);
  }else if(model.ear==='flop'){
   const lean=alive?.19*Math.sin(phase*TAU+sign):0;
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
  body(sign*.202*hw,1.0,.46+.148*hd,.045,.045,.03,'nose');
  for(let j=0;j<2;j++){
    const a=cycle*TAU+(sign>0?(hop?0:model.gait==='gallop'?.8:Math.PI):0)+j*(hop?2.45:2.8), front=j===0;
    const swing=alive?Math.sin(a)*(hop&&!front?.34:model.gait==='prowl'?.27:.23):0,pawLift=alive?Math.max(0,Math.cos(a))*(hop?.20:.13):0,base=front?.34:-.35;
    if(!pose){
     body(sign*.197,.405+pawLift*.19,base+swing*.44,.083,.194,.090,model.fur,swing*2.5);
     body(sign*.199,.203+pawLift,base+swing*.86,.062,.157,.062,model.feet,swing*2);
     body(sign*.201,.065+pawLift,base+swing+.05,.070,.049,.112,model.feet);
     continue;
    }
    const blend=Math.min(1,progress*8,(1-progress)*8),mix=(walk,leap)=>walk+(leap-walk)*blend;
    const n=front?2:6,hip=rig(sign*.197,.55,base);
    const knee=[sign*mix(.199,front?.26:.29),mix(.30+pawLift*.6,pose[n+2]),mix(base+swing*.64,pose[n+3])];
    const foot=[sign*mix(.201,front?.27:.30),mix(.07+pawLift,pose[n]),mix(base+swing+.05,pose[n+1])];
    function segment(a,b,r,key){
     const dy=b[1]-a[1],dz=b[2]-a[2];body((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,Math.hypot(dy,dz)*.57,r, key,Math.atan2(dz,dy),false);
    }
    segment(hip,knee,front?.076:.093,model.fur);segment(knee,foot,.061,model.feet);
    body(...foot,.075,.05,.115,model.feet,front?-.14:.18,false);
  }
 }
 const tail=pose?.[10]??0;
 if(model.tail==='bob'){body(0,.62,-.62,.135,.153,.17,'cream',.24);}
 else if(model.tail==='brush'){
 body(u*.065,.56+tail*.12,-.52,.17,.16,.29,'orange',-.20-tail*.45);
 body(.035+u*.14,.55+tail*.36,-.84,.177,.169,.33,'orange',.09-tail*.8);
 body(.052+u*.20,.52+tail*.61,-1.12,.126,.112,.23,'white',.24-tail*.9);
 body(.075+u*.24,.49+tail*.75,-1.27,.065,.067,.117,'white',.33-tail);
 }else{
  const rings=model.tail==='rings',wag=model.tail==='wag',sway=u*(wag?.19:.09);
  for(let i=0;i<7;i++){
   const q=i/6,r=(rings?.113:wag?.090:.076)*(1-.32*q);
   const y=.58+(wag?.49:model.tail==='curl'?.58:.19)*q+tail*.30*q;
   const z=-.49-q*(wag?.59:.84);
   body(sway*q+.12*q*q,y,z,r,r,.134,rings&&i%2===0?'stripe':wag&&i===6?'cream':model.fur,.34);
  }
 }
 faces.sort((a,b)=>b[2]-a[2]);for(const f of faces)poly(f[0],f[1]);
}
const clampShade=(n)=>Math.min(3,Math.max(0,n));
function draw(g,frame,steer=0,id='fox'){
 if(!resize())return;
 const runner=R.track(g.s,g.lane), ahead=R.track(g.s+3,g.lane*.64), cam=R.track(g.s-4.9,g.lane*.90);
 const heading=Math.atan2(-(ahead.x-cam.x),ahead.z-cam.z);sn=Math.sin(heading);cs=Math.cos(heading);X=cam.x;Z=cam.z;Y=2.22;CX=W*.5;CY=H*.37;F=Math.max(H*.95,Math.min(W*.67,H*1.52));pitch=.105;
 const bg=c.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#cadabb');bg.addColorStop(.22,'#f7dfa1');bg.addColorStop(.47,'#9b9f5d');bg.addColorStop(1,'#586b35');c.fillStyle=bg;c.fillRect(0,0,W,H);
 const sun=c.createRadialGradient(W*.66,H*.12,0,W*.66,H*.12,H*.59);sun.addColorStop(0,'#ffecb67e');sun.addColorStop(1,'#ffe9a000');c.fillStyle=sun;c.fillRect(0,0,W,H*.59);
 let start=Math.floor(g.s/2)*2;
 for(let s=start+104;s>=start-8;s-=2){
  let tint=(Math.abs(Math.floor(s/2))%4);strip(s,s+2.035,-R.width-.74,R.width+.74,['#746443','#82714a','#82714b','#786b45'][tint]);
  strip(s,s+2.035,-R.width,R.width,['#b68b53','#ba8f56','#bb9159','#b68d54'][tint]);
  strip(s,s+2.036,-3.53,-3.24,'#c29a6270');strip(s,s+2.036,3.7,3.95,'#99734966');
  if(s<start+43){
   for(let j=0;j<4;j++){let tau=Math.sin(s*9.131+j*12.23)*.5+.5,p=R.track(s+.27+j*.46,-4.75+tau*9.5),sp=proj(p.x,.012,p.z);if(sp&&sp.y<H)oval(sp.x,sp.y,Math.max(.5,sp.k*.033),Math.max(.4,sp.k*.011),j%2?'#f0c78674':'#6d512b52');}
  }
 }
 const end=Math.round((g.s+22)/R.total)*R.total;
 if(end>=g.s-7&&end<g.s+104)for(let i=0;i<14;i++)for(let q=0;q<2;q++)strip(end-.30+q*.38,end+.10+q*.38,-R.width+i*R.width/7,-R.width+(i+1)*R.width/7,(i+q)%2?'#f7eed2':'#4c4433');
 const objects=[];
 for(const a of props){if(Math.abs(a.x-X)+Math.abs(a.z-Z)>150)continue;const p=proj(a.x,0,a.z);if(p&&p.z<108&&p.x>-p.k*a.h-W*.1&&p.x<W+p.k*a.h+W*.1)objects.push({...a,p});}
 const loop=Math.floor(g.s/R.total);
 for(let l=Math.max(0,loop-1);l<=Math.min(g.laps-1,loop+1);l++)R.stars.forEach((s,i)=>{let at=l*R.total+s.at;if(Math.abs(at-g.s)>95||g.seen.has(l+':'+i))return;let p=R.track(at,s.lane),k=proj(p.x,.72+Math.sin(frame*3+i)*.12,p.z);if(k)objects.push({kind:'star',p:k,i});});
 if(end>=g.s-7&&end<g.s+85){let p=R.track(end),q=proj(p.x,0,p.z);if(q)objects.push({kind:'gate',p:q,at:end});}
 const fp=proj(runner.x,0,runner.z);if(fp)objects.push({kind:'runner',p:fp});
 objects.sort((a,b)=>b.p.z-a.p.z);
 for(let o of objects){let p=o.p,k=p.k;
  if(o.kind==='tree'){let h=o.h*k,w=h*.69; if(p.z<42)oval(p.x+k*.46,p.y,w*.43,h*.065,'#33462455');c.drawImage(trees[o.art],p.x-w*.5,p.y-h,w,h);}
  else if(o.kind==='grass'){
   if(p.z>50)continue;let d=k*o.h;c.fillStyle='#657f3d';c.beginPath();c.moveTo(p.x-d*.65,p.y);c.quadraticCurveTo(p.x-d*.9,p.y-d*.55,p.x-d*.83,p.y-d*.87);c.quadraticCurveTo(p.x-d*.18,p.y-d*.59,p.x,p.y);c.quadraticCurveTo(p.x+d*.17,p.y-d*.76,p.x+d*.68,p.y-d);c.quadraticCurveTo(p.x+d*.75,p.y-d*.48,p.x+d*.48,p.y);c.fill();
   let colors=['#ffd86c','#f0c5d6','#d2b5ee','#fff5cf'];for(let i=0;i<3;i++){let xx=p.x+(i-1)*d*.55,yy=p.y-d*(.48+i%2*.29);line({x:xx,y:yy},{x:p.x,y:p.y},'#536b33',Math.max(1,d*.08));oval(xx,yy,d*.19,d*.16,colors[o.petal]);}
  }else if(o.kind==='stone'){let d=k*o.h;oval(p.x,p.y,d*1.15,d*.27,'#47574070');poly([{x:p.x-d,y:p.y},{x:p.x-d*.73,y:p.y-d*.51},{x:p.x+d*.39,y:p.y-d*.76},{x:p.x+d*.92,y:p.y-d*.2},{x:p.x+d*.7,y:p.y}],'#887c5c');poly([{x:p.x-d*.73,y:p.y-d*.51},{x:p.x+d*.39,y:p.y-d*.76},{x:p.x+d*.62,y:p.y-d*.46},{x:p.x-d*.34,y:p.y-d*.24}],'#b4a886');}
  else if(o.kind==='post'){
   let top=proj(o.x,o.h,o.z);line(p,top,'#6b4d2c',Math.max(1,k*.17));if(top)line({x:p.x+k*.047,y:p.y},{x:top.x+k*.047,y:top.y},'#b88b4d',Math.max(.6,k*.058));
  } else if(o.kind==='star')star(p,frame,o.i);
  else if(o.kind==='runner')animal(runner,g.stride,g.speed>.1,steer,g.height,g.jumpTime,id);
  else if(o.kind==='gate'){
   let a=R.track(o.at,-R.width-.18),b=R.track(o.at,R.width+.18);
   let al=proj(a.x,0,a.z),bl=proj(b.x,0,b.z),ah=proj(a.x,2.7,a.z),bh=proj(b.x,2.7,b.z);
   line(al,ah,'#6d472a',Math.max(2,k*.22));line(bl,bh,'#6d472a',Math.max(2,k*.22));
   let at=proj(a.x,3.28,a.z),bt=proj(b.x,3.28,b.z);poly([ah,bh,bt,at],'#234b32');
   if(at&&bt&&ah&&bh){let x=(at.x+bt.x)/2,y=(at.y+bt.y+ah.y+bh.y)/4;c.save();c.translate(x,y);c.rotate(Math.atan2(bt.y-at.y,bt.x-at.x));c.fillStyle='#ffeab4';c.textAlign='center';c.textBaseline='middle';c.font='800 '+Math.min(25,Math.max(5,k*.36))+'px system-ui';c.fillText(document.documentElement.lang==='en'?'START / FINISH':'START / ZIEL',0,0);c.restore();}
  }
 }
 const fade=c.createLinearGradient(0,0,0,H);fade.addColorStop(0,'#fff0a512');fade.addColorStop(.55,'#ffffff00');fade.addColorStop(1,'#20361a14');c.fillStyle=fade;c.fillRect(0,0,W,H);
}
draw.preview=(id)=>{
 if(!resize())return;
 c.fillStyle='#21392a';c.fillRect(0,0,W,H);
 X=0;Z=-3.48;Y=1.38;sn=0;cs=1;pitch=.12;CX=W*.5;CY=H*.49;F=H*1.52;
 animal({x:0,z:0,a:1.15},0,false,0,0,0,id);
};
return draw;
}
window.TierScene={create};
})();
