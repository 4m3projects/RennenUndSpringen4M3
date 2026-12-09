/* Perspective, meshes and lighting for the 3D view only. Coordinates come from the race; nothing here changes a move. */
const RaceDepth=(()=>{
 const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
 const PI=Math.PI, turn=PI*2;
 function camera(w,h,anchor,z){
  const focal=Math.min(w*1.35,h*1.20), scale=clamp(Math.min(w/525,h/196),.42,1.28),distance=focal/scale;
  const yaw=.57,pitch=h>w*.92?.42:.43;
  const cx=Math.cos(yaw),sx=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const x0=w*.37,y0=h*(h>w*.92?.685:.71),near=distance*.16;
  const depth=(x,d,y=0)=>distance+((x-anchor)*sx+(d-z)*cx)*cp-y*sp;
  const project=(x,d,y=0)=>{
   const q=focal/Math.max(near,depth(x,d,y)),df=(x-anchor)*sx+(d-z)*cx;
   return [x0+((x-anchor)*cx-(d-z)*sx)*q,y0-(df*sp+y*cp)*q];
  };
  return {project,depth,scale,scaleAt:(x,d,y=0)=>focal/Math.max(near,depth(x,d,y)),eye:[anchor-distance*sx*cp,z-distance*cx*cp,distance*sp],
   left:anchor-Math.min(distance*.72,w/scale*.69),right:anchor+w/scale*3.4+250,horizon:y0-focal*Math.tan(pitch)};
 }
 function polygon(c,points,fill,stroke,width=1){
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
   polygon(c,Array.from({length:16},(_,i)=>{const a=i*turn/16;return sc(x+Math.cos(a)*rx*f,z+Math.sin(a)*rz*f,y)}),'rgba('+color+','+a*(.36+k*.1)+')');
  }
 }
 function terrain(c,cam,w,h,b,night,multiplayer){
  const sc=cam.project,a=cam.left,d=cam.right,front=-76,back=105;
  const quad=(x,y,z,zz,H,col,stroke)=>polygon(c,[sc(x,z,H),sc(y,z,H),sc(y,zz,H),sc(x,zz,H)],col,stroke);
  // A sloping foreground below the running shelf and mist blending into hills.
  const floor=c.createLinearGradient(0,h*.36,0,h);
  floor.addColorStop(0,night?'#3f5b5f':b.near);
  floor.addColorStop(1,night?'#212e38':'#4d6549');
  polygon(c,[sc(a,front,-60),sc(d,front,-60),[w,h],[0,h]],floor);
  const field=c.createLinearGradient(0,Math.max(0,cam.horizon-18),0,h*.88);
  field.addColorStop(0,night?'#526976':'#b0c7a2');
  field.addColorStop(.64,night?'#49645d':'#94ad70');
  field.addColorStop(1,night?'#37564f':b.grass);
  quad(a,d,back,2200,0,field);
  polygon(c,[sc(a,front),sc(d,front),sc(d,front,-60),sc(a,front,-60)],b.dirt[1],b.dirt[2]);
  for(let i=1;i<=3;i++)line(c,['#f0c28364','#3c261944','#f0c28333'][i-1],1.3,sc(a,front,-i*14),sc(d,front,-i*14));
  const near=c.createLinearGradient(0,h*.24,0,h);
  near.addColorStop(0,night?'#54726c':b.bright);
  near.addColorStop(1,night?'#304d45':b.grass);
  quad(a,d,front,back,0,near);
  line(c,night?'#95b0a88c':'#c6da858b',1.8,sc(a,front,.2),sc(d,front,.2));
  quad(a,d,-24,multiplayer?77:49,0,b.sand,b.dirt[0]);
  quad(a,d,-21,multiplayer?74:46,.3,night?'#cab7a560':'#fff0c24f');
  for(const z of multiplayer?[0,44]:[0])quad(a,d,z-9,z+11,.5,night?'#dfcab326':'#fff6d134');
  for(let i=Math.floor(a/37);i<=d/37;i++){
   const x=i*37+Math.abs(i*19%14),q=cam.scaleAt(x,10);
   for(const z of [-55,-22,35,81]){
    const [px,py]=sc(x+((i*i+17)%19),z,.5);
    if(px<-10||px>w+10||py>h+8)continue;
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
    if(pt[0]<-70||pt[0]>w+65)continue;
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
  polygon(c,[sc(a,n,lo),sc(a,f,lo),sc(a,f,hi),sc(a,n,hi)],palette[0],palette[3],.9);
  polygon(c,[sc(a,n,lo),sc(b,n,lo),sc(b,n,hi),sc(a,n,hi)],palette[1],palette[3],.9);
  polygon(c,[sc(a,n,hi),sc(b,n,hi),sc(b,f,hi),sc(a,f,hi)],palette[2],palette[3],.9);
 }
 function crate(c,sc,a,b,h){
  blob(c,sc,(a+b)*.5+14,21,.2,(b-a)*.64,55,.34);
  box(c,sc,a,b,-22,68,0,h,['#805034','#b67e50','#eed0a2','#77503a']);
  for(let i=1;i<5;i++){
   const z=-22+i*18,k=a+(b-a)*i/5;
   line(c,'#986d47',1.25,sc(a+1,z,h+.1),sc(b-1,z,h+.1));
   line(c,'#7c5035',1.05,sc(k,-22,.5),sc(k,-22,h-1));
  }
  for(const n of [-24,61])box(c,sc,a-2,b+2,n,n+9,h,h+2.7,['#b5794c','#be8658','#fff0c9','#ad7851']);
  polygon(c,[sc(a+3,-22.3,7),sc(a+9,-22.3,5),sc(b-3,-22.3,h-7),sc(b-8,-22.3,h-4)],'#d39a66','#a26a43',1);
  for(const x of [a+6,b-6])for(const y of [5,h-5]){
   const [px,py]=sc(x,-22.8,y);
   c.beginPath();c.arc(px,py,1.25,0,turn);c.fillStyle='#59452d';c.fill();
  }
 }
 function water(c,sc,a,b,elapsed){
  polygon(c,[sc(a,-76,-4),sc(b,-76,-4),sc(b,310,-4),sc(a,310,-4)],'#438a97','#669882');
  polygon(c,[sc(a,-76,-4),sc(b,-76,-4),sc(b,-76,-60),sc(a,-76,-60)],'#356a80','#3b6a78');
  polygon(c,[sc(a,-70,-3.5),sc(b,-70,-3.5),sc(b,134,-3.5),sc(a,134,-3.5)],'#76bac0');
  for(let j=0;j<18;j++){
   const u=((j*19+elapsed*2)%100)/100,m=a+u*(b-a-17)+4,z=-68+(j*47)%275;
   line(c,j%3===0?'#d8fbf2bb':'#b8e4de87',1.1,sc(m,z,-2.8),sc(m+5,z+2,-2.8),sc(m+13,z+2,-2.8));
  }
 }
 function raft(c,sc,x,z,w){
  blob(c,sc,x+4,z,-2,w*.56,21,.23,'24,66,74');
  box(c,sc,x-w/2,x+w/2,z-20,z+20,-5,1.5,['#785239','#9f6841','#e6b983','#77513a']);
  for(let i=1;i<5;i++){const a=x+w*(i/5-.5);line(c,'#95603a',1,sc(a,z-19,1.7),sc(a,z+19,1.7));}
  for(const d of [z-16,z+16])line(c,'#eed0a4',2.2,sc(x-w*.46,d,2),sc(x+w*.46,d,2));
 }
 function wheel(c,sc,x,z,spin,charge,active){
  const radius=46,cy=48,front=z-21,back=z+21;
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
 function hamster(c,cam,p,z,{reduced=false,crush=null,small=false}={}){
  const sc=cam.project,worldX=p.x,y=p.y,face=p.face<0?-1:1;
  const dist=cam.depth(worldX,z,y);
  const [cutX,cutY]=sc(worldX,z,y);
  if(cutX<-95||cutX>c.canvas.width+95||cutY<-120||cutY>c.canvas.height+120)return;
  const fur=palette[p.onlineLook]||palette[p.fur]||palette.Flocke;
  const size=(p.fur==='Ähre'?1.18:p.fur==='Kiesel'?1.09:1)*(small?.76:1);
  const moving=p.moving&&!reduced, t=(p.step||0)*.35, gait=moving?Math.sin(t):0;
  const lean=p.climb>=0?.57:p.drop>=0?-.22:moving?.045*gait:0;
  const rise=moving?1.8*Math.abs(gait):0, cos=Math.cos(lean),sin=Math.sin(lean);
  // Real volumes with independent animated paw positions and world-space lighting.
  const world=(a,d,h)=>[worldX+face*(a*cos-(h-15)*sin)*size,z+d*size,y+(15+a*sin+(h-15)*cos+rise)*size];
  const polys=[];
  function shape(a,d,h,rx,rz,ry,color,fine=false,marking=null){
   const {vertices,face}=unitMesh(fine?12:8,fine?8:6);
   const coords=vertices.map(([x,z,y])=>world(a+x*rx,d+z*rz,h+y*ry));
   const flat=coords.map(v=>sc(...v));
   const depths=coords.map(v=>cam.depth(...v));
   for(const fit of face){
    const pts=fit.map(i=>flat[i]);const [A,B,C]=pts;
    if((B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0])>=-.002)continue;
    let nx=0,nz=0,ny=0;
    for(const i of fit){nx+=vertices[i][0]/rx;nz+=vertices[i][1]/rz;ny+=vertices[i][2]/ry;}
    const len=Math.hypot(nx,nz,ny)||1,dx=(nx*cos-ny*sin)*(p.face<0?-1:1),dy=nx*sin+ny*cos;
    const light=.71+.36*Math.max(0,(-.30*dx-.40*nz+.86*dy)/len)+.07*Math.max(0,-nz/len);
    const surface=marking?marking(nx*rx/fit.length,nz*rz/fit.length,ny*ry/fit.length):color;
    polys.push({pts,col:lit(surface,light),depth:fit.reduce((sum,i)=>sum+depths[i],0)/fit.length});
   }
  }
  const [base,cream,feet,ear]=fur, dark=[45,33,33], white=[255,251,235];
  for(const side of [-1,1]){
   const index=side===1?1:-1;
   shape(-16+gait*7*index,side*12,6+Math.max(0,gait*5*index),10,6,5,feet);
   shape(14-gait*9*index,side*12,6+Math.max(0,-gait*6*index),8,5.5,4.7,feet);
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
  polys.sort((a,b)=>b.depth-a.depth);
  for(const q of polys)polygon(c,q.pts,q.col,q.col,.65);
  if(!p.effect&&dist>0){
   const whisker=face>=1?'#655046a0':'#6d5648a0';
   for(const j of [0,1])line(c,whisker,.75,sc(...world(32,-6,25-j*2.5)),sc(...world(39,-13-j*2,27-j*4)));
  }
  if(crush!==null){const pt=sc(...world(21,-18.5,30.4));c.font='bold '+Math.max(9,12*cam.scaleAt(worldX,z,y))+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#e96187';c.fillText('♥',...pt);c.textAlign='left';c.textBaseline='alphabetic';}
 }
 return {camera,terrain,crate,water,raft,box,wheel,blob,hamster};
})();
if(typeof module!=='undefined')module.exports=RaceDepth;
