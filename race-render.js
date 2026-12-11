/* The renderer reads a single race state for all three views; never changes it. */
const RaceRenderer={create(canvas,{birdFlight,birdThreat,DIVE_TIME,EAGLE_SHADOW,EAGLE_RETREAT,raftPose,catPose,predatorSetDownAt,WATER_RING_DROP,WATER_GRIP,WATER_CLIMB_END,obstaclePhase,flaxPauseFor,SAND_PAUSE,SAND_ROLLS,BUTTERFLY_PAUSE,language=()=> 'de'}){
const ctx=canvas.getContext('2d');
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const colors=['#bb591c','#606e97'];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function poly(points,fill,stroke){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke();}}
function oval(x,y,rx,ry,c){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function font(s,weight=700){ctx.font=weight+' '+s+'px system-ui';}
const meadow=[
 {sky:['#8bcfdd','#d6f1dc','#fff1c8'],far:'#91bfa4',near:'#73a666',grass:'#688544',bright:'#a2be5e',dark:'#355a3b',dirt:['#c08c57','#825435','#573b2e'],sand:'#e9c486'},
 {sky:['#90bcc4','#d0e7ce','#f4e3b2'],far:'#82ad92',near:'#57906a',grass:'#507d4c',bright:'#b1bd68',dark:'#2f5748',dirt:['#b78659','#79563b','#4a3831'],sand:'#d5b279'},
 {sky:['#779ba7','#b2c7af','#edd995'],far:'#7b9f82',near:'#496d58',grass:'#416545',bright:'#87a463',dark:'#28493d',dirt:['#9e704d','#6d503a','#43352d'],sand:'#c9a571'},
 {sky:['#a8cdde','#f0ead4','#ffe8b1'],far:'#91b795',near:'#758c5f',grass:'#66794b',bright:'#a7b567',dark:'#45573c',dirt:['#c29563','#8b5b36','#5d3b2c'],sand:'#e6c087'},
 {sky:['#7fc4da','#cfecdf','#fff1c8'],far:'#8fbab3',near:'#57967f',grass:'#477e65',bright:'#aad08c',dark:'#32544e',dirt:['#af9162','#77604a','#494237'],sand:'#e4c589'},
 {sky:['#ab9fc6','#eeccb9','#ffe0a0'],far:'#a29a8d',near:'#7b9271',grass:'#55704b',bright:'#a8bc77',dark:'#394d41',dirt:['#ad7959','#79523c','#4f392e'],sand:'#e0b279'},
 {sky:['#88bba1','#d4e4ae','#f6e5ad'],far:'#88a985',near:'#587c53',grass:'#46754c',bright:'#a5bc73',dark:'#355442',dirt:['#a68855','#755635','#4b392f'],sand:'#d5b57d'},
 {sky:['#7aafc9','#c8e3de','#fce0a7'],far:'#86a69d',near:'#698972',grass:'#52745f',bright:'#a2be8b',dark:'#395951',dirt:['#b6916c','#886454','#55433b'],sand:'#ebc58d'},
 {sky:['#a49abd','#dbcfb3','#fae2ad'],far:'#989284',near:'#6d8b63',grass:'#557258',bright:'#a5b379',dark:'#3c5646',dirt:['#ae8465','#855d49','#4f3d37'],sand:'#d4b37c'},
 {sky:['#566193','#8d8eb0','#e3c7ac'],far:'#737f8c',near:'#586b76',grass:'#435e61',bright:'#92a588',dark:'#30484d',dirt:['#907d72','#635359','#423a4a'],sand:'#c6a889'},
 {sky:['#80bdce','#cfdfd8','#f4e3bf'],far:'#8db3aa',near:'#609989',grass:'#458775',bright:'#a5c698',dark:'#3b5f57',dirt:['#bc9474','#8d6a53','#59473a'],sand:'#dfb791'},
 {sky:['#a980aa','#e3b299','#ffe1a0'],far:'#978d7b',near:'#799475',grass:'#4f7258',bright:'#adbd85',dark:'#3b5946',dirt:['#ad7458','#755748','#4d3b36'],sand:'#dfad82'}

];
const nightMeadow={sky:['#14243e','#263653','#708298'],far:'#4f6173',near:'#344d50',grass:'#3f6461',bright:'#a6bda8',dark:'#203d43',dirt:['#86786d','#584c50','#36394c'],sand:'#b9ab91'};
function gradient(x0,y0,x1,y1,stops){
 const g=ctx.createLinearGradient(x0,y0,x1,y1);stops.forEach(([at,col])=>g.addColorStop(at,col));return g;
}
function line(col,w,draw){ctx.beginPath();draw(ctx);ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke();}
function wrap(x,m){return ((x%m)+m)%m;}
function variation(n){return wrap((n*7919+n*n*10103)%1024,1024)/1024;}
function terrainSky(w,h,camera,ground,isTop,b,night=false,perspective=false){
 if(isTop){rect(0,0,w,h,gradient(0,0,w,h,[[0,b.far],[.62,b.bright],[1,b.grass]]));return;}
 // The far hills cover everything below the ground line; paint sky only above.
 rect(0,0,w,Math.min(h,Math.ceil(ground)+2),gradient(0,0,0,h,[[0,b.sky[0]],[.44,b.sky[1]],[.82,b.sky[2]]]));
 const sx=w*.80,sy=h*.2,glow=ctx.createRadialGradient(sx,sy,1,sx,sy,Math.min(w,h)*.40);
 if(night){
  glow.addColorStop(0,'#e1ebff84');glow.addColorStop(.4,'#a9c5e22e');glow.addColorStop(1,'#a9c5e200');rect(0,0,w,ground,glow);
  for(let i=0;i<27;i++){
   const x=wrap(variation(i+11)*w-camera*.016,w),y=h*(.045+variation(i+76)*.40);
   oval(x,y,i%6===0?1.5:.85,i%6===0?1.5:.85,i%5===0?'#f7e6bc':'#cbdcf1ae');
  }
  const r=Math.min(23,h*.085);
  oval(sx,sy,r,r,'#f1e8c9');
  oval(sx+r*.25,sy-r*.16,r*.14,r*.10,'#c7c7b5');
  oval(sx-r*.24,sy+r*.23,r*.13,r*.11,'#d7cdb5');
  oval(sx+r*.06,sy+r*.44,r*.07,r*.06,'#c8c0ab');
 }else{
  glow.addColorStop(0,'#fffac9');glow.addColorStop(.38,'#fff2b695');glow.addColorStop(1,'#fff2b600');rect(0,0,w,ground,glow);
  oval(sx,sy,Math.min(23,h*.09),Math.min(23,h*.09),'#fff7ce');
  for(let i=0;i<6;i++){
   const x=wrap(i*229-camera*.1,w+210)-90,y=h*(.12+(i%3)*.10);
   oval(x,y,31,7,'#ffffe877');oval(x-15,y+2,29,5,'#ffffef69');oval(x+11,y-4,17,8,'#ffffef70');
  }
 }
 for(const [j,color,he,parallax] of [[0,b.far,h*.27,.20],[1,b.near,h*.18,.36]]){
  ctx.beginPath();ctx.moveTo(0,h);ctx.lineTo(0,ground);
  for(let x=0;x<=w+28;x+=13){
   const u=(x+camera*parallax)/(j?83:130);
   ctx.lineTo(x,ground-he*(.85+.29*Math.sin(u)+.20*Math.cos(u*1.78+j)));
  }
  ctx.lineTo(w,h);ctx.fillStyle=color;ctx.fill();
 }
 if(perspective)return;
 for(let i=0;i<Math.ceil(w/100)+3;i++){
  const x=wrap(i*114-camera*.53,w+170)-80, ht=(.15+.16*variation(i))*h;
  const y=ground-1, crown=Math.max(9,ht*.27);
  line(b.dark+'b0',Math.max(1.5,ht*.056),p=>{p.moveTo(x,y);p.lineTo(x+2,y-ht*.7);p.moveTo(x,y-ht*.26);p.lineTo(x-ht*.21,y-ht*.57);p.moveTo(x+1,y-ht*.44);p.lineTo(x+ht*.21,y-ht*.62);});
  oval(x,y-ht*.78,crown*.88,crown*1.06,b.near);oval(x-ht*.17,y-ht*.61,crown*.81,crown*.72,b.near);
  oval(x+ht*.15,y-ht*.69,crown*.66,crown*.82,b.grass);oval(x-ht*.06,y-ht*.91,crown*.50,crown*.42,b.far);
 }
}
function plant(x,y,s,k,b,flower){
 ctx.save();ctx.translate(x,y);ctx.scale(s,s);
 line(b.dark,1.3,c=>{
  c.moveTo(0,0);c.quadraticCurveTo(-3,-8,-6,-12);c.moveTo(0,0);c.quadraticCurveTo(1,-13,0,-18);c.moveTo(1,0);c.quadraticCurveTo(6,-6,9,-9);
 });
 oval(-4,-7,4.3,1.8,b.bright,.4);oval(4,-10,4.7,1.6,b.grass,-.6);
 if(flower){
  const tone=['#ffe98f','#fff9da','#f3ac8a','#c7b9f4'][k%4];
  for(let i=0;i<5;i++){const a=i*Math.PI*.4;oval(Math.cos(a)*3.1,-19+Math.sin(a)*3.1,2.1,2,tone);}
  oval(0,-19,1.47,1.47,'#9b6829');
 }
 ctx.restore();
}
function crate(sc,a,b,height,scale,isTop,iso){
 const shade='#603b24', front=gradient(0,sc(a,0,height)[1],0,sc(a,0,0)[1],[[0,'#dda063'],[.47,'#b67a46'],[1,'#84552e']]);
 if(isTop||iso){
  if(iso)oval(sc((a+b)/2,8,0)[0],sc((a+b)/2,8,0)[1],(b-a)*scale*.53,12*scale,'#46322035');
  poly([sc(a,-12),sc(b,-12),sc(b,-12,height),sc(a,-12,height)],front,shade);
  poly([sc(a,-12),sc(a,64),sc(a,64,height),sc(a,-12,height)],'#986339',shade);
  poly([sc(a,-12,height),sc(b,-12,height),sc(b,64,height),sc(a,64,height)],'#deb077',shade);
  for(let j=1;j<5;j++){
   const k=a+(b-a)*j/5;
   line('#8553319b',1.25, c=>{c.moveTo(...sc(k,-12,height));c.lineTo(...sc(k,64,height));if(iso){c.moveTo(...sc(k,-12,0));c.lineTo(...sc(k,-12,height));}});
  }
  for(const z of [-8,58])poly([sc(a+3,z,height+.3),sc(b-3,z,height+.3),sc(b-3,z+5,height+.3),sc(a+3,z+5,height+.3)],'#f1c590');
  if(iso)poly([sc(a+5,-12,4),sc(a+10,-12,3),sc(b-4,-12,height-5),sc(b-11,-12,height-5)],'#d39a61');
 }else{
  const [x,y]=sc(a,0,height),cw=(b-a)*scale,ch=height*scale;
  rect(x,y,cw,ch,front);ctx.strokeStyle=shade;ctx.lineWidth=1.5;ctx.strokeRect(x,y,cw,ch);
  for(let j=1;j<5;j++){
   const k=x+j*cw/5;
   line('#70452d70',1,c=>{c.moveTo(k,y+2);c.lineTo(k,y+ch-2);});
   line('#e9b88077',.72,c=>{c.moveTo(k-4,y+ch*.36);c.bezierCurveTo(k,y+ch*.48,k-8,y+ch*.64,k-2,y+ch*.75);});
  }
  poly([[x+2,y+ch-4],[x+7*scale,y+ch-3],[x+cw-3,y+3],[x+cw-9*scale,y+2]],'#d79a5f',shade+'88');
  for(const y2 of [y+1,y+ch-5*scale]){
   rect(x+1,y2,cw-2,4.5*scale,'#e5af70');
   for(const x2 of [x+4*scale,x+cw-4*scale])oval(x2,y2+2.2*scale,1.1*scale,1.1*scale,'#5e3b29');
  }
 }
}
function drawWheelRing(x,y,r,spin,charge,top,active){
 ctx.save();ctx.translate(x,y);
 if(top)ctx.scale(1,.80);
 oval(0,0,r+4,r+4,'#653b27a8');
 oval(0,0,r+2,r+2,'#633923');
 oval(0,0,r,r,'#cb8f44');
 oval(0,0,r-4,r-4,'#f4c278');
 oval(0,0,r-8,r-8,'#76533a');
 oval(0,0,r-9,r-9,gradient(0,-r,0,r,[[0,'#ba905b'],[1,'#8a603e']]));
 for(let i=0;i<95;i++){
  const a=i*2.399963-spin,rr=Math.sqrt((i+.5)/95)*(r-10),px=Math.cos(a)*rr,py=Math.sin(a)*rr;
  oval(px,py,Math.max(.7,r*(.019+i%3*.008)),Math.max(.55,r*.016),i%4===0?'#ead097c2':i%3===0?'#67422788':'#a16b3cad',a);
 }
 for(const [a,span] of [[-.5,.56],[1.44,.27],[2.55,.14]]){
  ctx.strokeStyle='#815036';ctx.lineWidth=Math.max(2,r*.07);ctx.lineCap='round';ctx.beginPath();
  ctx.arc(0,0,r-3,a-spin,a+span-spin);ctx.stroke();
 }
 if(active){
  ctx.strokeStyle='#e7ffd0';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();
  ctx.arc(0,0,r+3,-Math.PI/2,-Math.PI/2+Math.PI*2*charge);ctx.stroke();
 }
 ctx.restore();
}
function sandArtwork(sc,at,z,scale,top,projected){
 const [x,y]=sc(at,z,0),depth=projected?(top?27:16):8;
 oval(x,y+scale*2,53*scale,depth*scale,'#855a3d8c',projected?-.06:0);
 oval(x,y,49*scale,depth*scale,'#d7ad64',projected?-.06:0);
 oval(x,y-1.6*scale,42*scale,(depth-2)*scale,'#f1d59f',projected?-.06:0);
 for(let j=0;j<20;j++){
  const dx=(variation(j+11)-.5)*72,dy=(variation(j+3)-.5)*(depth-3);
  oval(x+dx*scale,y+dy*scale,1.1*scale,.75*scale,j%3?'#ac7f487a':'#fff8dc');
 }
 const [sx,sy]=sc(at-21,z,top?43:48);
 oval(sx,sy,8*scale,8*scale,'#694633');font(Math.max(10,14*scale));
 ctx.fillStyle='#ffe2a8';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('↓',sx,sy);ctx.textAlign='left';ctx.textBaseline='alphabetic';
}
function wheelArtwork(track,group,players,sc,lane,scale,isTop,iso,x0,x1){
 for(const [k,a] of (track.wheels||[]).entries()){
  if(a+92<x0||a>x1)continue;
  const shared=isTop||iso, lanes=shared&&group.length===2?[0,1]:[group[0].i];
  for(const i of [...lanes].reverse()){
   const z=shared?lane(i):0, [x,ground]=sc(a+29,z), active=players[i]?.wheel===k;
   const r=50*scale;
   if(iso)RaceDepth.wheel(ctx,sc,a+29,z,active&&!reduced.matches?-players[i].step*.23:0,active?players[i].wheelCharge:0,active);
   else if(!isTop){
    oval(x,ground+3,45*scale,5*scale,'#2d382e45');
    line('#66452b',5*scale,t=>{t.moveTo(x-25*scale,ground+2);t.lineTo(x-14*scale,ground-32*scale);t.moveTo(x+25*scale,ground+2);t.lineTo(x+14*scale,ground-32*scale)});
   }
   if(!iso)drawWheelRing(x,ground-(isTop?0:50*scale),r,active&&!reduced.matches?-players[i].step*.23:0,active?players[i].wheelCharge:0,isTop,active);
   if(!active){
    const [sx,sy]=sc(a-13,z,isTop?40:32);
    oval(sx,sy,8*scale,8*scale,'#65432e');font(Math.max(10,11*scale));
    ctx.fillStyle='#ffedbf';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('↑',sx,sy);ctx.textAlign='left';ctx.textBaseline='alphabetic';
   }
  }
 }
}
function bridgeArtwork(track,group,players,sc,lane,scale,isTop,iso,x0,x1,elapsed){
 for(const [k,[a,b]] of (track.bridges||[]).entries()){
  if(b<x0||a>x1)continue;
  const pose=raftPose(elapsed,k,a,b),ready=pose.left;
  if(isTop){
   poly([sc(a,-25,-2),sc(b,-25,-2),sc(b,76,-2),sc(a,76,-2)],'#438e9a','#336276');
   poly([sc(a+3,-25,0),sc(b-3,-25,0),sc(b-3,76,0),sc(a+3,76,0)],'#80c4c6');
   for(let j=0;j<7;j++){
    const m=a+(b-a)*j/7,z=-20+(j*27)%92;
    line('#d9f9ee92',1.3,t=>{t.moveTo(...sc(m,z,-2));t.lineTo(...sc(m+(b-a)*.16,z+3,-2))});
   }
  }else if(!iso){
   const [x,y]=sc(a,0),w=(b-a)*scale;
   rect(x,y-2,w,57*scale,gradient(x,y,x,y+47*scale,[[0,'#b3dcd4'],[.16,'#70b5bd'],[1,'#356d82']]));
   for(let j=0;j<6;j++){
    const xx=x+w*(j*.16), yy=y+scale*(5+(j*13)%32);
    line('#bdeadaaa',1.2,t=>{t.moveTo(xx,yy);t.quadraticCurveTo(xx+8*scale,yy-2,xx+16*scale,yy)});
   }
   rect(x-4*scale,y-2,5*scale,11*scale,'#60513a');rect(x+w-1,y-2,5*scale,11*scale,'#60513a');
  }
  const shared=isTop||iso,lanes=shared&&group.length===2?[0,1]:[group[0].i];
  for(const i of [...lanes].reverse()){
   const z=shared?lane(i):0,active=players[i]?.bridge===k;
   const center=pose.x,rise=0,w=pose.width;
   if(iso)RaceDepth.raft(ctx,sc,center,z,w);
   else if(isTop){
    poly([sc(center-w/2,z-12,rise),sc(center+w/2,z-12,rise),sc(center+w/2,z+12,rise),sc(center-w/2,z+12,rise)],'#d39a61','#67462e');
    for(let j=1;j<5;j++){const v=center-w/2+w*j/5;line('#875a3a',1.1,t=>{t.moveTo(...sc(v,z-12,rise));t.lineTo(...sc(v,z+12,rise));});}
   }else{
    const [x,y]=sc(center,z,rise);
    rect(x-w*scale/2,y-2,w*scale,7*scale,'#73543a');rect(x-w*scale/2,y-3,w*scale,4*scale,'#e1ae6d');
    for(let j=1;j<5;j++)rect(x+w*scale*(j/5-.5),y-3,1,6*scale,'#985f3e');
   }
   if(!active){
    const [sx,sy]=sc(a-15,z,isTop?38:32);oval(sx,sy,8*scale,8*scale,ready?'#3d6748':'#863a32');font(Math.max(10,12*scale));
    ctx.fillStyle='#fff9e0';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(ready?'→':'×',sx,sy);ctx.textAlign='left';ctx.textBaseline='alphabetic';
   }
  }
 }
}
function hamsterScale(p,i,scale,iso){
 if(p.tunnel>=0)return Math.min(.57,scale*.73);
 return clamp(scale*1.08,.72,1.27)*(iso&&i===1?.93:1)*(p.fur==='Ähre'?1.23:p.fur==='Kiesel'?1.13:1)*(p.wheel>=0?.69:1);
}
// Effects are deterministic and purely visual: all views use the same
// racer clock. A resumed run resumes the scene at the same moment.
const waterPhrases={
 de:['Ich kann nicht schwimmen!','Ich kann noch immer nicht schwimmen!','Ich bin doch kein Fisch!','Meine Pfoten sind keine Flossen!','Nächstes Mal warte ich aufs Floß!'],
 en:['I can’t swim!','I still can’t swim!','I’m not a fish!','My paws aren’t flippers!','Next time I’ll wait for the raft!']
};
const sandPhrases={de:['Ich liebe Sandbäder!','Jippie, Sandbad!','Ab in den Sand!','Endlich Sandbad!'],en:['I love sand baths!','Yippee, sand bath!','Into the sand!','Sand bath at last!']};
function rescueText(stage,fall){
 const en=language()==='en';
 if(stage==='eagle')return [en?'Please don’t pick me up from above!':'Bitte greif nie von oben nach mir!'];
 if(stage==='cat')return [en?'Please keep cats away from me!':'Bitte halt Katzen von mir fern!'];
 if(stage==='sand'){const choices=sandPhrases[en?'en':'de'];return [choices[(fall??0)%choices.length]];}
 if(stage==='help')return [en?'Help, help!':'Hilfe, Hilfe!'];
 if(stage==='paddle'){
  const lines=waterPhrases[en?'en':'de'];
  return [lines[(Math.max(1,fall??1)-1)%lines.length]];
 }
 return en?['Phew, made it!','Please never put me in water!']:['Puh, geschafft!','Bitte setz mich nie ins Wasser!'];
}
function bubble(w,h,x,y,lines){
 const size=w<340?13:15,lineGap=size+3,pad=9;
 ctx.save();font(size,800);
 const bw=Math.min(w-12,Math.ceil(Math.max(...lines.map(t=>ctx.measureText(t).width)))+2*pad);
 if(bw<=24){ctx.restore();return;}
 const bh=lines.length*lineGap+2*pad-3,left=clamp(x-bw/2,6,w-bw-6),top=clamp(y-bh-12,6,Math.max(6,h-bh-18));
 const tail=clamp(x,left+14,left+bw-14);
 ctx.fillStyle='#fffbeb';ctx.strokeStyle='#304f57';ctx.lineWidth=1.6;
 ctx.beginPath();
 if(ctx.roundRect)ctx.roundRect(left,top,bw,bh,10);else ctx.rect(left,top,bw,bh);
 ctx.fill();ctx.stroke();
 ctx.beginPath();ctx.moveTo(tail-6,top+bh-.8);ctx.lineTo(tail,top+bh+9);ctx.lineTo(tail+7,top+bh-.8);ctx.fill();ctx.stroke();
 rect(tail-5,top+bh-2,11,2.1,'#fffbeb');
 ctx.fillStyle='#203a43';ctx.textAlign='center';ctx.textBaseline='top';
 lines.forEach((t,i)=>ctx.fillText(t,left+bw/2,top+pad+lineGap*i,bw-2*pad));
 ctx.restore();
}
function spray(x,y,s,t,drying=false){
 const still=reduced.matches;
 const cadence=drying?1.52:3.2;
 ctx.save();
 for(let side of [-1,1]){
  const n=still?3:drying?9:6;
  for(let j=0;j<n;j++){
   const q=still?.23+j*.21:(t*cadence+j/n+(side>0?.11:0))%1;
   const travel=drying?39+(j%4)*19:21+(j%3)*11;
   const height=drying?18+(j%4)*16:13+(j%3)*9;
   const px=x+side*(7+travel*q)*s,py=y+(q*q*(height+13)-q*height*2.15)*s;
   const angle=side*(.70-q*1.65),r=(drying?1.85:1.55)+(j%3)*.55;
   // Airborne droplets need a dark edge on the light sand and sky.
   // Keep the color solid until near the end of the outward arc.
   ctx.globalAlpha=drying?1-.78*clamp((q-.68)/.32,0,1):(1-q*.70)*.96;
   ctx.beginPath();ctx.ellipse(px,py,(r+1.5)*s,r*s,angle,0,Math.PI*2);
   ctx.fillStyle=drying?(j%3===0?'#418bb4':'#1f6592'):(j%3===0?'#f0fcff':'#5eb6d9');ctx.fill();
   ctx.lineWidth=Math.max(.95,1.14*s);ctx.strokeStyle='#123b55';ctx.stroke();
   if(drying&&j%3===0){
    // A small glint reads as water without washing out the silhouette.
    oval(px-.7*s,py-.6*s,.7*s,.48*s,'#d7f0ff');
   }
  }
 }
 ctx.restore();
}
function rescueRing(x,y,r,flat,alpha,frontOnly=false){
 ctx.save();ctx.globalAlpha*=alpha;
 const a=frontOnly?0:Math.PI,b=frontOnly?Math.PI:Math.PI*2;
 function arc(col,width,from=a,to=b){
  ctx.strokeStyle=col;ctx.lineWidth=width;ctx.lineCap='butt';
  ctx.beginPath();ctx.ellipse(x,y,r,r*flat,0,from,to);ctx.stroke();
 }
 arc('#9d3e2e',r*.56);arc('#ff8051',r*.44);
 const straps=frontOnly?[.58,2.56]:[3.72,5.70];
 for(const c of straps)arc('#fff1cf',r*.45,c-.16,c+.16);
 ctx.restore();
}
function eagleArtwork(track,group,sc,lane,scale,view,w,h,elapsed){
 const isTop=view==='top',iso=view==='3d',projected=isTop||iso,air=[];
 const highAt=(distance)=>Math.min((isTop?66:109)+(isTop?32:53)*distance,h*(isTop?.66:.51)/scale);
 for(const [k,[a,b,pattern]] of (track.birds||[]).entries()){
  const engaged=group.find(({p})=>p.eagle===k&&!p.caught);
  const fly=birdFlight(group[0]?.p.elapsed??elapsed,k,a,b,pattern);
  const escaping=engaged?null:group.find(({p})=>p.eagleRetreat?.zone===k);
  if(!engaged&&!escaping&&(!fly.visible||group.some(({p})=>p.eagle===k&&p.failure==='eagle')))continue;
  const z=projected?lane(engaged?.i??escaping?.i??group[0].i):0;
  let flight=fly,at=fly.x,q=0,carrying=false,direction=fly.direction??1;
  if(engaged){
   const {p}=engaged;
   carrying=p.effect==='eagle';
   q=carrying?1:clamp(p.eagleTime/DIVE_TIME,0,1);
   // Freeze the cruise altitude at the dive's initial pose; a later patrol
   // turn must never make this eagle flip in the middle of a strike.
   flight=birdFlight(Math.max(0,p.elapsed-p.eagleTime),k,a,b,pattern);
   direction=carrying&&p.effectTime>.18?-1:(p.eagleDir??flight.direction??1);
   at=carrying?p.x:(1-q)*p.eagleFrom+q*p.eagleAim;
  }
  const escape=escaping?.p.eagleRetreat,leave=escape?clamp((escaping.p.elapsed-escape.at)/EAGLE_RETREAT,0,1):0;
  if(escape){direction=escape.dir;at=escape.x+direction*105*leave;q=escape.takeoff*(1-leave)*(1-leave);}
  const altitude=clamp(flight.altitude??.72,0,1),high=highAt(altitude);
  const actor=engaged??escaping;
  const av=actor?hamsterScale(actor.p,actor.i,scale,iso):0;
  const farSize=scale*(.78-.32*altitude),closeSize=Math.min(av*1.48,Math.max(1.06,h/118));
  let size=farSize+(closeSize-farSize)*Math.pow(q,1.26);
  const [shx,shy]=sc(at,z,0);
  if(shx<-155||shx>w+155)continue;
  const height=high*(1-q*q)+q*q*(isTop?30:37);
  let [x,y]=sc(at,z,height);
  if(h>w&&!isTop&&!iso){
   const cruiseY=sc(at,z,high)[1],sky=h*(.41-.16*altitude);
   y-=Math.max(0,cruiseY-sky)*(1-q*q);
  }
  if(engaged){
   const {p}=engaged,[px,py]=sc(carrying?p.x:p.eagleAim,z,p.y);
   // At the end of the dive the feet meet the hamster's shoulder; on
   // ascent they follow that same shoulder without moving the race state.
   const lock=carrying?1:Math.pow(q,4);
   const cx=px-(isTop?(p.face<0?-1:1)*12:direction*5)*av;
   const cy=py-av*(isTop?24:31)-size*(isTop?14:22);
   x+=(cx-x)*lock;y+=(cy-y)*lock;
  }
  const released=carrying?clamp((engaged.p.effectTime-predatorSetDownAt('eagle'))/.64,0,1):0;
  if(released&&!iso){
   // Lift away after the hamster is standing on the starting line.
   const glide=reduced.matches?0:released*(2-released);
   x-=glide*(h>w?32:75)*scale;y-=glide*(h>w?113:77)*scale;
   size*=1-.24*glide;
  }
  ctx.save();
  const hunting=!escaping&&(engaged||birdThreat(fly,a,b));
  if(hunting){
   ctx.globalAlpha=carrying?.28*(1-released):(engaged?.60+.20*q:.57);
   if(iso)RaceDepth.blob(ctx,sc,at,z,.9,EAGLE_SHADOW+5*q,12+5*q,.66,'92,50,33');
   else oval(shx,shy+2,(EAGLE_SHADOW+5*q)*scale,(4.6+1.9*q)*scale,'#5c3221');
  }
  ctx.restore();
  const lift=reduced.matches?0:released*(2-released);
  const worldAt=at-lift*73,worldY=carrying?(engaged.p.y+67+lift*95):engaged?height+(engaged.p.y+67-height)*q**4:height;
  air.push({x,y,scale:size,at:worldAt,z,height:worldY,time:elapsed+k*.47,direction,bank:engaged?0:flight.turn??0,
   dive:q,carrying:carrying&&!released,view,reduced:reduced.matches,warning:engaged&&!carrying?[shx,shy]:null,alpha:escaping?1-leave**3:carrying?1-released:engaged?1:1-.23*altitude});
 }
 return air;
}
function catArtwork(track,group,project,lane,scale,view,w,elapsed,perspective=null){
 const top=view==='top',projected=top||view==='3d';
 for(const [k] of (track.cats||[]).entries()){
  for(const {p,i} of group){
   const z=projected?lane(i)+3:0;
   if(p.caught&&p.cat===k&&p.failure==='cat')continue;
   const taking=p.cat===k&&p.effect==='cat',active=p.cat===k&&!taking;
   let {at,lift,style,face,visible,fade=1}=catPose(p,track,k,elapsed);
   if(visible===false&&!taking)continue;
   let [x,y]=project(at,z,lift);
   if(active){
    const [warnX,warnY]=project(p.x,z,top?8:73);
    const sy=warnY-(top?19:0),r=Math.max(9,11*scale);
    oval(warnX,sy,r,r,'#773c26');font(Math.max(13,17*scale),850);
    ctx.fillStyle='#ffebae';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('!',warnX,sy);ctx.textAlign='left';ctx.textBaseline='alphabetic';
   }
   if(taking){
    const s=Math.max(.69,scale*1.05),release=clamp((p.effectTime-predatorSetDownAt('cat'))/.52,0,1);
    const [hx,hy]=project(p.x,z,0);
    face=p.effectTime<.18?-(p.catSide??1):-1;
    const turn=Math.min(1,p.effectTime/.30);
    at=p.x-face*(16+turn*26)-release*(reduced.matches?0:15);
    x=hx-face*(16*scale+turn*26*s)-release*(reduced.matches?0:15);
    y=hy;style=release?'stalk':'carry';fade*=1-release;
   }
   if(x<-140||x>w+140)continue;
   ctx.save();ctx.globalAlpha*=fade;
   if(perspective)RaceDepth.cat(ctx,perspective,at,z,lift,face,style,elapsed,reduced.matches);
   else HamsterArt.drawCat(ctx,{x,y,scale:Math.max(.69,scale*1.05),face,style,view,time:elapsed,reduced:reduced.matches});
   ctx.restore();
   if(taking&&p.effectTime<predatorSetDownAt('cat')){
    const s=Math.max(.69,scale*1.05),[hx,hy]=project(p.x,z,0);
    if(perspective)RaceDepth.hamster(ctx,perspective,{...p,face:-face,y:8,land:0},z,{
     reduced:reduced.matches,small:true,phase:'carry',amount:p.effectTime
    });
    else HamsterArt.draw(ctx,{x:hx,y:hy-(top?0:23*s),groundY:hy,scale:s*.62,p:{...p,face:-face,land:0},view,reduced:reduced.matches,reaction:'carry'});
   }
  }
 }
}
function paintScene(w,h,group,view,TRACK,level,players,elapsed,echoes=[],cameraOrbit=null){
 const isTop=view==='top', iso=view==='3d', ground=h*(isTop?.67:.72);
 const anchor=({p})=>p.x;
 const left=Math.min(...group.map(anchor)),right=Math.max(...group.map(anchor));
 const perspective=iso?RaceDepth.camera(w,h,(left+right)*.5,group[0].i*44,cameraOrbit):null;
 const scale=perspective?.scale??clamp(w/670,.50,1.3);
 const window=w/scale;
 const cam=clamp((left+right)/2-window*.36,-82,TRACK.finish-window*.72);
 const lane=i=>i*44;
 const overheadDepth=Math.max(scale*1.65,h*.57/88);
 const sc=perspective?.project??((x,z,y=0)=>isTop
  ?[(x-cam)*scale,h*.67-z*overheadDepth-y*scale*.30]
  :[(x-cam)*scale,ground-z*scale*.33-y*scale]);
 const b=TRACK.night?nightMeadow:(meadow[level]||meadow[([7,6,9])[level-12]]||meadow[0]),
  x0=perspective?.left??cam-180,x1=perspective?.right??cam+window*1.8;
 terrainSky(w,h,cam,perspective?clamp(perspective.horizon+55,h*.29,h*.52):ground,isTop,b,TRACK.night,iso);
 if(perspective){
  RaceDepth.terrain(ctx,perspective,w,h,b,TRACK.night,group.length===2);
  // Water is part of the ground, not a foreground overlay. At oblique
  // angles the far bank can project behind a crate without painting over it.
  for(const [a,b] of TRACK.bridges||[])if(b>=x0&&a<=x1)RaceDepth.water(ctx,sc,a,b,elapsed);
  RaceDepth.forest(ctx,perspective,w,b,TRACK.night);
 }
 else if(isTop){
  poly([sc(x0,-19),sc(x1,-19),sc(x1,69),sc(x0,69)],b.sand,b.dark);
  for(let z of [0,44])poly([sc(x0,z-13),sc(x1,z-13),sc(x1,z+13),sc(x0,z+13)],'#f7e0ad69');
  for(let j=Math.floor(x0/62);j<=x1/62;j++){
   const k=j*62+variation(j)*18;
   for(const z of [-22,73]){const [x,y]=sc(k,z);if(x>-15&&x<w+15)plant(x,y,scale*(.47+variation(j+4)*.68),Math.abs(j),b,j%4===0);}
  }
 }else{
  rect(0,ground,w,h-ground,gradient(0,ground,0,h,[[0,b.dirt[0]],[.53,b.dirt[1]],[1,b.dirt[2]]]));
  for(let j=1;j<=3;j++)line('#f8c99224',1,c=>{
   const y=ground+j*11*scale;c.moveTo(0,y);
   for(let x=0;x<=w+10;x+=12)c.lineTo(x,y+3*Math.sin((x+cam)/33+j));
  });
  rect(0,ground-3,w,4,b.grass);rect(0,ground-3,w,1,b.bright);
  for(let j=Math.floor(x0/35);j<=x1/35;j++){
   const k=j*35+variation(j)*10,[x,y]=sc(k,0);
   if(x<-20||x>w+20)continue;
   if(j%3)plant(x,y-2,scale*(.45+variation(j+4)*.52),Math.abs(j),b,j%4===0);
   oval(x,y+(10+variation(j-13)*51)*scale,(2+variation(j+3)*5)*scale,1.5*scale,'#e2b38464');
  }
 }
 const meadowAt=TRACK.butterflyMeadow;
 const insects=Number.isFinite(meadowAt)?[meadowAt]:TRACK.night?[270,1035,TRACK.finish*.74]:[];
 for(const at of insects){
  if(at<x0-225||at>x1+210)continue;
  const flowerCount=TRACK.wideMeadow?25:11;
  if(!TRACK.night)for(let i=0;i<flowerCount;i++){
   const wx=at-(flowerCount-1)*7.5+i*15,[fx,fy]=sc(wx,i%2?54:-13);
   if(fx>-20&&fx<w+20)plant(fx,fy,scale*(.78+variation(i+3)*.52),i,b,true);
  }
  for(let i=0;i<(TRACK.night?2:TRACK.wideMeadow?5:3);i++){
   const flutter=RaceFalterArt.pose(at+(TRACK.wideMeadow?[0,0,0,-94,92][i]:0),i,elapsed,reduced.matches,TRACK.night);
   const [fx,fy]=sc(flutter.x,flutter.z,flutter.height);
   if(fx<-25||fx>w+25)continue;
   const zoom=clamp(scale,.62,1.30)*(TRACK.night?.8:1);
   if(iso)RaceDepth.butterfly(ctx,perspective,flutter.x,flutter.z,flutter.height,elapsed,i,reduced.matches,TRACK.night);
   else RaceFalterArt.draw(ctx,fx,fy,zoom,flutter);
  }
 }
 for(const [a,b] of TRACK.tunnels){
  if(b<x0||a>x1)continue;
  for(let i=0;i<(players.length>1&&(isTop||iso)?2:1);i++){
   const z=lane(i);
   if(iso)RaceDepth.tunnel(ctx,perspective,a,b,z);
   else{ctx.beginPath();for(let j=0;j<=32;j++){const f=j/32,[x,y]=sc(a+(b-a)*f,z,isTop?0:-46*Math.pow(Math.sin(Math.PI*f),.55));j?ctx.lineTo(x,y):ctx.moveTo(x,y);}
   ctx.lineCap='round';ctx.strokeStyle=isTop?'#8f623b99':'#513222';ctx.lineWidth=(iso?31:35)*scale;if(isTop)ctx.setLineDash([6,5]);ctx.stroke();ctx.setLineDash([]);
   for(const at of [a,b]){const [x,y]=sc(at,z,0);oval(x,y-1,15*scale,8*scale,'#54392c');oval(x,y+1,11*scale,5*scale,'#2d2925');}}
   const [sx,sy]=sc(a-3,z,isTop?24:26);oval(sx,sy+1,9*scale,9*scale,'#694633');font(Math.max(10,14*scale));ctx.fillStyle='#ffe2a8';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('↓',sx,sy+1);ctx.textAlign='left';ctx.textBaseline='alphabetic';
  }
 }
 const shelters=TRACK.hides||[], nearestShelter=players.map(p=>shelters.reduce((best,a)=>best===null||Math.abs(p.x-a)<=Math.abs(p.x-best)?a:best,null));
 for(const [index,a] of shelters.entries()){
  if(a<x0-38||a>x1+38)continue;
  const coco=index%2===1;
  for(let i=0;i<(players.length>1&&(isTop||iso)?2:1);i++){
   const z=lane(i),p=players[i];
   const peek=p?.hidden&&p.shelterPeekUntil>p.elapsed&&nearestShelter[i]===a?p:null;
   const [x,y]=sc(a,z,0);
   if(iso)RaceDepth.shelter(ctx,perspective,a,z,coco,peek);
   else{
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    if(isTop)ctx.scale(1,.75);
    oval(0,0,29,8,'#2b231e49');
    const fill=ctx.createLinearGradient(-18,-31,22,3);
    (coco?['#c08851','#875236','#633c28']:['#8be2d9','#43a1b7','#285b80']).forEach((col,j)=>fill.addColorStop(j*.5,col));
    ctx.beginPath();ctx.moveTo(-26,0);ctx.bezierCurveTo(-31,-41,24,-48,28,-1);ctx.quadraticCurveTo(10,6,-26,0);
    ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=coco?'#573527':'#204c66';ctx.lineWidth=2;ctx.stroke();
    for(let n=0;n<5;n++){
     if(coco){ctx.beginPath();ctx.moveTo(-22+n*6,-11-n*2);ctx.quadraticCurveTo(-20+n*6,-21-n*2,-16+n*6,-27-n);ctx.strokeStyle='#e6b7819e';ctx.lineWidth=1;ctx.stroke();}
     else oval(-21+n*6,-14-n*.8,1.3,1.3,'#d7f5de');
    }
    ctx.beginPath();ctx.moveTo(-2,1);ctx.bezierCurveTo(-4,-30,29,-30,25,1);ctx.closePath();
    ctx.fillStyle='#2d2429';ctx.fill();ctx.strokeStyle=coco?'#e1ac79':'#afe6d9';ctx.lineWidth=3;ctx.stroke();
    if(peek){
     ctx.save();ctx.clip();
     HamsterArt.draw(ctx,{x:2,y:isTop?-8:1,scale:.65,p:{...peek,face:1,moving:false},view,reduced:reduced.matches});
     ctx.restore();
    }
    ctx.restore();
   }
   const [sx,markerY]=sc(a,z,isTop?0:48),ms=perspective?.scaleAt(a,z,38)??scale;
   const near=nearestShelter[i]===a&&Math.abs(p.x-a)<=80,d=near?Math.max(9,11*ms):Math.max(6,8*ms),sy=isTop?markerY-25*scale-d-3:markerY;
   oval(sx,sy,d+1,d+1,'#243444');oval(sx,sy,d-1,d-1,'#f9d891');
   font(near?Math.max(13,17*ms):Math.max(10,13*ms),850);ctx.fillStyle='#243444';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText('↑',sx,sy+.5);ctx.textAlign='left';ctx.textBaseline='alphabetic';
  }
 }
 const birds=eagleArtwork(TRACK,group,sc,lane,scale,view,w,h,elapsed);
 if(iso)bridgeArtwork(TRACK,group,players,sc,lane,scale,isTop,iso,x0,x1,elapsed);
 for(const [a,b,he] of TRACK.ledges){
  if(b<x0||a>x1)continue;
  if(iso)RaceDepth.crate(ctx,sc,a,b,he);else crate(sc,a,b,he,scale,isTop,false);
 }
 if(!iso)bridgeArtwork(TRACK,group,players,sc,lane,scale,isTop,iso,x0,x1,elapsed);
 wheelArtwork(TRACK,group,players,sc,lane,scale,isTop,iso,x0,x1);
 if(TRACK.flax>=x0&&TRACK.flax<=x1){
  const plants=isTop||iso?group:[group.find(({p})=>!p.ghost&&p.flaxUntil!=null)||group[0]];
  for(const {p,i} of plants){
   const z=isTop||iso?lane(i):0,[x,y]=sc(TRACK.flax+20,z,0),phase=obstaclePhase(p,'flaxUntil',flaxPauseFor(TRACK));
   const [hx,hy]=sc(p.x,z,0),racer=phase==null?null:{x:hx,y:hy,scale:hamsterScale(p,i,scale,iso)};
   if(iso)RaceDepth.flax(ctx,perspective,TRACK.flax+20,z,phase,!!p.flaxEaten,reduced.matches);
   else RaceFlaxArt.draw(ctx,{x,y,scale,view,phase,reduced:reduced.matches,eaten:!!p.flaxEaten,racer});
  }
 }
 if(TRACK.sand>=x0&&TRACK.sand<=x1){
  for(const {i} of group){if(iso)RaceDepth.sand(ctx,perspective,TRACK.sand,lane(i));else sandArtwork(sc,TRACK.sand,isTop?lane(i):0,scale,isTop,isTop);}
 }
 const [startX,startY]=sc(0,isTop||iso?63:0,0);
 if(iso&&perspective.depth(0,63)>perspective.near&&startX>-44&&startX<w+44)RaceDepth.marker(ctx,perspective,0,63);
 else if(!iso&&startX>-25&&startX<w+25){
  const signY=startY-(isTop?24:48)*scale;
  rect(startX-2*scale,signY,4*scale,startY-signY,'#6b503b');
  rect(startX-22*scale,signY-4*scale,44*scale,18*scale,'#2b544a');
  font(Math.max(8,10*scale),800);ctx.fillStyle='#fffae5';ctx.textAlign='center';
  ctx.fillText('START',startX,signY+9*scale);ctx.textAlign='left';
 }
 const [fx,fy]=sc(TRACK.finish,0);
 if(fx>-50&&fx<w+50){
  if(isTop||iso){for(let row=0;row<8;row++)for(let col=0;col<2;col++)poly([sc(TRACK.finish+col*8,row*10-15),sc(TRACK.finish+col*8+8,row*10-15),sc(TRACK.finish+col*8+8,row*10-5),sc(TRACK.finish+col*8,row*10-5)],(row+col)%2?'#fdf7e4':'#3e3544');}
  else {rect(fx,fy-92*scale,4*scale,92*scale,'#69584e');for(let j=0;j<12;j++)rect(fx+4*scale+(j%4)*8*scale,fy-92*scale+Math.floor(j/4)*8*scale,8*scale,8*scale,(j+Math.floor(j/4))%2?'#fff':'#3e3544');}
 }
 // Echoes share the active runner's camera. Depth separates bodies without
 // shifting their track coordinate or changing the foreground runner's hitboxes.
 for(const p of [...echoes].reverse()){
  const z=8+(p.bib-1)*(isTop?3:5),[x,y]=sc(p.x,z,isTop&&p.tunnel>=0?0:p.y);
  if(x<-45||x>w+45)continue;
  const s=hamsterScale(p,0,perspective?.scaleAt(p.x,z)??scale,iso)*.89;
  ctx.save();ctx.globalAlpha=p.ghostOut?.30:p.cpu?.83:.49;
  if(!p.hidden){
   if(iso){
    const t=p.effectTime??0,phase=p.effect==='water'?(t<WATER_GRIP?'paddle':t<WATER_CLIMB_END?'climbOut':'dry'):p.effect==='eagle'&&t<predatorSetDownAt('eagle')?'carry':p.tunnel>=0?'tunnel':p.ghostRolling?'sand':p.climb>=0?'climb':null;
    RaceDepth.hamster(ctx,perspective,p,z,{reduced:reduced.matches,small:true,phase,ledge:TRACK.ledges[p.climb],amount:phase==='sand'?(p.elapsed/SAND_PAUSE)%1:t,rolls:SAND_ROLLS});
   }
   else HamsterArt.draw(ctx,{x,y,groundY:sc(p.x,z,0)[1],scale:s,p,view,reduced:reduced.matches});
  }
  ctx.restore();
  const bx=clamp(x,12,w-12),by=y-(isTop?9:35)*s-(p.bib%3)*12;
  oval(bx,by,p.cpu&&!p.ghostOut?13:9,9,p.ghostOut?'#703b2c':'#304870');font(10,800);ctx.fillStyle='#fff';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.ghostOut?'×':p.cpu?'CPU':String(p.place??p.bib),bx,by);
  ctx.textAlign='left';ctx.textBaseline='alphabetic';
 }
 const rescues=[],sweethearts=[];
 for(const {p,i} of [...group].reverse()){
  const z=isTop||iso?lane(i):0;
  const [x,y]=sc(p.x,z,isTop&&p.tunnel>=0?0:p.y);
  const surface=p.ledge>=0?TRACK.ledges[p.ledge][2]:p.bridge>=0?p.y-4:0;
  const [,floorY]=sc(p.x,z,surface);
  const underground=p.tunnel>=0;
  const spriteSize=hamsterScale(p,i,perspective?.scaleAt(p.x,z,p.y)??scale,iso),water=p.effect==='water'&&!p.caught;
  const sandPhase=obstaclePhase(p,'sandUntil',SAND_PAUSE);
  const bathPhase=sandPhase??(p.ghostRolling?(p.elapsed/SAND_PAUSE)%1:null);
  const bath=bathPhase===null?null:RaceDepth.sandPose(bathPhase,SAND_ROLLS,reduced.matches);
  const flaxPhase=obstaclePhase(p,'flaxUntil',flaxPauseFor(TRACK));
  const crush=obstaclePhase(p,'butterflyUntil',BUTTERFLY_PAUSE);
  const t=p.effectTime,drying=water&&t>=WATER_CLIMB_END;
  const swimming=water&&t<WATER_GRIP,climbingOut=water&&!swimming&&!drying;
  const carried=p.effect==='eagle'&&t<predatorSetDownAt('eagle');
  let ring=null;
  if(water){
   const [wx,wy]=sc(p.x,z,0);
   if(iso){
    if(t<WATER_GRIP+.24){
     RaceDepth.ripple(ctx,perspective,p.x,z,t);
     RaceDepth.particles(ctx,perspective,p.x,z,-2,t,{reduced:reduced.matches});
    }
    if(t>=WATER_RING_DROP&&t<WATER_CLIMB_END){
     const drop=clamp((t-WATER_RING_DROP)/(WATER_GRIP-WATER_RING_DROP),0,1),grip=drop*drop;
     const bank=climbingOut?clamp((t-WATER_GRIP)/(WATER_CLIMB_END-WATER_GRIP),0,1):0;
     ring={world:true,x:p.x-(1-grip)*17,y:climbingOut?Math.max(-2.2,p.y+23):2+(1-grip)*Math.min(112,h*.45/scale),r:19,z,alpha:1-clamp((bank-.77)/.23,0,1)};
     RaceDepth.ring(ctx,perspective,ring.x,ring.z,ring.y,ring.r,ring.alpha);
    }
    if(drying)RaceDepth.particles(ctx,perspective,p.x,z,p.y+20,t-WATER_CLIMB_END,{mode:'dry',reduced:reduced.matches});
   }else{
   if(t<WATER_GRIP+.24){
    const q=(t*2.9)%1;
    ctx.save();ctx.globalAlpha=(1-q)*.8;ctx.beginPath();
    ctx.ellipse(wx,wy,(7+25*q)*spriteSize,(3+7*q)*spriteSize,0,0,Math.PI*2);
    ctx.strokeStyle='#e2ffff';ctx.lineWidth=1.6;ctx.stroke();ctx.restore();
    spray(wx,wy,spriteSize,t);
   }
   if(t>=WATER_RING_DROP&&t<WATER_CLIMB_END){
    const drop=clamp((t-WATER_RING_DROP)/(WATER_GRIP-WATER_RING_DROP),0,1);
    const grip=drop*drop;
    const bank=climbingOut?clamp((t-WATER_GRIP)/(WATER_CLIMB_END-WATER_GRIP),0,1):0;
    ring={x:wx-(1-grip)*17*spriteSize,y:climbingOut?y+3*spriteSize:-12+(wy+12)*grip,
     r:Math.max(13,20*spriteSize),flat:isTop?.72:.46,alpha:1-clamp((bank-.77)/.23,0,1)};
    rescueRing(ring.x,ring.y,ring.r,ring.flat,ring.alpha);
   }
   if(drying)spray(x,y-20*spriteSize,spriteSize,t-WATER_CLIMB_END,true);
   }
   const phrase=t<1.17?'help':t<WATER_RING_DROP?'paddle':drying&&t<WATER_CLIMB_END+2.35?'safe':null;
   if(phrase)rescues.push({x,y:y-52*spriteSize,phrase,fall:p.waterFalls});
  }
  if(!p.caught&&!p.hidden&&!(p.effect==='cat'&&t<predatorSetDownAt('cat'))){
   if(underground){if(iso)RaceDepth.blob(ctx,sc,p.x,z,p.y+.6,24,17,.47,'255,208,99');else oval(x,y,23*spriteSize,22*spriteSize,'#ffd77b3f');}
   if(iso&&!underground&&!water){
    RaceDepth.blob(ctx,sc,p.x+4+(bath?.dx??0),z+(bath?.dz??0),surface+(bath?7.4:.8),34,19,carried?.12:.33);
   }
   ctx.save();if(p.ghost)ctx.globalAlpha=.64;
   if(!iso&&drying&&!reduced.matches){
    const pulse=.35+.65*Math.pow(Math.sin((t-WATER_CLIMB_END)*4.5),4);
    const wiggle=Math.sin(t*35)*pulse;
    ctx.translate(x,y);ctx.rotate(wiggle*.18);ctx.translate(-x+wiggle*6*spriteSize,-y);
   }
   const bob=swimming&&!reduced.matches?Math.sin(t*28)*3*spriteSize:0;
   const reaction=carried?'carry':swimming?'paddle':climbingOut?'climb':null;
   if(iso){
    const phase=carried?'carry':swimming?'paddle':climbingOut?'climbOut':drying?'dry':underground?'tunnel':sandPhase!=null||p.ghostRolling?'sand':flaxPhase!=null?'flax':p.climb>=0?'climb':null;
    RaceDepth.hamster(ctx,perspective,climbingOut||swimming&&t>1?{...p,face:-1}:p,z,{
     reduced:reduced.matches,crush,small:p.wheel>=0,phase,ledge:TRACK.ledges[p.climb],amount:sandPhase??flaxPhase??(p.ghostRolling?(p.elapsed/SAND_PAUSE)%1:drying?t-WATER_CLIMB_END:t),rolls:SAND_ROLLS
    });
   }
   else HamsterArt.draw(ctx,{x,y:y+bob+(underground&&!isTop?13*spriteSize:0),groundY:underground?y+13*spriteSize:floorY,
    scale:spriteSize,p:climbingOut||swimming&&t>1?{...p,face:-1}:p,view,reduced:reduced.matches,reaction,flaxPhase,sandPhase,sandRolls:SAND_ROLLS,sandPose:bath,look:crush==null?0:.84+(!reduced.matches?.16*Math.sin(crush*Math.PI):0)});ctx.restore();
  }
  if(crush!=null&&!underground&&!p.hidden)sweethearts.push({x,y,s:spriteSize,progress:crush});
  if(ring){if(ring.world)RaceDepth.ring(ctx,perspective,ring.x,ring.z,ring.y,ring.r,ring.alpha,true);else rescueRing(ring.x,ring.y,ring.r,ring.flat,ring.alpha,true);}
  if(!p.caught&&(p.effect==='eagle'||p.effect==='cat')&&t>=predatorSetDownAt(p.effect))
   rescues.push({x,y:y-52*spriteSize,phrase:p.effect});
  if(sandPhase!=null||p.ghostRolling){
   const phase=sandPhase??(p.elapsed/SAND_PAUSE)%1;
   if(iso)RaceDepth.sandSpray(ctx,perspective,p.x,z,surface+4,phase,SAND_ROLLS,reduced.matches);
   else RaceSandEffect.paint(ctx,{x,y:floorY,scale:spriteSize,progress:phase,reduced:reduced.matches,view});
   if(sandPhase!=null&&phase<1/SAND_ROLLS)
    rescues.push({x,y:y-52*spriteSize,phrase:'sand',fall:p.sandQuote});
  }
  if(group.length>1&&!p.caught&&!p.hidden&&!p.effect){
   const px=x-(p.face<0?-1:1)*27*spriteSize,py=y-(isTop?17:47)*spriteSize;
   oval(px,py,8.5,8.5,colors[i]);ctx.fillStyle='#fff';font(10,800);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(i+1),px,py+.5);ctx.textAlign='left';ctx.textBaseline='alphabetic';
  }

 }
 catArtwork(TRACK,group,sc,lane,scale,view,w,elapsed,perspective);
 for(const bird of birds){
  ctx.save();ctx.globalAlpha=bird.alpha;
  if(iso)RaceDepth.bird(ctx,perspective,{...bird,owl:TRACK.night});
  else (TRACK.night?RaceOwlArt.draw:HamsterArt.drawBird)(ctx,bird);
  ctx.restore();
  if(bird.warning){
   const [wx,wy]=bird.warning,markY=wy-Math.max(13,62*scale),r=Math.max(7,9*scale);
   oval(wx,markY,r,r,'#6d3925');
   font(Math.max(12,15*scale),850);ctx.fillStyle='#ffeca0';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText('!',wx,markY+.5);ctx.textAlign='left';ctx.textBaseline='alphabetic';
  }
 }

 for(const {x,y,s,progress} of sweethearts)RaceFalterArt.hearts(ctx,x+12*s,y-(isTop?11:35)*s,Math.max(.83,s),progress,reduced.matches);
 for(const {x,y,phrase,fall} of rescues)bubble(w,h,x,y,rescueText(phrase,fall));

}
return function render(view,track,level,players,elapsed,echoes=[],cameraOrbit=null){
 const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return;
 const ds=Math.min(2,window.devicePixelRatio||1),w=b.width,h=b.height;
 if(canvas.width!==Math.round(w*ds)||canvas.height!==Math.round(h*ds)){canvas.width=Math.round(w*ds);canvas.height=Math.round(h*ds);}
 ctx.setTransform(ds,0,0,ds,0,0);
 const group=players.map((p,i)=>({p,i}));
 if(group.length===2&&view==='side'){
  for(const [i,p] of group.entries()){const yy=i*h/2;ctx.save();ctx.beginPath();ctx.rect(0,yy,w,h/2);ctx.clip();ctx.translate(0,yy);paintScene(w,h/2,[p],view,track,level,players,elapsed);ctx.restore();}rect(0,h/2-1,w,2,'#fff');
 }else if(group.length===2&&Math.abs(players[0].x-players[1].x)>w/clamp(w/670,.5,1.3)*.65){
  for(const [i,p] of group.entries()){const xx=i*w/2;ctx.save();ctx.beginPath();ctx.rect(xx,0,w/2,h);ctx.clip();ctx.translate(xx,0);paintScene(w/2,h,[p],view,track,level,players,elapsed,[],cameraOrbit);ctx.restore();}rect(w/2-1,0,2,h,'#fff');
 }else paintScene(w,h,group,view,track,level,players,elapsed,echoes,cameraOrbit);
}
}};
