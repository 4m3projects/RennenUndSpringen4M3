/* Perspective, meshes and lighting for the 3D view only. Coordinates come from the race; nothing here changes a move. */
const RaceDepth=(()=>{
 const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
 const PI=Math.PI, turn=PI*2;
 // Straight-on across the course, with a fixed, slightly elevated pitch.
 // Keep both ends oblique so the track direction never reverses or disappears.
 const yawLimit=.72;
 const cameraYaw=value=>Number.isFinite(value)?clamp(value,-yawLimit,yawLimit):0;
 function camera(w,h,anchor,z,orbit=null){
  const focal=Math.min(w*1.35,h*1.20), scale=clamp(Math.min(w/525,h/196),.42,1.28),distance=focal/scale;
  const yaw=cameraYaw(orbit?.yaw),pitch=h>w*.92?.49:.47;
  const cx=Math.cos(yaw),sx=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const x0=w*(.40+.035*yaw/yawLimit),y0=h*(h>w*.92?.685:.71),near=distance*.16;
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
  Object.assign(project,{clip,eye,depth,near,width:w,height:h});
  const extent=w/scale*2.35+200;
  return {project,depth,near,scale,width:w,height:h,scaleAt:(x,d,y=0)=>focal/Math.max(near,depth(x,d,y)),eye,
   left:anchor-extent,right:anchor+extent,horizon:y0-focal*Math.tan(pitch)};
 }
 const projected=(sc,p)=>sc.clip?sc.clip(p):p.map(v=>sc(...v));
 // A box that projects entirely outside the canvas cannot leave a pixel.
 // Corners behind the eye keep the object, so near-plane clipping is unchanged.
 function offscreen(sc,x0,x1,z0,z1,y0,y1,margin=6){
  if(!sc.width||!sc.depth)return false;
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
  for(const x of [x0,x1])for(const z of [z0,z1])for(const y of [y0,y1]){
   if(sc.depth(x,z,y)<sc.near)return false;
   const [px,py]=sc(x,z,y);
   if(px<l)l=px;if(px>r)r=px;if(py<t)t=py;if(py>b)b=py;
  }
  return r<-margin||l>sc.width+margin||b<-margin||t>sc.height+margin;
 }
 const winding=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=(p[j][0]-p[i][0])*(p[j][1]+p[i][1]);return a<0?-1:1;};
 // Neighbouring faces in paint order that share a colour and turn the same
 // way become one path: identical result, far fewer fill and stroke calls.
 function paintFaces(c,faces,width){
  for(let i=0;i<faces.length;){
   const col=faces[i].col,turn=faces[i].turn;
   c.beginPath();
   for(;i<faces.length&&faces[i].col===col&&faces[i].turn===turn;i++){
    const pts=width?grow(faces[i].points,width/2):faces[i].points;
    c.moveTo(pts[0][0],pts[0][1]);
    for(let k=1;k<pts.length;k++)c.lineTo(pts[k][0],pts[k][1]);
    c.closePath();
   }
   c.fillStyle=col;c.fill();
  }
 }
 // A same-coloured outline only closes the hairline seams between facets.
 // Filling the facet pushed out by half that line width covers the same
 // pixels with one fill instead of a fill and a much costlier stroke.
 function grow(points,d){
  const p=points.filter((q,i)=>{const r=points[(i+points.length-1)%points.length];return Math.abs(q[0]-r[0])+Math.abs(q[1]-r[1])>1e-6;});
  const n=p.length;if(n<3)return points;
  let cx=0,cy=0;for(const [x,y] of p){cx+=x;cy+=y;}cx/=n;cy/=n;
  const normals=p.map((q,i)=>{
   const r=p[(i+1)%n],ex=r[0]-q[0],ey=r[1]-q[1],len=Math.hypot(ex,ey);
   let nx=ey/len,ny=-ex/len;
   if(nx*((q[0]+r[0])*.5-cx)+ny*((q[1]+r[1])*.5-cy)<0){nx=-nx;ny=-ny;}
   return [nx,ny];
  });
  return p.map((q,i)=>{
   const [ax,ay]=normals[(i+n-1)%n],[bx,by]=normals[i],k=d/Math.max(.25,1+ax*bx+ay*by);
   return [q[0]+(ax+bx)*k,q[1]+(ay+by)*k];
  });
 }
 function worldPoly(c,sc,p,col,stroke,width=1){
  const points=projected(sc,p);
  if(stroke&&stroke===col&&points.length>2)polygon(c,grow(points,width/2),col);
  else polygon(c,points,col,stroke,width);
 }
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
  const extent=d-a,eyeSide=cam.eye[1]<front?front:cam.eye[1]>back?back:null;
  // Seen from the front, the bank wall, the track and the raised field hide
  // every part of the low floor behind the front edge: skip that fill area.
  quad(a,d,-Math.max(2200,extent),eyeSide===front?front:Math.max(2200,extent),-60,floor);
  const field=c.createLinearGradient(0,Math.max(0,cam.horizon-18),0,h*.88);
  field.addColorStop(0,night?'#526976':'#b0c7a2');
  field.addColorStop(.64,night?'#49645d':'#94ad70');
  field.addColorStop(1,night?'#37564f':b.grass);
  quad(a,d,back,Math.max(2200,extent),-5,field);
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
  // Pebbles share one path and grass blades one path per colour and width
  // step: the same marks with a few draw calls instead of hundreds.
  const blades=new Map;
  c.beginPath();
  for(let i=Math.floor(a/37);i<=d/37;i++){
   const x=i*37+Math.abs(i*19%14),width=Math.round(Math.max(.7,cam.scaleAt(x,10)*1.1)*20)/20;
   for(const z of [-55,-22,35,81]){
    const [px,py]=sc(x+((i*i+17)%19),z,.5);
    if(cam.depth(x,z,.5)<cam.near||px<-10||px>w+10||py>h+8)continue;
    [[x,z],[x+6,z+3],[x+10,z+1],[x+6,z-2]].forEach(([u,v],k)=>{const [sx,sy]=sc(u,v,.5);k?c.lineTo(sx,sy):c.moveTo(sx,sy);});
    c.closePath();
    if(z===-55||z===81)for(let k=0;k<3;k++){
     const key=(k===1?b.bright:b.dark)+' '+width;
     if(!blades.has(key))blades.set(key,[]);
     blades.get(key).push(sc(x+k*3,z+2,.5),sc(x+2+k*5,z+4,8+(i*i+k)%11));
    }
   }
  }
  c.fillStyle=night?'#bac0a45c':'#f8e6ab9a';c.fill();
  for(const [key,ends] of blades){
   const [col,width]=key.split(' ');
   c.beginPath();
   for(let j=0;j<ends.length;j+=2){c.moveTo(...ends[j]);c.lineTo(...ends[j+1]);}
   c.strokeStyle=col;c.lineWidth=+width;c.stroke();
  }
 }
 const treeBands=[[175,163],[281,188],[463,198],[733,219],[1040,246]];
 // Cache world-space geometry; the camera still projects every visible tree
 // from its real position. A bounded cache also handles long courses.
 const forestCache=new Map;
 function forestTree(row,i,night){
  const key=(night?'n':'d')+row+':'+i;
  if(forestCache.has(key))return forestCache.get(key);
  const [depth,step]=treeBands[row],seed=Math.abs(i*47+row*131),z=depth+(seed*13%76)-35;
  const x=i*step+seed*17%111+row*83,r=24+seed*23%25,height=r*(2.3+seed%9*.12);
  const pines=seed%5<3,fog=row*.165,layers=[];
  const haze=night?[84,104,111]:[165,185,158];
  const mix=a=>a.map((v,k)=>Math.round(v+(haze[k]-v)*fog));
  const green=mix(night?[53,86,75]:pines?[91,128,65]:[112,147,65]);
  const bark=mix(night?[81,75,68]:[123,91,62]),trunk=lit(bark,1);
  function cone(cx,cz,cy,rx,rz,rise,fall,color,rough,k,verts){
   const points=Array.from({length:verts},(_,j)=>{
    const a=turn*j/verts,k=rough?1+.13*Math.cos(seed+j*5):1;
    return [cx+Math.cos(a)*rx*k,cz+Math.sin(a)*rz*k,cy+(rough?Math.sin(j*4+seed)*rise*.14:j%2?3:-2)];
   });
   points.push([cx+(rough?rx*.16:seed%5-2),cz+rz*.11,cy+rise]);
   if(fall)points.push([cx-rx*.2,cz,cy-fall]);
   const faces=[];
   for(let j=0;j<verts;j++){
    const u=j,v=(j+1)%verts,light=.72+.31*Math.max(0,Math.cos((j+.5)*turn/verts+.8))+.09*k;
    faces.push({idx:[u,v,verts],color:lit(color,light*(rough?1.13:1))});
    if(fall)faces.push({idx:[v,u,verts+1],color:lit(color,light*.87)});
   }
   layers.push({points,faces});
  }
  if(pines){
   for(let k=0;k<(row<3?3:2);k++){
    const radius=r*(1-k*.22);
    cone(x,z,height*(.26+k*.19),radius,radius*.84,height*(.51-k*.047),0,green,false,k,row<2?8:5);
   }
  }else{
   const light=mix(night?[60,99,87]:[129,162,69]);
   cone(x+r*.16,z+r*.35,height*.74,r*.62,r*.51,height*.24,height*.16,light,true,0,row<2?7:5);
   if(row<2)cone(x+r*.43,z+r*.13,height*.55,r*.54,r*.52,height*.20,height*.13,light,true,0,6);
   cone(x-r*.22,z-r*.13,height*.62,r*.76,r*.65,height*.24,height*.16,green,true,0,row<2?7:5);
  }
  if(row===0&&seed%3===0)cone(x+r*.95,z-24,6,r*.36,9,10,7,green,true,0,5);
  const tree={x,z,r,height,trunk,row,layers};
  if(forestCache.size>=320)forestCache.delete(forestCache.keys().next().value);
  forestCache.set(key,tree);
  return tree;
 }
 function forest(c,cam,w,b,night){
  const sc=cam.project,a=cam.left,d=cam.right,visible=[];
  for(const [row,[depth,step]] of treeBands.entries()){
   for(let i=Math.floor(a/step)-1;i<=d/step;i++){
    const seed=Math.abs(i*47+row*131),z=depth+(seed*13%76)-35,x=i*step+seed*17%111+row*83;
    const dist=cam.depth(x,z,0);
    if(dist<cam.near)continue;
    const [px]=sc(x,z,0);
    if(px>=-77&&px<=w+77)visible.push({tree:forestTree(row,i,night),dist});
   }
  }
  visible.sort((a,b)=>b.dist-a.dist);
  for(const {tree,dist} of visible){
   const {x,z,r,height,trunk,row,layers}=tree;
   if(row<3){
    const points=Array.from({length:10},(_,i)=>[x+12+Math.cos(i*turn/10)*r*1.35,z+3+Math.sin(i*turn/10)*r*.69,-3.3]);
    worldPoly(c,sc,points,'#28352538');
   }
   worldPoly(c,sc,[[x-4,z,-4],[x+4,z,-4],[x+3,z,height*.66],[x-3,z,height*.66]],trunk);
   for(const {points,faces} of layers){
    const ds=points.map(p=>cam.depth(...p)),allFront=ds.every(d=>d>=cam.near);
    const xy=allFront?points.map(p=>sc(...p)):null;
    const sorted=faces.map(({idx,color})=>({idx,color,depth:(ds[idx[0]]+ds[idx[1]]+ds[idx[2]])/3})).sort((a,b)=>b.depth-a.depth);
    const visible=[];
    for(const {idx,color} of sorted){
     if(!xy){const part=projected(sc,idx.map(i=>points[i]));if(part.length>2)visible.push({points:part,col:color,turn:winding(part)});continue;}
     const [a,b,d]=idx.map(i=>xy[i]);
     // Back faces overlap the same crown. A short same-colour fill, with
     // projected vertices reused, avoids redrawing hidden surface detail.
     if((b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])>.05)continue;
     visible.push({points:[a,b,d],col:color,turn:-1});
    }
    paintFaces(c,visible,0);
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
 function marker(c,cam,x,z){
  const sc=cam.project,front=z-3.1;
  box(c,sc,x-2.7,x+2.7,z-2.9,z+2.9,0,49,['#533f32','#77573b','#aa8558']);
  box(c,sc,x-24,x+24,z-3,z+3,34,54,['#1d4138','#38715b','#6c9c77','#2d5347']);
  // Fit the painted lettering to the projected face rather than floating it.
  const [a,b,d]=[sc(x-24,front,54),sc(x+24,front,54),sc(x-24,front,34)];
  c.save();
  c.transform((b[0]-a[0])/48,(b[1]-a[1])/48,(d[0]-a[0])/20,(d[1]-a[1])/20,a[0],a[1]);
  c.fillStyle='#fffae5';c.font='800 11px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText('START',24,10.5);
  c.restore();
 }
 function crate(c,sc,a,b,h){
  const mid=(a+b)*.5+14,spread=(b-a)*.64;
  if(offscreen(sc,Math.min(a-2,mid-spread),Math.max(b+2,mid+spread),-34,77,0,h+3))return;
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
 // The back bank stops before the first trees; no water rectangle extends
 // across the forest floor. Taper only outside the playable lanes.
 function streamOutline(a,b){
  const w=b-a;
  return [[a,-76],[b,-76],[b,93],[b-w*.14,112],[b-w*.38,124],[a+w*.29,122],[a+w*.10,109],[a,93]];
 }
 function water(c,sc,a,b,elapsed){
  if(offscreen(sc,a,b,-76,125,-60,17))return;
  const bank=streamOutline(a,b),w=b-a;
  const raised=bank.map(([x,z])=>[x,z,-3.1]);
  worldPoly(c,sc,raised,'#68aeb3','#527f6a',1);
  if((sc.eye?.[1]??0)<-76)
   worldPoly(c,sc,[[a,-76,-3.1],[b,-76,-3.1],[b,-76,-60],[a,-76,-60]],'#356a80','#3b6a78');
  // Damp stones and grasses at the shallow head of the brook.
  for(let i=0;i<6;i++){
   const j=i/5,px=a+w*(.11+.77*j),pz=109+Math.sin(j*PI)*17;
   blob(c,sc,px,pz,-2.8,6+i%3*2,4.7,.45,'64,82,60');
   worldPoly(c,sc,[[px-6,pz,-3],[px-3,pz+2,2+i%2*4],[px+4,pz+3,1],[px+6,pz-1,-3]],i%2?'#7a8d75':'#89997a','#657e67',.7);
   for(let k=0;k<3;k++)worldLine(c,sc,k===1?'#8f9b52':'#536b38',1.25,[px+3,pz+3,-2],[px-2+k*4,pz+7,7+k*4]);
  }
  for(let j=0;j<20;j++){
   const u=((j*19+elapsed*2.7)%100)/100,m=a+u*(b-a-20)+4,z=-68+(j*47)%160;
   worldLine(c,sc,j%3===0?'#d8fbf2bb':'#b8e4de87',1.1,[m,z,-2.6],[m+5,z+2,-2.6],[m+13,z+2,-2.6]);
  }
 }
 function raft(c,sc,x,z,w){
  if(offscreen(sc,x-w*.6,x+w*.6+4,z-22,z+22,-6,3))return;
  blob(c,sc,x+4,z,-2,w*.56,21,.23,'24,66,74');
  box(c,sc,x-w/2,x+w/2,z-20,z+20,-5,1.5,['#785239','#9f6841','#e6b983','#77513a']);
  for(let i=1;i<5;i++){const a=x+w*(i/5-.5);line(c,'#95603a',1,sc(a,z-19,1.7),sc(a,z+19,1.7));}
  for(const d of [z-16,z+16])line(c,'#eed0a4',2.2,sc(x-w*.46,d,2),sc(x+w*.46,d,2));
 }
 // The texture belongs to the rotating cylinder, not to the fixed stand.
 // The back is solid and the open side has a continuous, grippy cork lining.
 function wheel(c,sc,x,z,spin,charge,active){
  const radius=46,inside=radius-3.5,cy=48,front=z+(sc.eye?.[1]>z?21:-21),back=2*z-front;
  const pos=(n,d,r=radius)=>[x+Math.cos(n)*r,d,cy+Math.sin(n)*r];
  const ring=(d,r)=>Array.from({length:42},(_,j)=>pos(j*turn/42,d,r));
  if(sc.depth&&sc.depth(x,z,cy)<sc.near+54||offscreen(sc,x-56,x+68,z-35,z+35,-1,104))return;
  blob(c,sc,x+12,z,.2,55,33,.29);
  for(const a of [-28,21])box(c,sc,x+a,x+a+7,z-34,z+29,0,9,['#765840','#987651','#ba996e','#735a43']);
  box(c,sc,x-5,x+5,back-6,back+6,3,54,['#6d533e','#8e6e4e','#b28c64','#6b523d']);
  worldPoly(c,sc,ring(back,radius+2),'#805938','#65472e',1);
  worldPoly(c,sc,ring(back,inside),'#b88c57','#7c573c',1);
  // Shallow wood grain on the solid backing; no spokes or slats.
  for(let k=0;k<8;k++){
   const a=k*2.39996+spin;
   const pts=Array.from({length:7},(_,i)=>pos(a+(i-3)*.10,back-.08*Math.sign(back-z),12+(k*17)%25+Math.sin(i*.7)*1.1));
   worldLine(c,sc,k%2?'#845a374f':'#e7bc7872',1,...pts);
  }
  const slices=42,panels=[];
  const grain=Array.from({length:slices},()=>[]);
  for(let j=0;j<126;j++){
   const u=((j*2.399963+spin)%turn+turn)%turn;
   grain[Math.min(slices-1,Math.floor(u*slices/turn))].push([u,j]);
  }
  for(let j=0;j<slices;j++){
   const a=j*turn/42,b=(j+1)*turn/42,m=(a+b)*.5;
   const normalX=Math.cos(m),normalY=Math.sin(m);
   const v=(sc.eye?.[0]-x)*normalX+(sc.eye?.[2]-cy)*normalY;
   const outer=v>radius;
   const r=outer?radius:inside;
   const points=[pos(a,front,r),pos(b,front,r),pos(b,back,r),pos(a,back,r)];
   const light=.90+.11*Math.cos(m-1.10)+(outer?-.06:0);
   panels.push({points,col:lit(outer?[181,126,69]:[211,172,111],light),grain:grain[j],r,outer,depth:sc.depth?.(...pos(m,z,r))??0});
  }
  panels.sort((a,b)=>b.depth-a.depth);
  for(const {points,col,grain,r,outer} of panels){
   worldPoly(c,sc,points,col,col,.7);
   // Stable speckles, tied to the turning material. No seams between faces.
   for(const [u,j] of grain){
    const d=z+Math.sin(j*12.9898)*17.5,v=.013+j%3*.009;
    const rr=r+(outer?.18:-.25);
    worldPoly(c,sc,[pos(u-v,d-1.2,rr),pos(u,d-1.55,rr),pos(u+v,d+.4,rr),pos(u,d+1.6,rr)],j%4===0?'#f4d396af':j%3===0?'#80512f90':'#a7734594');
   }
  }
  const frontRim=ring(front,radius+.6);frontRim.push(frontRim[0]);
  worldLine(c,sc,'#79543a',4,...frontRim);
  worldLine(c,sc,'#f1cb8b',1.8,...frontRim);
  // The asymmetric dark inlays make direction and speed immediately visible.
  for(const [a,span] of [[-.5,.56],[1.44,.27],[2.55,.14]]){
   const pts=Array.from({length:9},(_,j)=>pos(a+span*j/8+spin,front-Math.sign(back-front)*.6,radius+.6));
   worldLine(c,sc,'#845033',3.3,...pts);
   worldLine(c,sc,'#bd794f',1,...pts);
  }
  if(active&&charge>0){
   const n=Math.max(2,Math.ceil(charge*34));
   worldLine(c,sc,'#fce5a4',2.4,...Array.from({length:n+1},(_,j)=>pos(-PI/2+charge*turn*j/n,front,radius+8)));
  }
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
  const place=(a,d,h,deform)=>(x,z,y)=>transform(...(deform?deform(x,z,y):[a+x,d+z,h+y]));
  function shape(a,d,h,rx,rz,ry,color,fine=false,marking=null,deform=null,mirror=1){
   // Fewer facets only where a part is a few pixels across on screen:
   // toes, eye highlights and distant echoes look the same, but cost less.
   const at=place(a,d,h,deform),mid=at(0,0,0);
   const span=Math.max(...[[rx,0,0],[0,rz,0],[0,0,ry]].map(v=>{const p=at(...v);return Math.hypot(p[0]-mid[0],p[1]-mid[1],p[2]-mid[2]);}));
   const pixels=span*cam.scaleAt(...mid);
   const {vertices,face}=pixels<2.6?unitMesh(6,4):fine&&pixels>=7?unitMesh(12,8):unitMesh(8,6);
   const coords=vertices.map(([x,z,y])=>at(x*rx,z*rz,y*ry));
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
    polys.push({points,col:lit(surface,light),turn:winding(points),depth:fit.reduce((sum,i)=>sum+depths[i],0)/fit.length});
   }
  }
  return {shape,paint(){
   polys.sort((a,b)=>b.depth-a.depth);
   paintFaces(c,polys,.65);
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
 // The hollow opens towards the visible bank; the near rim has an actual
 // opening rather than a dark painted patch on a solid background.
 function shelter(c,cam,x,z,coco,peek=null){
  const sc=cam.project,front=z-17,back=z+22,radius=coco?28:27,height=coco?32:38;
  if(offscreen(sc,x-31,x+33,front-4,back,0,height))return;
  blob(c,sc,x,z,.4,32,25,.45);
  const outside=(j,depth)=>[x+radius*Math.cos(j*PI/12),depth,2+height*Math.sin(j*PI/12)];
  const inside=(j,depth)=>[x+5+16*Math.cos(j*PI/12),depth,2+25*Math.sin(j*PI/12)];
  const arc=(f,depth)=>Array.from({length:13},(_,j)=>f(j,depth));
  const shell=coco?['#875038','#9e6544','#b98455','#c18b5d','#b37951','#946042']:['#235777','#327c9b','#50a9bd','#79cbcf','#5caeb9','#32768c'];
  worldPoly(c,sc,arc(outside,back),shell[0]);
  for(let n=0;n<12;n++){
   const j=cam.eye[0]<x?11-n:n,k=j+1,paint=shell[Math.min(5,Math.floor(j/2))];
   worldPoly(c,sc,[outside(j,front),outside(k,front),outside(k,back),outside(j,back)],paint,paint,.7);
  }
  worldPoly(c,sc,arc(inside,front-.3),'#2b2428');
  if(peek){
   const opening=projected(sc,arc(inside,front-.55));
   if(opening.length>=3){
    c.save();c.beginPath();opening.forEach(([a,b],j)=>j?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.clip();
    hamster(c,cam,{...peek,x:x-5,y:-1,face:1,moving:false},front+1,{small:true,phase:'peek'});
    c.restore();
   }
  }
  const rim=coco?'#efc189':'#afe7de';
  for(let j=0;j<12;j++)worldPoly(c,sc,[outside(j,front-.7),outside(j+1,front-.7),inside(j+1,front-.7),inside(j,front-.7)],j%3===0?rim:shell[1]);
  // Thin coconut fibres or painted dots distinguish the two shelters.
  for(let j=2;j<=10;j+=2){
   const [wx,,wy]=outside(j,front);
   worldLine(c,sc,coco?'#69412a':'#d6f1d8',coco?1:.85,[wx,front+4,wy+.6],[wx,front+(coco?15:7),wy+.6]);
  }
 }
 function tunnel(c,cam,a,b,z,hide=false){
  const sc=cam.project,depth=cam.depth;
  if(offscreen(sc,a-21,b+21,z-19,z+19,hide?0:-64,18))return;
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
 // The two rolls have a short crouch and push, an arcing tumble with
 // changing contact, and a visible landing. Reduced motion keeps a static pose.
 function sandPose(progress,rolls=2,reduced=false){
  if(reduced)return {roll:0,dx:0,dz:0,rise:3,kick:0};
  const u=clamp(progress,0,1)*rolls,lap=Math.min(rolls-1,Math.floor(u)),q=u-lap,dir=lap%2?-1:1;
  const smooth=x=>{const t=clamp(x,0,1);return t*t*(3-2*t);};
  const turnAt=smooth((q-.11)/.66),wave=Math.sin(PI*turnAt);
  const crouch=Math.sin(PI*clamp(q/.19,0,1))*(1-smooth(q/.19));
  const settle=Math.sin(PI*clamp((q-.77)/.23,0,1));
  return {roll:dir*turnAt*turn,dx:dir*9*wave,dz:dir*13*wave,rise:5+12*wave-5*crouch-2*settle,
   kick:wave*Math.sin(q*turn*1.65)};
 }
 function sandSpray(c,cam,x,z,y,p,rolls,reduced){
  const pos=sandPose(p,rolls,reduced),sc=cam.project;
  const t=clamp(p,0,1)*rolls,lap=Math.floor(t),q=t-lap;
  const color=['#a36937','#d29a49','#bc8036','#f2ca78'];
  const emit=(u,branch)=>{
   if(u<=0||u>=1)return;
   const alpha=(1-u)*Math.min(u*8,1);
   c.save();c.globalAlpha*=alpha;
   for(let j=0;j<(reduced?6:15);j++){
    const a=2.399963*j+(lap%2?PI:0)+branch,push=19+(j*13%35);
    const px=x+pos.dx*.42+Math.cos(a)*(9+u*push),pz=z+pos.dz*.35+Math.sin(a)*(9+u*push*.72);
    const h=y+4+(12+j*19%26)*4*u*(1-u),[sx,sy]=sc(px,pz,h),s=cam.scaleAt(px,pz,h);
    const r=Math.max(.85,s*(1.9+j%4*.54)*(1-.24*u));
    polygon(c,[[sx-1.2*r,sy],[sx-.4*r,sy-r],[sx+r,sy-.5*r],[sx+r*.8,sy+r*.56],[sx-.2*r,sy+r]],color[j%4],'#684321',Math.max(.7,s*.77));
   }
   c.restore();
  };
  if(reduced){emit(.50,-2);return;}
  emit((q-.15)/.55,-.7);
  emit((q-.61)/.39,1.4);
 }
 function sand(c,cam,x,z){
  const sc=cam.project;
  if(offscreen(sc,x-54,x+58,z-31,z+31,0,9))return;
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
 function flaxRig(q,reduced){
  const smooth=x=>{const t=clamp(x,0,1);return t*t*(3-2*t);};
  const reach=smooth(q/.22)*(1-smooth((q-.88)/.12));
  const grip=smooth((q-.21)/.15)*(1-smooth((q-.88)/.12));
  const chew=reduced?0:Math.sin(q*112)*smooth((q-.35)/.035)*(1-smooth((q-.86)/.045));
  return {reach,grip,chew};
 }
 function flax(c,cam,x,z,phase,eaten,reduced){
  const sc=cam.project,q=phase??0,{grip,chew}=flaxRig(q,reduced);
  if(offscreen(sc,x-52,x+36,z-15,z+15,-2,100))return;
  const parts=[];
  for(let i=-1;i<=1;i++){
   const top=67+(i===0?13:0)+i*4;
   const path=Array.from({length:8},(_,j)=>{
    const u=j/7;return [x+i*(6+9*u)-(grip*(15+i*3)+chew*.7)*u*u,z+i*6,top*u-(grip*(i===0?25:19)+chew*.9)*u*u];
   });
   worldLine(c,sc,'#70803b',2.2,...path);
   for(let j=2;j<6;j+=2){
    const [px,pz,py]=path[j];
    worldPoly(c,sc,[[px,pz,py],[px+7,pz-5,py+5],[px+11,pz-3,py+11],[px+6,pz,py+9]],'#8da354','#6c823a',.6);
   }
   const [px,pz,py]=path.at(-1),m=model(c,cam,(a,d,h)=>[px+a,pz+d,py+h]);
   const empty=eaten||(i===0&&q>.76);
   m.shape(0,0,0,empty?3.3:5.7,3.8,empty?3.4:5.9,empty?[134,106,65]:[185,139,71]);
   if(!empty)m.shape(-.5,0,3.7,2.1,2.5,3.2,[143,103,54]);
   parts.push({m,d:cam.depth(px,pz,py)});
   if(i===0&&!reduced&&q>.37&&q<.88){
    for(let j=0;j<4;j++){
     const f=((q-.37)*10+j*.24)%1,ax=px-3-f*(9+j*2),az=pz-5-f*6,ay=py-f*f*19;
     const [sx,sy]=sc(ax,az,ay),r=Math.max(.65,cam.scaleAt(ax,az,ay)*1.6);
     c.beginPath();c.arc(sx,sy,r,0,turn);c.fillStyle=j%2?'#e4b574':'#9a6541';c.fill();
    }
   }
  }
  parts.sort((u,v)=>v.d-u.d);for(const {m} of parts)m.paint();
 }
 // A diagonal pair carries the weight while the other pair lifts and swings
 // forwards. Offset the hind pair slightly so the feet don't overlap in profile.
 function hamsterStride(step,front,side){
  const cycle=((step*.183+(side>0?.5:0)+(front?0:.43))%1+1)%1;
  const stance=cycle<.59, u=stance?cycle/.59:(cycle-.59)/.41;
  const reach=stance?1-2*u:-Math.cos(u*PI);
  const lift=stance?0:Math.pow(Math.sin(u*PI),1.25)*(front?9:7);
  return {x:(front?15:-18)+reach*(front?11:12),lift,reach};
 }
 // A climb is a pose over the existing physics curve. Forepaws first reach
 // for the edge and hold it while the hind legs push against the wall.
 function hamsterClimbPose(p,ledge,size,reduced){
  const [edge,,top]=ledge,t=clamp(p.motion||0,0,1);
  const ramp=(a,b)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u);};
  const stand=ramp(0,.27)*(1-ramp(.64,1));
  const lean=1.02*stand,back=7.6*stand*size;
  const paws=[];
  for(const side of [-1,1])for(const front of [false,true]){
   const out=ramp(front?.025:0,front?.26:.35)*(1-ramp(front?.80:.70,1));
   const stroke=reduced?0:Math.sin(t*turn*1.68+(side===1?PI:0));
   const baseX=p.x+(front?16:-19)*size,baseY=p.y+3.65*size;
   const gripX=front?edge+(p.y+32*size>=top?3.5:-2):Math.min(edge-4,p.x+size*(3+stroke*3));
   const gripY=front?Math.min(top+3.5*size,p.y+(37+stroke*2.7)*size):Math.min(top+3*size,Math.max(3*size,p.y+size*(3+Math.max(0,stroke)*10)));
   paws.push({front,side,x:baseX+(gripX-baseX)*out,y:baseY+(gripY-baseY)*out,fold:front?-.26:stroke*.9});
  }
  return {lean,back,paws};
 }
 function hamster(c,cam,p,z,{reduced=false,crush=null,small=false,phase=null,amount=0,rolls=2,ledge=null}={}){
  const sc=cam.project,worldX=p.x,y=p.y,face=p.face<0?-1:1;
  const dist=cam.depth(worldX,z,y);
  const [cutX,cutY]=sc(worldX,z,y);
  if(dist<cam.near||cutX<-125||cutX>cam.width+125||cutY<-145||cutY>cam.height+145)return;
  const fur=palette[p.onlineLook]||palette[p.fur]||palette.Flocke;
  const sand=phase==='sand',hungry=phase==='flax',paddle=phase==='paddle',dry=phase==='dry',carry=phase==='carry',out=phase==='climbOut',tunnel=phase==='tunnel';
  const size=(p.fur==='Ähre'?1.18:p.fur==='Kiesel'?1.09:1)*(small?.76:1)*(tunnel?.69:1)*(carry?.84:1)*(phase==='peek'?.65:1);
  const climbing=!!ledge&&phase==='climb',pose=climbing?hamsterClimbPose(p,ledge,size,reduced):null;
  const moving=!climbing&&(p.moving||tunnel)&&!reduced,t=(p.step||0)*.183*turn,gait=moving?Math.sin(t):0;
  const hold=reduced?0:Math.sin(amount*(dry?35:carry?25:22));
  const snack=hungry?flaxRig(amount,reduced):null,bath=sand?sandPose(amount,rolls,reduced):null,reach=snack?.reach??0;
  const lean=hungry?(.94-.19*snack.grip)*reach:out?.82:paddle?.095*hold:carry?-.29:climbing?pose.lean:p.drop>=0?-.22:moving?.045*gait:0;
  const rise=moving?1.4*(.5-.5*Math.cos(t*2)):paddle?1.9*hold:bath?.rise??0;
  const roll=bath?bath.roll:dry?.29*hold:carry?.15*hold:paddle?.09*hold:0;
  const cos=Math.cos(lean),sin=Math.sin(lean),cr=Math.cos(roll),sr=Math.sin(roll);
  // All poses, including the wet and carried ones, move solid world-space
  // volumes. The shadow, particles and UI never substitute a side sprite.
  const world=(a,d,h)=>{
   const dh=(h-17)*cr+d*sr, dz=d*cr-(h-17)*sr;
   return [worldX+face*((a*cos-dh*sin+reach*5)*size-(pose?.back??0))+(bath?.dx??0),z+(dz+(dry?4*hold:0))*size+(bath?.dz??0),y+(17+a*sin+dh*cos+rise+reach*6)*size];
  };
  const hamsterModel=model(c,cam,world,face,paddle||out?.83:dry?.89:tunnel?.92:1,paddle||out?-3.2:-Infinity);
  const shape=hamsterModel.shape;
  const [base,cream,feet,ear]=fur, dark=[45,33,33], white=[255,251,235];
  const tint=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
  const limb=(ax,az,ay,bx,bz,by,width,color)=>{
   const run=bx-ax,rise=by-ay,angle=Math.atan2(rise,run),ca=Math.cos(angle),sa=Math.sin(angle);
   const cx=(ax+bx)/2,cz=(az+bz)/2,cy=(ay+by)/2;
   shape(cx,cz,cy,Math.hypot(run,rise)*.5+width*.50,width,width,color,false,null,
    (x,z,y)=>[cx+x*ca-y*sa,cz+z,cy+x*sa+y*ca]);
  };
  if(phase==='peek'){/* Rim clips the neck; no legs belong in the opening. */}
  else if(pose)for(const paw of pose.paws){
   const {side,front}=paw,hipX=front?15:-18,hipY=front?18:16;
   const hx=(paw.x-worldX+pose.back)/size,hy=(paw.y-y)/size-17;
   let px=hx*cos+hy*sin,py=17-hx*sin+hy*cos;
   const dx=px-hipX,dy=py-hipY,len=Math.max(1,Math.hypot(dx,dy)),reachLimit=front?30:28;
   if(len>reachLimit){px=hipX+dx*reachLimit/len;py=hipY+dy*reachLimit/len;}
   const depth=side*(front?14:13.6),bend=front?-3.8:-4.7;
   const mx=(hipX+px)*.5+bend,my=(hipY+py)*.5+paw.fold*4;
   limb(hipX,side*10.8,hipY,mx,depth,my,front?3.9:4.7,tint(base,cream,.30));
   limb(mx,depth,my,px,depth,py,front?3.1:3.8,tint(base,cream,.57));
   shape(px,depth,py,front?5.3:6.5,4.0,3.8,feet);
   for(const toe of [-1,1])shape(px+3.1,depth+toe*1.6,py+.15,2.4,1.3,1.5,tint(feet,cream,.42));
  }
  else for(const side of [-1,1])for(const front of [false,true]){
   const swim=paddle||out||carry?Math.sin(amount*(carry?25:18)+side*1.9+(front?1.5:0))*(reduced?0:1):0;
   const stride=moving?hamsterStride(p.step||0,front,side):{x:front?15:-18,lift:0,reach:0};
   const x=stride.x+swim*(front?9:-7)+(front?reach*11:0)+(bath?.kick??0)*side*(front?7:-6);
   const d=side*(13+(paddle?4:0)+stride.lift*.15);
   const footHeight=3.6+stride.lift-(moving?rise:0)+Math.max(0,swim*6)+(front?reach*9+(out?9:carry?-4:0):carry?-6:0)+Math.abs(bath?.kick??0)*5;
   const hipX=front?13:-20,hipY=front?15:16;
   limb(hipX,side*10.8,hipY,x+(front?-2:1),d,footHeight+1.6,front?3.5:4.7,tint(base,cream,.46));
   shape(x,d,footHeight,front?5.8:7.7,4.35,3.55,feet);
   if(!small&&!tunnel)for(const toe of [-1,1])
    shape(x+(front?4.7:5.6),d+toe*1.65,footHeight-.3,2.4,1.35,1.6,tint(feet,cream,.32));
  }
  const belly=(x,z,y)=>tint(base,cream,clamp((-.20-y)*2.1,0,1));
  const rumpMark=(x,z,y)=>p.fur==='Pünktchen'?tint(belly(x,z,y),[92,76,101],clamp((y-.57)*3,0,.62)):belly(x,z,y);
  const stretch=moving?.65*gait:0;
  if(phase!=='peek'){
   shape(-33,0,13,5.2,4.1,4.0,tint(base,cream,.3));
   shape(-12,0,21,24.5+stretch,17.8,20.0,base,true,rumpMark);
  }
  shape(12,0,26,20,16.9,18.3,base,true,belly);
  const earLift=moving?gait*.8:0;
  for(const side of [-1,1]){
   shape(19,side*10.3,19.8,12.5,9,10.6,cream,true);
   const earX=6+earLift*.74;
   shape(earX,side*11.4,42+earLift,7.2,5.3,8.65,base,true);
   shape(earX+2.2,side*13.9,43.2+earLift,4.2,3.3,6.1,ear);
   shape(19.8,side*13.6,30,5.65,4.1,5.3,cream);
   shape(21,side*16.4,30.2,4.65,2.8,4.8,dark);
   shape(22.1,side*18.6,32,1.55,1.45,1.45,white);
  }
  shape(30+(snack?.chew??0)*.75,0,22.3+(snack?.chew??0)*.85,8.9,9.3,6.2,cream);
  shape(36+(snack?.chew??0),0,24+(snack?.chew??0)*.62,3.45,4.7,2.85,[83,49,49]);
  shape(36.8,-1.1,25.25,1.4,1.4,.95,[159,99,89]);
  hamsterModel.paint();
  if(!small&&!tunnel){
   // Whiskers sweep back from both cheeks. On an oblique view, the far
   // cheek is occluded by the muzzle; do not paint it over the face.
   for(const side of [-1,1]){
    if(side*(cam.eye[1]-z)<0)continue;
    for(let i=0;i<3;i++)worldLine(c,sc,'#62493a9c',.75,
     world(32,side*8.2,23.5-i*.8),world(30,side*(15+i),24.7-i*2.7),world(25-i,side*(20+i),25-i*4));
   }
  }
  if(crush!==null){const pt=sc(...world(21,-18.5,30.4));c.font='bold '+Math.max(9,12*cam.scaleAt(worldX,z,y))+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#e96187';c.fillText('♥',...pt);c.textAlign='left';c.textBaseline='alphabetic';}
 }
 return {camera,cameraYaw,yawLimit,hamsterStride,hamsterClimbPose,streamOutline,flaxRig,sandPose,sandSpray,terrain,forest,marker,crate,water,raft,box,wheel,blob,hamster,ring,ripple,particles,tunnel,shelter,sand,flax,bird,cat,butterfly,worldPoly,worldLine};
})();
if(typeof module!=='undefined')module.exports=RaceDepth;
