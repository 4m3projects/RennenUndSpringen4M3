/* Perspective, meshes and lighting for the 3D view only. Coordinates come from the race; nothing here changes a move. */
const RaceDepth=(()=>{
 const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
 const PI=Math.PI, turn=PI*2;
 function camera(w,h,anchor,z,orbit=null){
  const focal=Math.min(w*1.35,h*1.20), scale=clamp(Math.min(w/525,h/196),.42,1.28),distance=focal/scale;
  const yaw=Number.isFinite(orbit?.yaw)?orbit.yaw:.57;
  const pitch=Number.isFinite(orbit?.pitch)?clamp(orbit.pitch,.20,.95):h>w*.92?.42:.43;
  const cx=Math.cos(yaw),sx=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const pitch0=h>w*.92?.42:.43;
  const orbitBlend=orbit?clamp(Math.abs(Math.sin((yaw-.57)/2))*5+Math.abs(pitch-pitch0)*2.1,0,1):0;
  const x0=w*(.37+.13*orbitBlend),y0=h*(h>w*.92?.685:.71),near=distance*.16;
  const depth=(x,d,y=0)=>distance+((x-anchor)*sx+(d-z)*cx)*cp-y*sp;
  const project=(x,d,y=0)=>{
   const q=focal/Math.max(near,depth(x,d,y)),df=(x-anchor)*sx+(d-z)*cx;
   return [x0+((x-anchor)*cx-(d-z)*sx)*q,y0-(df*sp+y*cp)*q];
  };
  // Clip in world space before projection so turning past a face never
  // folds the course or drags vertices behind the eye across the view.
  function clip(points,closed=true){
   const out=[];
   let previous=closed?points.at(-1):points[0],prevDepth=depth(...previous);
   for(const point of points){
    const value=depth(...point);
    if((value>=near)!==(prevDepth>=near)){
     const q=(near-prevDepth)/(value-prevDepth);
     out.push(point.map((v,i)=>previous[i]+(v-previous[i])*q));
    }
    if(value>=near)out.push(point);
    previous=point;prevDepth=value;
   }
   return out.map(p=>project(...p));
  }
  const eye=[anchor-distance*sx*cp,z-distance*cx*cp,distance*sp];
  Object.assign(project,{clip,eye,depth,near});
  const extent=w/scale*2.35+200;
  return {project,depth,near,scale,width:w,height:h,scaleAt:(x,d,y=0)=>focal/Math.max(near,depth(x,d,y)),eye,
   left:anchor-extent,right:anchor+extent,horizon:y0-focal*Math.tan(pitch)};
 }
 const projected=(sc,p)=>sc.clip?sc.clip(p):p.map(v=>sc(...v));
 const worldPoly=(c,sc,p,col,stroke,width)=>polygon(c,projected(sc,p),col,stroke,width);
 const boxFace=(c,sc,p,col,stroke)=>worldPoly(c,sc,p,col,stroke,.9);
 function worldLine(c,sc,col,width,...points){
  if(points.length<2)return;
  for(let i=1;i<points.length;i++){
   const part=sc.clip?sc.clip([points[i-1],points[i]],false):points.slice(i-1,i+1).map(v=>sc(...v));
   if(part.length>=2)line(c,col,width,...part);
  }
 }
 function polygon(c,points,fill,stroke,width=1){
  if(points.length<3)return;
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
  c.fillStyle=fill;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
 }
 function line(c,col,width,...points){
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=col;c.lineWidth=width;c.stroke();
 }
 function blob(c,sc,x,z,y,rx,rz,a=0.24,color='35,40,31'){
  for(let k=0;k<3;k++){
   const f=1-k*.19;
   worldPoly(c,sc,Array.from({length:16},(_,i)=>{const a=i*turn/16;return [x+Math.cos(a)*rx*f,z+Math.sin(a)*rz*f,y]}),'rgba('+color+','+a*(.36+k*.1)+')');
  }
 }
 function terrain(c,cam,w,h,b,night,multiplayer){
  const sc=cam.project,a=cam.left,d=cam.right,front=-76,back=105;
  const quad=(x,y,z,zz,H,col,stroke)=>worldPoly(c,sc,[[x,z,H],[y,z,H],[y,zz,H],[x,zz,H]],col,stroke);
  // Fill the view on either side of the raised track instead of leaving a
  // near edge fixed to the screen as the spectator circles the runner.
  const floor=c.createLinearGradient(0,h*.36,0,h);
  floor.addColorStop(0,night?'#3f5b5f':b.near);
  floor.addColorStop(1,night?'#212e38':'#4d6549');
  const extent=d-a;
  quad(a,d,-Math.max(2200,extent),Math.max(2200,extent),-60,floor);
  const field=c.createLinearGradient(0,Math.max(0,cam.horizon-18),0,h*.88);
  field.addColorStop(0,night?'#526976':'#b0c7a2');
  field.addColorStop(.64,night?'#49645d':'#94ad70');
  field.addColorStop(1,night?'#37564f':b.grass);
  quad(a,d,back,Math.max(2200,extent),-5,field);
  const eyeSide=cam.eye[1]<front?front:cam.eye[1]>back?back:null;
  if(eyeSide!==null){
   worldPoly(c,sc,[[a,eyeSide,0],[d,eyeSide,0],[d,eyeSide,-60],[a,eyeSide,-60]],b.dirt[1],b.dirt[2]);
   for(let i=1;i<=3;i++)worldLine(c,sc,['#f0c28364','#3c261944','#f0c28333'][i-1],1.3,[a,eyeSide,-i*14],[d,eyeSide,-i*14]);
  }
  const near=c.createLinearGradient(0,h*.24,0,h);
  near.addColorStop(0,night?'#54726c':b.bright);
  near.addColorStop(1,night?'#304d45':b.grass);
  quad(a,d,front,back,0,near);
  for(const z of [front,back])worldLine(c,sc,night?'#95b0a88c':'#c6da858b',1.8,[a,z,.2],[d,z,.2]);
  quad(a,d,-24,multiplayer?77:49,0,b.sand,b.dirt[0]);
  quad(a,d,-21,multiplayer?74:46,.3,night?'#cab7a560':'#fff0c24f');
  for(const z of multiplayer?[0,44]:[0])quad(a,d,z-9,z+11,.5,night?'#dfcab326':'#fff6d134');
  for(let i=Math.floor(a/37);i<=d/37;i++){
   const x=i*37+Math.abs(i*19%14),q=cam.scaleAt(x,10);
   for(const z of [-55,-22,35,81]){
    const [px,py]=sc(x+((i*i+17)%19),z,.5);
    if(cam.depth(x,z,.5)<cam.near||px<-10||px>w+10||py>h+8)continue;
    polygon(c,[sc(x,z,.5),sc(x+6,z+3,.5),sc(x+10,z+1,.5),sc(x+6,z-2,.5)],night?'#bac0a45c':'#f8e6ab9a');
    if(z===-55||z===81)for(let k=0;k<3;k++){
     line(c,k===1?b.bright:b.dark,Math.max(.7,q*1.1),sc(x+k*3,z+2,.5),sc(x+2+k*5,z+4,8+(i*i+k)%11));
    }
   }
  }
  // Three depth bands of solid low-poly trees; the distant band is muted by haze.
  for(const [z,step] of [[790,251],[467,267],[299,257],[150,251]]){
   for(let i=Math.floor(a/step)-1;i<=d/step;i++){
    const x=i*step+Math.abs(i*47%92)+z*.74,s=32+Math.abs(i*13%22),height=s*3,pt=sc(x,z,0);
    if(cam.depth(x,z,0)<cam.near||pt[0]<-70||pt[0]>w+65)continue;
    blob(c,sc,x+15,z-8,.4,s*1.13,s*.64,.22);
    polygon(c,[sc(x-5,z,0),sc(x+5,z,0),sc(x+4,z,height*.66),sc(x-4,z,height*.66)],night?'#514e48':'#716044');
    for(let k=0;k<2;k++){
     const level=height*.36+k*height*.22,r=s*(1-k*.25),y=level+height*.48;
     const c0=sc(x-r,z,level),c1=sc(x,z-r*.65,level-5),c2=sc(x+r,z,level),tip=sc(x+3,z,y);
     polygon(c,[c0,c1,tip],z>550?'#718e7d':z>330?b.near:b.dark);
     polygon(c,[c1,c2,tip],z>550?'#8ba38c':z>330?b.far:b.grass);
     line(c,z>400?'#c9e6c63c':b.bright+'9a',1,tip,c2);
    }
   }
  }
 }
 function box(c,sc,a,b,n,f,lo,hi,palette){
  const [ex,ez,ey]=sc.eye||[-Infinity,-Infinity,Infinity];
  const sideX=ex<a?a:ex>b?b:null,sideZ=ez<n?n:ez>f?f:null;
  if(sideX!==null)boxFace(c,sc,[[sideX,n,lo],[sideX,f,lo],[sideX,f,hi],[sideX,n,hi]],palette[0],palette[3]);
  if(sideZ!==null)boxFace(c,sc,[[a,sideZ,lo],[b,sideZ,lo],[b,sideZ,hi],[a,sideZ,hi]],palette[1],palette[3]);
  const top=ey>=hi?hi:ey<=lo?lo:null;
  if(top!==null)boxFace(c,sc,[[a,n,top],[b,n,top],[b,f,top],[a,f,top]],palette[2],palette[3]);
 }
 function crate(c,sc,a,b,h){
  blob(c,sc,(a+b)*.5+14,21,.2,(b-a)*.64,55,.34);
  box(c,sc,a,b,-22,68,0,h,['#805034','#b67e50','#eed0a2','#77503a']);
  const zside=(sc.eye?.[1]??-Infinity)<-22?-22.3:(sc.eye?.[1]??0)>68?68.3:null;
  for(let i=1;i<5;i++){
   const z=-22+i*18,k=a+(b-a)*i/5;
   if(!sc.eye||sc.eye[2]>=h)worldLine(c,sc,'#986d47',1.25,[a+1,z,h+.1],[b-1,z,h+.1]);
   if(zside!==null)worldLine(c,sc,'#7c5035',1.05,[k,zside,.5],[k,zside,h-1]);
  }
  for(const n of [-24,61])box(c,sc,a-2,b+2,n,n+9,h,h+2.7,['#b5794c','#be8658','#fff0c9','#ad7851']);
  if(zside===null)return;
  worldPoly(c,sc,[[a+3,zside,7],[a+9,zside,5],[b-3,zside,h-7],[b-8,zside,h-4]],'#d39a66','#a26a43',1);
  for(const x of [a+6,b-6])for(const y of [5,h-5]){
   if(sc.depth&&sc.depth(x,zside,y)<sc.near)continue;
   const [px,py]=sc(x,zside,y);
   c.beginPath();c.arc(px,py,1.25,0,turn);c.fillStyle='#59452d';c.fill();
  }
 }
 function water(c,sc,a,b,elapsed){
  const q=(n,f,y,col,stroke)=>worldPoly(c,sc,[[a,n,y],[b,n,y],[b,f,y],[a,f,y]],col,stroke);
  q(-76,310,-4,'#438a97','#669882');
  const bank=(sc.eye?.[1]??0)<-76?-76:(sc.eye?.[1]??0)>310?310:null;
  if(bank!==null)worldPoly(c,sc,[[a,bank,-4],[b,bank,-4],[b,bank,-60],[a,bank,-60]],'#356a80','#3b6a78');
  q(-70,134,-3.5,'#76bac0');
  for(let j=0;j<18;j++){
   const u=((j*19+elapsed*2)%100)/100,m=a+u*(b-a-17)+4,z=-68+(j*47)%275;
   worldLine(c,sc,j%3===0?'#d8fbf2bb':'#b8e4de87',1.1,[m,z,-2.8],[m+5,z+2,-2.8],[m+13,z+2,-2.8]);
  }
 }
 function raft(c,sc,x,z,w){
  blob(c,sc,x+4,z,-2,w*.56,21,.23,'24,66,74');
  box(c,sc,x-w/2,x+w/2,z-20,z+20,-5,1.5,['#785239','#9f6841','#e6b983','#77513a']);
  for(let i=1;i<5;i++){const a=x+w*(i/5-.5);line(c,'#95603a',1,sc(a,z-19,1.7),sc(a,z+19,1.7));}
  for(const d of [z-16,z+16])line(c,'#eed0a4',2.2,sc(x-w*.46,d,2),sc(x+w*.46,d,2));
 }
 function wheel(c,sc,x,z,spin,charge,active){
  const radius=46,cy=48,front=z+(sc.eye?.[1]>z?21:-21),back=2*z-front;
  blob(c,sc,x+12,z,.2,55,33,.29);
  for(const d of [front,back]){
   box(c,sc,x-29,x-21,d-4,d+4,0,27,['#735139','#895c3a','#cd9b64','#795231']);
   box(c,sc,x+21,x+29,d-4,d+4,0,27,['#735139','#895c3a','#cd9b64','#795231']);
  }
  const pos=(n,d,r=radius)=>sc(x+Math.cos(n)*r,d,cy+Math.sin(n)*r);
  const ring=(d,r)=>Array.from({length:24},(_,j)=>pos(j*turn/24,d,r));
  polygon(c,ring(back,radius+2),'#84624c','#644531',1.2);
  polygon(c,ring(back,radius-7),'#bd9c7d');
  for(let j=0;j<24;j++){
   const a=j*turn/24,b=(j+1)*turn/24;
   polygon(c,[pos(a,front),pos(b,front),pos(b,back),pos(a,back)],['#d7a168','#ad774b','#e2b486'][j%3],'#956841',.55);
  }
  c.save();
  // Draw only the front rim, leaving the inside and the running hamster readable.
  const path=ring(front,radius+2);c.beginPath();path.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
  c.strokeStyle='#7b5238';c.lineWidth=4;c.stroke();
  c.strokeStyle='#f3cb93';c.lineWidth=2;c.stroke();
  for(let j=0;j<9;j++){const a=spin+j*turn/9;line(c,'#e1ba8daa',.85,pos(a,front,radius-5),pos(a,back,radius-5));}
  if(active&&charge>0){const n=Math.max(2,Math.ceil(charge*24));line(c,'#fce5a4',2.6,...Array.from({length:n+1},(_,j)=>pos(-PI/2+charge*turn*j/n,front,radius+7)));}
  c.restore();
 }
 const palette={
  Flocke:[[204,137,69],[251,224,174],[235,190,154],[167,108,95]],
  'Pünktchen':[[136,120,143],[246,231,211],[220,178,171],[130,91,115]],
  Kiesel:[[203,117,57],[253,225,164],[234,176,132],[171,97,84]],
  'Ähre':[[144,99,69],[242,222,193],[207,156,132],[138,89,87]]};
 const meshes=new Map;
 function unitMesh(long,lat){
  const key=long+':'+lat;if(meshes.has(key))return meshes.get(key);
  const vertices=[];
  for(let i=0;i<=lat;i++)for(let j=0;j<long;j++){
   const a=PI*i/lat,b=turn*j/long;
   vertices.push([Math.cos(b)*Math.sin(a),Math.sin(b)*Math.sin(a),Math.cos(a)]);
  }
  const face=[];
  for(let i=0;i<lat;i++)for(let j=0;j<long;j++){
   const a=i*long+j,b=i*long+(j+1)%long;
   face.push(i===0?[a,a+long,b+long]:i===lat-1?[b,a,a+long]:[a,a+long,b+long,b]);
  }
  const result={vertices,face};meshes.set(key,result);return result;
 }
 const colorCache=new Map;
 function lit(rgb,l){
  const level=Math.round(l*26),key=rgb.join(',')+':'+level;
  let col=colorCache.get(key);
  if(!col){col='rgb('+rgb.map(v=>clamp(Math.round(v*level/26),0,255)).join(',')+')';colorCache.set(key,col);}
  return col;
 }
 // The same mesh painter is used for characters and environment objects.
 function model(c,cam,transform,hand=1,shade=1,minHeight=-Infinity){
  const sc=cam.project,polys=[];
  function shape(a,d,h,rx,rz,ry,color,fine=false,marking=null,deform=null,mirror=1){
   const {vertices,face}=unitMesh(fine?12:8,fine?8:6);
   const coords=vertices.map(([x,z,y])=>transform(...(deform?deform(x*rx,z*rz,y*ry):[a+x*rx,d+z*rz,h+y*ry])));
   const depths=coords.map(v=>cam.depth(...v));
   const flat=coords.map(v=>sc(...v));
   for(const fit of face){
    if(fit.every(i=>depths[i]<cam.near))continue;
    let world=fit.map(i=>coords[i]),part=false;
    if(world.some(p=>p[2]<minHeight)){
     const cut=[];
     for(let i=0;i<world.length;i++){
      const p=world[i],q=world[(i+world.length-1)%world.length];
      if((p[2]>=minHeight)!==(q[2]>=minHeight)){
       const t=(minHeight-q[2])/(p[2]-q[2]);cut.push([q[0]+(p[0]-q[0])*t,q[1]+(p[1]-q[1])*t,minHeight]);
      }
      if(p[2]>=minHeight)cut.push(p);
     }
     world=cut;part=true;
    }
    if(world.length<3)continue;
    const points=part||fit.some(i=>depths[i]<cam.near)?projected(sc,world):fit.map(i=>flat[i]);
    if(points.length<3)continue;
    const [A,B,C]=points;
    if(hand*mirror*((B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]))>=-.002)continue;
    let nx=0,nz=0,ny=0;
    for(const i of fit){nx+=vertices[i][0]/rx;nz+=vertices[i][1]/rz;ny+=vertices[i][2]/ry;}
    const normal=transform(nx,nz,ny),center=transform(0,0,0);
    const [dx,dz,dy]=normal.map((n,i)=>n-center[i]),len=Math.hypot(dx,dz,dy)||1;
    const light=shade*(.71+.36*Math.max(0,(-.30*dx-.40*dz+.86*dy)/len)+.07*Math.max(0,-dz/len));
    const surface=marking?marking(nx*rx/fit.length,nz*rz/fit.length,ny*ry/fit.length):color;
    polys.push({points,col:lit(surface,light),depth:fit.reduce((sum,i)=>sum+depths[i],0)/fit.length});
   }
  }
  return {shape,paint(){
   polys.sort((a,b)=>b.depth-a.depth);
   for(const q of polys)polygon(c,q.points,q.col,q.col,.65);
  }};
 }
 function bird(c,cam,{at,z,height,direction=1,time=0,dive=0,carrying=false,bank=0,reduced=false,owl=false}){
  if(cam.depth(at,z,height)<cam.near)return;
  const brown=owl?[131,110,111]:[108,75,47],dark=owl?[86,71,81]:[72,50,37];
  const neck=owl?[197,173,149]:[162,115,64],face=owl?[223,199,169]:[177,131,72];
  const beak=[233,175,71],eyes=[29,24,29],leg=[181,129,69];
  const s=carrying?1.27:.86+.40*dive,k=direction<0?-1:1;
  const tip=(carrying?-.18:-.44*dive),cs=Math.cos(tip),sn=Math.sin(tip);
  const tilt=clamp(bank,-1,1)*.20,tc=Math.cos(tilt),ts=Math.sin(tilt);
  const flight=(x,d,y)=>{
   const v=y*tc+d*ts;
   return [at+k*(x*cs-v*sn)*s,z+(d*tc-y*ts)*s,height+(x*sn+v*cs)*s];
  };
  const m=model(c,cam,flight,k);
  const flap=reduced?.28:Math.sin(time*(carrying?12:9.5))*.86;
  for(const side of [-1,1]){
   const wing=(x,d,y)=>{
    const span=20+d;
    return [-6+x-.17*Math.max(0,span),side*(10+span*Math.cos(flap)-y*Math.sin(flap)),2+span*Math.sin(flap)+y*Math.cos(flap)];
   };
   m.shape(0,0,0,23,26,6.6,brown,false,null,wing,side);
   for(let i=0;i<5;i++){
    const feather=(x,d,y)=>wing(-8-i*4+x,14+i*2.7+d,-1.5+y);
    m.shape(0,0,0,8.5,15+i%3*3,2.1,i%2?dark:brown,false,null,feather,side);
   }
   m.shape(3,side*7,-12,4,3.8,carrying||dive>.72?14:7,leg);
   if(carrying||dive>.72)m.shape(9,side*7,-23,8,4,2.7,beak);
  }
  m.shape(-25,0,-1,17,12,4,dark);
  m.shape(0,0,0,27,15,12,brown,true);
  m.shape(13,0,4,14,12,10,neck);
  m.shape(owl?22:21,0,owl?8:7,owl?13:10,owl?14:8,owl?14:9,face,true);
  for(const side of [-1,1]){
   if(owl){
    m.shape(29,side*6.2,9,5.2,7,8,[207,180,158]);
    m.shape(33,side*6,10.5,2.5,3.6,4.2,beak);
    m.shape(35,side*6,10.5,1.3,1.8,2.2,eyes);
    m.shape(17,side*8,20,3.5,3.6,7,dark);
   }else m.shape(24,side*6.4,9,1.9,1.9,2,eyes);
  }
  m.shape(owl?35:30,0,owl?5:5,owl?4:8,3.8,3.3,beak);
  m.shape(owl?37:35,0,owl?3:2,2.4,2.7,3.2,beak);
  m.paint();
 }
 function cat(c,cam,x,z,y,direction,style,t,reduced){
  if(cam.depth(x,z,y)<cam.near)return;
  const fur=[169,107,63],stripe=[96,66,54],cream=[236,192,139],dark=[61,43,42],eyes=[224,208,113];
  const k=direction<0?-1:1,jump=style==='jump',low=style==='crouch',carry=style==='carry';
  const gait=reduced?0:Math.sin(t*13),rise=low?-9:jump?5:0;
  const trans=(a,d,h)=>[x+k*a,z+d,y+h];
  const m=model(c,cam,trans,k);
  const coat=(x,z,y)=>y<-.49?cream:Math.sin(x*11+z*2+y*2)>.70?stripe:fur;
  for(const sign of [-1,1]){
   m.shape(-22+gait*7*sign-(jump?13:0),sign*10,8+rise*.35,6.5,4.7,10,fur);
   m.shape(19-gait*7*sign+(jump?14:0),sign*9,8+rise*.35,5.7,4.5,11,fur);
   m.shape(-19+gait*7*sign-(jump?13:0),sign*10,2+rise*.17,6.5,4.9,3.6,stripe);
   m.shape(23-gait*7*sign+(jump?14:0),sign*9,3+rise*.17,6.3,4.5,3.8,stripe);
  }
  for(let i=0;i<7;i++){
   const h=21+rise+8*Math.sin(i/6*2.4);
   m.shape(-32-i*4.8,Math.sin(i*.39+gait*.8)*i*.67,h,4.8,3.9-i*.25,4.1-i*.25,i%2?fur:stripe);
  }
  m.shape(-4,0,20+rise,32,14,12.7,fur,true,coat);
  const neck=carry?17:23+rise*.5;
  m.shape(21,0,neck,12,12,11,fur);
  m.shape(28,0,neck+4,13.3,12.5,11,fur,true);
  for(const side of [-1,1]){
   const ear=(a,d,h)=>[25+a,side*(7+d+.16*h),neck+16+h];
   m.shape(0,0,0,4.5,3.3,7.6,stripe,false,null,ear,side);
   m.shape(35,side*8.6,neck+6,3,2.2,3.1,eyes);
   m.shape(36.8,side*9.5,neck+6,1.35,1.3,2.4,dark);
   m.shape(36,side*4.6,neck,6,5.4,4.2,cream);
  }
  m.shape(42,0,neck+1.4,2.5,3.7,2,dark);
  m.paint();
 }
 function butterfly(c,cam,x,z,y,t,index,reduced,night){
  if(cam.depth(x,z,y)<cam.near)return;
  const sc=cam.project,flap=reduced?.34:.24+.68*Math.sin(t*24+index*2);
  const colors=night?['#a59a98','#d0b998','#6b5659']:[['#f5ae3f','#ffd970','#7d3b21'],['#dc698c','#fca0af','#763b66'],['#68b3c9','#addef0','#355775']][index%3];
  for(const side of [-1,1]){
   const wing=(a,d,h)=>[x+a,z+side*d*Math.cos(flap),y+h+d*Math.sin(flap)];
   worldPoly(c,sc,[wing(0,0,0),wing(6,5,0),wing(5,13,0),wing(-2,17,0),wing(-9,8,0),wing(-6,3,0)],colors[0],colors[2],.9);
   worldPoly(c,sc,[wing(2,7,.2),wing(2,12,.2),wing(-3,13,.2),wing(-5,9,.2)],colors[1]);
  }
  worldLine(c,sc,colors[2],1.7,[x-7,z,y],[x+5,z,y]);
 }
 function ring(c,cam,x,z,y,r,alpha,frontOnly=false){
  const sc=cam.project,slices=28,polys=[],parts=8;
  const pos=(u,v)=>[x+(r+4.4*Math.cos(v))*Math.cos(u),z+(r+4.4*Math.cos(v))*Math.sin(u),y+3.1*Math.sin(v)];
  const mid=cam.depth(x,z,y);
  for(let i=0;i<slices;i++){
   const u=i*turn/slices,u2=(i+1)*turn/slices;
   for(let j=0;j<parts;j++){
    const v=j*turn/parts,v2=(j+1)*turn/parts;
    const p=[pos(u,v),pos(u2,v),pos(u2,v2),pos(u,v2)];
    const dep=p.reduce((q,w)=>q+cam.depth(...w),0)/4;
    if(frontOnly!==(dep<mid))continue;
    const peach=(i+2)%7<2?[255,235,201]:[240,98,57];
    polys.push({p,dep,color:lit(peach,.78+.25*Math.max(0,Math.sin((v+v2)/2)))});
   }
  }
  c.save();c.globalAlpha*=alpha;
  polys.sort((a,b)=>b.dep-a.dep);
  for(const a of polys)worldPoly(c,sc,a.p,a.color,a.color,.55);
  c.restore();
 }
 function ripple(c,cam,x,z,t){
  for(let i=0;i<2;i++){
   const q=(t*(2.15+i*.45)+i*.35)%1,r=7+30*q;
   const points=Array.from({length:25},(_,j)=>[x+r*Math.cos(j*turn/24),z+r*.77*Math.sin(j*turn/24),-2.7]);
   const path=projected(cam.project,points);
   c.save();c.globalAlpha*=.78*(1-q);
   if(path.length>1)line(c,i?'#b8e4de':'#edfff8',1.45,...path);
   c.restore();
  }
 }
 function particles(c,cam,x,z,y,t,{mode='splash',reduced=false}={}){
  const dry=mode==='dry',sand=mode==='sand',size=dry?1.18:sand?.86:1;
  const sc=cam.project,items=[];
  for(let j=0;j<(reduced?6:20);j++){
   const a=j*2.39996,q=reduced?.28+(j%4)*.11:((t*(dry?1.46:sand?2.45:3.2)+j*.17)%1+1)%1;
   const reach=(dry?56:sand?39:28)+(j%4)*15, lift=(dry?47:sand?33:39)+(j%3)*15;
   const px=x+Math.cos(a)*(4+q*reach),pz=z+Math.sin(a)*(4+q*reach),py=y+lift*q*(1-q)*3.1;
   if(cam.depth(px,pz,py)<cam.near)continue;
   items.push({px,pz,py,q,j,depth:cam.depth(px,pz,py)});
  }
  items.sort((a,b)=>b.depth-a.depth);
  for(const {px,pz,py,q,j} of items){
   const [sx,sy]=sc(px,pz,py),r=Math.max(.7,(1.6+j%3*.45)*cam.scaleAt(px,pz,py)*size);
   c.save();c.globalAlpha*=1-q*(dry?.62:.87);
   polygon(c,[[sx-r,sy],[sx-r*.1,sy-r*1.1],[sx+r,sy-r*.2],[sx+r*.7,sy+r*.66],[sx-r*.25,sy+r]],sand?(j%3?'#d79c54':'#f9d69a'):(j%3?'#287aa7':'#88cee3'),sand?'#8f5d35':'#163b53',Math.max(.75,r*.34));
   c.restore();
  }
 }
 function tunnel(c,cam,a,b,z,hide=false){
  const sc=cam.project,depth=cam.depth;
  const entry=(x,y)=>worldPoly(c,sc,Array.from({length:24},(_,j)=>{
   const u=j*turn/24;return [x+Math.cos(u)*(y?14:20),z+Math.sin(u)*(y?11:16),y?.5:1];
  }),y?'#261f22':hide?'#67924c':'#754e37');
  if(!hide){
   const pts=Array.from({length:21},(_,j)=>{const q=j/20;return [a+(b-a)*q,z,-46*Math.pow(Math.sin(PI*q),.55)]});
   // Open-diorama treatment: a visible earthen corridor recessed into the
   // course lets players still see the hamster while taking a shortcut.
   const faces=[];
   for(let i=1;i<pts.length;i++)for(let band=0;band<8;band++){
    const u=PI*.18+PI*1.32*band/8,v=PI*.18+PI*1.32*(band+1)/8;
    const shift=(p,n)=>[p[0],p[1]+18*Math.cos(n),p[2]+17*Math.sin(n)];
    const face=[shift(pts[i-1],u),shift(pts[i],u),shift(pts[i],v),shift(pts[i-1],v)];
    faces.push({face,dep:face.reduce((q,p)=>q+depth(...p),0)/4,col:['#74513a','#5e3d2c','#4f362b','#4c3227','#6c4631','#79523a','#896940','#9c744b'][band]});
   }
   faces.sort((a,b)=>b.dep-a.dep);for(const q of faces)worldPoly(c,sc,q.face,q.col,q.col,.8);
  }
  for(const x of hide?[a]:[a,b]){entry(x,0);entry(x,1);}
 }
 function sand(c,cam,x,z){
  const sc=cam.project;
  blob(c,sc,x+4,z,1.1,52,29,.28);
  const a=Array.from({length:20},(_,i)=>{const t=i*turn/20;return [x+50*Math.cos(t),z+27*Math.sin(t),2]});
  const b=a.map(([px,pz])=>[x+(px-x)*.91,z+(pz-z)*.88,7]);
  const walls=a.map((p,i)=>{const j=(i+1)%a.length;const pts=[p,a[j],b[j],b[i]];return {pts,d:pts.reduce((q,w)=>q+cam.depth(...w),0)/4};}).sort((u,v)=>v.d-u.d);
  for(const {pts} of walls)worldPoly(c,sc,pts,'#ab7948','#986037',1);
  worldPoly(c,sc,b,'#f1cb85','#ffd995',1.4);
  for(let i=0;i<13;i++){
   const t=i*2.39996,q=Math.sqrt((i+.5)/13);
   const px=x+Math.cos(t)*39*q,pz=z+Math.sin(t)*20*q;
   blob(c,sc,px,pz,7.2,2+i%3,1.4,.28,'144,99,53');
  }
 }
 function flax(c,cam,x,z,phase,eaten,reduced){
  const sc=cam.project,q=phase??0,bend=reduced?(q>.25?.75:0):clamp(q/.56,0,1)*clamp((1-q)*8,0,1);
  const parts=[];
  for(let i=-1;i<=1;i++){
   const top=64+(i===0?13:0)+i*4;
   const path=Array.from({length:8},(_,j)=>{
    const u=j/7;return [x+i*(6+9*u)-bend*39*u*u,z+i*6,top*u-bend*32*u*u];
   });
   worldLine(c,sc,'#70803b',2.2,...path);
   for(let j=2;j<6;j+=2){
    const [px,pz,py]=path[j];
    worldPoly(c,sc,[[px,pz,py],[px+7,pz-5,py+5],[px+11,pz-3,py+11],[px+6,pz,py+9]],'#8da354','#6c823a',.6);
   }
   const [px,pz,py]=path.at(-1),m=model(c,cam,(a,d,h)=>[px+a,pz+d,py+h]);
   m.shape(0,0,0,eaten?3.3:5.7,3.8,eaten?3.4:5.9,eaten?[134,106,65]:[185,139,71]);
   if(!eaten)m.shape(-.5,0,3.7,2.1,2.5,3.2,[143,103,54]);
   parts.push({m,d:cam.depth(px,pz,py)});
  }
  parts.sort((u,v)=>v.d-u.d);for(const {m} of parts)m.paint();
 }
 function hamster(c,cam,p,z,{reduced=false,crush=null,small=false,phase=null,amount=0,rolls=2}={}){
  const sc=cam.project,worldX=p.x,y=p.y,face=p.face<0?-1:1;
  const dist=cam.depth(worldX,z,y);
  const [cutX,cutY]=sc(worldX,z,y);
  if(dist<cam.near||cutX<-125||cutX>cam.width+125||cutY<-145||cutY>cam.height+145)return;
  const fur=palette[p.onlineLook]||palette[p.fur]||palette.Flocke;
  const sand=phase==='sand',hungry=phase==='flax',paddle=phase==='paddle',dry=phase==='dry',carry=phase==='carry',out=phase==='climbOut',tunnel=phase==='tunnel';
  const size=(p.fur==='Ähre'?1.18:p.fur==='Kiesel'?1.09:1)*(small?.76:1)*(tunnel?.69:1)*(carry?.84:1);
  const moving=(p.moving||tunnel)&&!reduced,t=(p.step||0)*.35,gait=moving?Math.sin(t):0;
  const hold=reduced?0:Math.sin(amount*(dry?35:carry?25:22));
  const reach=hungry?Math.sin(Math.PI*clamp(amount*1.24,0,1)):0;
  const lean=hungry?.93*reach:out?.82:paddle?.095*hold:carry?-.29:p.climb>=0?.57:p.drop>=0?-.22:moving?.045*gait:0;
  const rise=moving?1.8*Math.abs(gait):paddle?1.9*hold:sand?5:0;
  const roll=sand&&!reduced?amount*turn*rolls:dry?.29*hold:carry?.15*hold:paddle?.09*hold:0;
  const cos=Math.cos(lean),sin=Math.sin(lean),cr=Math.cos(roll),sr=Math.sin(roll);
  // All poses, including the wet and carried ones, move solid world-space
  // volumes. The shadow, particles and UI never substitute a side sprite.
  const world=(a,d,h)=>{
   const dh=(h-17)*cr+d*sr, dz=d*cr-(h-17)*sr;
   return [worldX+face*(a*cos-dh*sin+reach*5)*size,z+(dz+(dry?4*hold:0))*size,y+(17+a*sin+dh*cos+rise+reach*6)*size];
  };
  const hamsterModel=model(c,cam,world,face,paddle||out?.83:dry?.89:tunnel?.92:1,paddle||out?-3.2:-Infinity);
  const shape=hamsterModel.shape;
  const [base,cream,feet,ear]=fur, dark=[45,33,33], white=[255,251,235];
  for(const side of [-1,1]){
   const index=side===1?1:-1;
   const swim=paddle||out||carry?Math.sin(amount*(carry?25:18)+side*1.9)*(reduced?0:1):0;
   shape(-16+(gait*7*index+swim*6),side*(12+(paddle?4:0)),6+Math.max(0,gait*5*index+swim*5)+(carry?-7:0),10,6,5,feet);
   shape(14-gait*9*index-swim*8+reach*11,side*(12+(paddle?5:0)),6+Math.max(0,-gait*6*index-swim*7)+reach*9+(out?9:carry?-4:0),8,5.5,4.7,feet);
  }
  const tint=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
  const belly=(x,z,y)=>tint(base,cream,clamp((-.30-y)*2.1,0,1));
  shape(-12,0,22,26,19,21,base,true,belly);
  shape(12,0,27,22,17,19,base,true,belly);
  for(const side of [-1,1]){
   shape(17,side*10,20,15,8.5,11,cream,true);
   shape(5,side*10.8,43,7.6,5.2,9.7,base);
   shape(6.7,side*13.9,44,5.3,3.8,6.8,ear);
   shape(20,side*13.2,30,6.25,4.5,6.45,cream);
   shape(21,side*16.8,30.4,4.7,2.7,5.35,dark);
   shape(22,side*19,32.2,1.6,1.5,1.6,white);
  }
  shape(30,0,23,9.3,9.5,6.4,cream);
  shape(38,0,25.1,3.7,4.7,3.2,dark);
  hamsterModel.paint();
  if(!p.effect&&dist>0){
   const whisker=face>=1?'#655046a0':'#6d5648a0';
   for(const j of [0,1])line(c,whisker,.75,sc(...world(32,-6,25-j*2.5)),sc(...world(39,-13-j*2,27-j*4)));
  }
  if(crush!==null){const pt=sc(...world(21,-18.5,30.4));c.font='bold '+Math.max(9,12*cam.scaleAt(worldX,z,y))+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#e96187';c.fillText('♥',...pt);c.textAlign='left';c.textBaseline='alphabetic';}
 }
 return {camera,terrain,crate,water,raft,box,wheel,blob,hamster,ring,ripple,particles,tunnel,sand,flax,bird,cat,butterfly,worldPoly,worldLine};
})();
if(typeof module!=='undefined')module.exports=RaceDepth;
