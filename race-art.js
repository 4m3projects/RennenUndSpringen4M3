/* Hand-drawn vector shapes. Coordinates are rooted at the near paws, not at
   the center of the sprite, so the character stays on the terrain in each view. */
const HamsterArt=(()=>{
'use strict';
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const palette={
 Flocke:{outline:'#62381f',deep:'#874423',back:'#bf6c2f',gold:'#eca453',lit:'#ffce7e',cheek:'#fff4d8',shadow:'#e6ab71',ear:'#d78b87',toe:'#d9987d',iris:'#372219'},
 'Pünktchen':{outline:'#332d47',deep:'#413749',back:'#655874',gold:'#95869b',lit:'#bdacbe',cheek:'#fff3df',shadow:'#d8af9e',ear:'#c88594',toe:'#d39795',iris:'#302539'},
 Kiesel:{outline:'#542e29',deep:'#633c32',back:'#a16232',gold:'#cc934f',lit:'#f2c37b',cheek:'#fff0cd',shadow:'#d29874',ear:'#cb8081',toe:'#d09786',iris:'#342120'},
 'Ähre':{field:true,outline:'#392219',deep:'#482b1c',back:'#865029',gold:'#bf7c42',lit:'#e5ac64',cheek:'#fff4db',shadow:'#e8d2ba',ear:'#c98674',toe:'#fff7ed',iris:'#2f2418'}
};
const shape={
 body:new Path2D('M-34,-12 C-39,-18 -37,-28 -32,-35 C-27,-43 -18,-45 -7,-43 C3,-46 11,-44 16,-38 C23,-32 24,-21 18,-12 C13,-5 3,-4 -9,-5 C-18,-4 -30,-5 -34,-12Z'),
 belly:new Path2D('M-32,-16 C-29,-22 -24,-23 -20,-20 C-16,-18 -16,-12 -10,-14 C-4,-23 6,-30 14,-27 C21,-23 22,-15 16,-10 C9,-4 -5,-4 -13,-6 C-19,-4 -29,-6 -32,-16Z'),
 head:new Path2D('M-3,-36 C-4,-48 5,-53 15,-52 C25,-53 34,-47 36,-39 C37,-33 47,-33 48,-28 C48,-23 42,-20 36,-20 C32,-13 21,-13 13,-16 C6,-17 0,-25 -3,-36Z'),
 jaw:new Path2D('M6,-26 C8,-33 15,-31 19,-27 C23,-26 31,-33 40,-31 C44,-31 47,-29 48,-27 C48,-22 41,-20 36,-20 C32,-14 23,-13 16,-16 C11,-17 7,-21 6,-26Z'),
 blaze:new Path2D('M17,-51 C25,-52 35,-46 36,-39 C37,-36 40,-34 43,-33 C38,-33 32,-33 30,-36 C27,-39 27,-44 17,-51Z'),
 ridge:new Path2D('M-30,-35 C-26,-40 -17,-42 -11,-41 Q-17,-39 -20,-35 Q-23,-37 -27,-33Z'),
 ear:new Path2D('M-7,-3 C-10,-9 -5,-15 1,-15 C8,-15 11,-8 8,-2 C5,3 0,5 -4,2Z'),
 innerEar:new Path2D('M-4,-3 C-6,-7 -3,-11 1,-11 C5,-12 7,-8 5,-4 C3,0 0,2 -2,0Z'),
 paw:new Path2D('M-7,-2 C-7,-6 -3,-8 2,-7 C8,-7 13,-3 11,0 C9,3 5,2 1,3 C-3,3 -7,1 -7,-2Z'),
 above:new Path2D('M-37 0 C-37-15 -27-22 -13-22 C1-24 13-21 22-14 C34-13 40-7 44-1 Q46 1 43 4 C37 10 32 13 22 14 C9 21 3 23 -11 22 C-28 22 -37 14 -37 0Z'),

};
const grad=(c,x0,y0,x1,y1,stops)=>{
 const g=c.createLinearGradient(x0,y0,x1,y1);stops.forEach(([at,col])=>g.addColorStop(at,col));return g;
};
function path(c,p,fill,edge,w=1.55){c.fillStyle=fill;c.fill(p);if(edge){c.lineWidth=w;c.lineJoin='round';c.strokeStyle=edge;c.stroke(p);}}
function circle(c,x,y,rx,ry,col,angle=0){c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.fillStyle=col;c.fill();}
function stroke(c,col,w,draw){c.beginPath();draw(c);c.lineCap='round';c.strokeStyle=col;c.lineWidth=w;c.stroke();}
function paw(c,x,y,rot,p,far){
 c.save();c.translate(x,y);c.rotate(rot);
 path(c,shape.paw,far?p.shadow:p.toe,p.outline,1);
 if(!far)stroke(c,'#824e505e',.8,l=>{l.moveTo(6,1);l.quadraticCurveTo(8,-.4,8,-2);l.moveTo(3,2);l.lineTo(5,0);});c.restore();
}
function reachPaw(c,x,y,rot,p,far,reach){
 if(reach>0){
  const shoulder={x:far?12:11,y:far?-15:-20},jointX=(shoulder.x+x)*.5,jointY=y+6;
  for(const [color,width] of [[p.outline,6.7],[far?p.shadow:p.gold,4.7]]){
   stroke(c,color,width,t=>{t.moveTo(shoulder.x,shoulder.y);t.quadraticCurveTo(jointX,jointY,x,y);});
  }
 }
 paw(c,x,y,rot,p,far);
}
function ear(c,x,y,r,p,far){
 c.save();c.translate(x,y);c.rotate(r);
 path(c,shape.ear,far?p.deep:p.gold,p.outline,1.8);
 path(c,shape.innerEar,far?p.back:p.ear);
 if(!far)stroke(c,'#ffe0c275',1,t=>{t.moveTo(-2,-9);t.quadraticCurveTo(4,-11,5,-6)});
 c.restore();
}
function face(c,p,kind,closed,gasp=false,look=0){
 ear(c,25,-49,.25,p,true);
 path(c,shape.head,grad(c,15,-52,17,-16,[[0,p.lit],[.48,p.gold],[1,p.back]]),p.outline,2);
 path(c,shape.jaw,grad(c,32,-32,29,-17,[[0,p.cheek],[1,p.shadow]]));
 // The lighter stripe on Flocke's forehead is also visible without a nameplate.
 if(p.field)circle(c,11,-26,7.2,5.6,p.cheek,-.18);
 if(kind==='Flocke'){path(c,shape.blaze,'#ffe3a7b3');circle(c,27,-44,7,2.4,'#fff6df',.16);}
 ear(c,5,-46,-.38,p,false);
 if(look){
  circle(c,27,-37,6.1,6.7,'#fff6ee');
  eyeHeart(c,28.5,-38,1.1);circle(c,18,-25,6,3,'#ec8e916e',-.12);
 }else if(closed)stroke(c,p.iris,1.7,t=>{t.moveTo(24,-36);t.quadraticCurveTo(28,-33,31,-37)});
 else{
  circle(c,27,-37,5.3,6.1,p.deep,.12);circle(c,28,-37,4.2,5.5,p.iris,.12);
  circle(c,29,-39,1.6,1.6,'#fffdf2');circle(c,26,-35,.75,.75,'#edd4b4');
 }
 circle(c,17,-24,5.4,2.1,'#e998862e',-.12);
 circle(c,45,-29.3,3.8,2.9,'#694340',-.18);
 circle(c,46,-30.3,1.5,.65,'#efaa9c',-.18);
 if(gasp)circle(c,40,-23,3.8,3.5,p.outline);
 else stroke(c,p.outline,1,t=>{t.moveTo(45,-27);t.lineTo(43,-24);t.quadraticCurveTo(40,-22,37,-24);});
 stroke(c,p.outline+'ad',.76,t=>{t.moveTo(40,-26);t.quadraticCurveTo(46,-26,53,-28);t.moveTo(40,-24);t.quadraticCurveTo(48,-23,54,-22);t.moveTo(39,-22);t.quadraticCurveTo(46,-21,50,-18);});
}
function eyeHeart(c,x,y,scale){
 c.save();c.translate(x,y);c.scale(scale,scale);c.beginPath();c.moveTo(0,4.4);
 c.bezierCurveTo(-10,-2,-5.7,-8,0,-3.3);c.bezierCurveTo(5.7,-8,10,-2,0,4.4);
 c.fillStyle='#ad3064';c.fill();circle(c,-2.5,-3,.85,.85,'#ffe9ed');c.restore();
}
function fromAbove(c,p,phase,climb,blink,scramble=false,flax=null,look=0){
 const swing=Math.sin(phase)*(scramble?10:5);
 c.save();
 paw(c,-16+swing,-13,-.24,p,true);paw(c,-17-swing,13,.24,p,true);
 const grab=flax?.lift||0, grip=flax?.grip||0;
 paw(c,11-swing+18*grab,-13-climb*4+4*grip,-.14,p,false);
 paw(c,11+swing+18*grab,13+climb*4-4*grip,.14,p,false);
 circle(c,-29,2,6,3,p.deep);

 path(c,shape.above,grad(c,-15,-24,0,23,[[0,p.lit],[.41,p.gold],[1,p.deep]]),p.outline,2);
 circle(c,-8,-12,16,5.5,p.cheek+'b3',-.04);
 if(flax)c.translate(flax.chew,0);
 circle(c,22,-9,12,6,p.cheek,-.15);circle(c,22,9,12,6,p.cheek,.15);
 ear(c,9,-14,-.3,p,false);ear(c,11,14,2.98,p,false);
 for(const side of [-1,1]){
  if(look){eyeHeart(c,29,side*9,.74);circle(c,24,side*12,4,2,'#ec8e918c');}
  else{
   circle(c,29,side*9,blink?1:3.3,2.3,p.iris);
   if(!blink)circle(c,30,side*9-1,.85,.85,'#fff9e6');
  }
  stroke(c,p.outline+'aa',.85,t=>{t.moveTo(37,side*4);t.lineTo(46,side*11);t.moveTo(37,side*6);t.lineTo(44,side*15);});
 }
 circle(c,43,0,3.4,3.2,'#694340');circle(c,44,-.9,1,.65,'#f4af9d');
 c.restore();
}
function draw(c,{x,y,groundY=y,scale:s=1,p,view='side',reduced=false,reaction=null,flaxPhase=null,sandPhase=null,sandRolls=2,sandPose=null,look=0}){
 const style=palette[p.fur]||palette.Flocke,m=p.motion||0,step=p.step||0;
 const flax=Number.isFinite(flaxPhase)&&typeof RaceFlaxArt!=='undefined'?RaceFlaxArt.pose(flaxPhase,view,reduced):null;
 const climbing=p.climb>=0,dropping=p.drop>=0,carried=reaction==='carry',swimmer=reaction==='paddle',
  scrambling=!reduced&&!!reaction,land=p.land||0,run=p.moving&&!climbing&&!dropping&&!carried&&!flax;
 const beat=scrambling?p.effectTime*(carried?31:swimmer?37:22):step;
 const swing=scrambling?Math.sin(beat)*(swimmer?14:11):run&&!reduced?Math.sin(step)*8:0;
 const hop=run&&!reduced?Math.cos(step*2)*2.1:0;
 const kick=scrambling?Math.cos(beat+.35)*5:0;
 const rolling=sandPhase!=null||!!p.ghostRolling;
 const lap=sandPhase==null?0:clamp(sandPhase,0,1)*sandRolls;
 const local=lap%1,roll=rolling&&!reduced?(sandPose?.roll??(sandPhase==null?p.elapsed*6:(Math.floor(lap)+local*local*(3-2*local))*2*Math.PI)):0;
 const nibble=flax?.chew??(!reduced&&(p.flaxUntil!=null||p.ghostNibble)?Math.sin(p.elapsed*24):0);
 const blink=!run&&p.elapsed%3.8>3.64;
 // Detached shadows stay on the ground during the hop and soften with height.
 const height=Math.max(0,groundY-y);
 if(view!=='top'&&!carried&&!swimmer)circle(c,x,groundY+s*1.6,Math.max(13,27*s-height*.10),3.6*s,'#17282733');
 if(dropping&&land===0&&!reduced&&p.safe&&m>.37)circle(c,x-14*s,y+2,2.1*s,1.4*s,'#f4d28d88');
 c.save();c.translate(x,y+(view==='top'?0:hop));c.scale(s,s);if(p.face<0)c.scale(-1,1);
 if(view==='top'){
  if(sandPose)c.translate(sandPose.dx,-sandPose.dz*.9);
  c.translate(0,-2+(flax?.shift||0));if(flax)c.scale(flax.stretch,1);else c.translate(nibble*1.6,0);if(rolling&&!reduced){c.rotate(Math.sin(roll)*.20);c.scale(1,.38+.62*Math.abs(Math.cos(roll)));}if(climbing)c.rotate(-.08*Math.sin(m*Math.PI));
  if(scrambling)c.rotate(Math.sin(beat*.52)*.13);
  else if(look)c.rotate(-.16*look);
  fromAbove(c,style,scrambling?beat:reduced||!run?0:step,climbing||reaction==='climb'?1:0,blink,scrambling,flax,look);c.restore();return;
 }
 const rot=carried?.21+(scrambling?Math.sin(beat*.63)*.22:0):swimmer?(scrambling?Math.sin(beat*.61)*.12:0):reaction==='climb'?-.43+(scrambling?swing*.009:0):climbing?-.9*Math.pow(Math.sin(Math.PI*m),.7):dropping?(p.safe?.48:.93)*Math.sin(Math.PI*m):0;
 if(!reduced||climbing||dropping||reaction)c.rotate(rot);
 if(rolling&&!reduced){c.translate(sandPose?.dx??0,-24-(sandPose?.rise??Math.abs(Math.sin(roll))*15));c.rotate(roll);c.translate(0,24);}
 if(land&&!reduced){const q=land/.23;c.scale(1+q*.17,1-q*.22);}
 if(climbing&&!reduced){c.translate(4*Math.sin(m*Math.PI),-4*Math.sin(m*Math.PI));}
 if(dropping&&p.safe)c.scale(1.04,.94);
 if(flax){
  const origin=RaceFlaxArt.leanOrigin;
  c.translate(origin.x,origin.y);c.rotate(flax.angle);c.translate(-origin.x,-origin.y);
 }
 if(view==='3d'){c.transform(.96,-.065,.08,.98,0,0);}
 const reach=reaction==='climb'?12+kick:climbing?14*Math.sin(Math.PI*m):0;
 const fore=flax?.lift||0,grip=flax?.grip||0;
 paw(c,-20+swing+(sandPose?.kick??0)*5,-3+kick,swing*.04,style,true);
 reachPaw(c,14-swing+reach+fore*17+grip*6-(sandPose?.kick??0)*5,-4-reach-kick-fore*6,.04-fore*.41,style,true,fore);
 circle(c,-33,-12,6.4,4.5,style.deep,-.72);
 path(c,shape.body,grad(c,-24,-45,-6,-5,[[0,style.lit],[.32,style.gold],[.78,style.back],[1,style.deep]]),style.outline,2);
 path(c,shape.belly,style.field?'#302019':grad(c,-12,-25,-7,-4,[[0,style.cheek],[1,style.shadow]]));
 if(style.field){circle(c,-24,-23,8,4.7,style.cheek,-.36);circle(c,-3,-18,6.6,4.3,style.cheek,.16);}
 path(c,shape.ridge,'#ffe9b680');
 if(p.fur==='Pünktchen')stroke(c,'#494353',3.3,l=>{l.moveTo(-31,-36);l.quadraticCurveTo(-16,-45,1,-42);});
 for(const [a,b] of [[-25,-32],[-28,-27],[-14,-36],[-16,-30],[-24,-12]])stroke(c,'#fff4d85b',.85,l=>{l.moveTo(a,b);l.quadraticCurveTo(a+3,b-1.6,a+6,b-.7);});
 paw(c,-18-swing,-1-kick,-swing*.055,style,false);
 reachPaw(c,13+swing+reach+fore*18+grip*8,-1-reach+kick-fore*5,-.02-swing*.047-fore*.43,style,false,fore);
 c.save();if(look){c.translate(4,-17);c.rotate(-.24*look);c.translate(-4,17);}if(climbing)c.rotate(.10);if(run)c.translate(.08*swing,.55*hop);
 if(flax)c.translate(nibble*.7,nibble*1.35);
 else if(nibble){c.translate(nibble*2,Math.abs(nibble)*1.5);c.rotate(nibble*.04);}
 face(c,style,p.fur,blink,swimmer,look);c.restore();
 if(view==='3d'){circle(c,-14,-36,12,2.4,'#ffe9ba55',-.25);}
 c.restore();
 if(land&&!reduced){
  const d=(1-land/.23)*19;
  for(let i=0;i<5;i++){const dx=(i-2)*d*.53;circle(c,x+dx*s,y-(Math.abs(i-2)*.3+1)*d*.33*s,(2-i%2*.5)*s,(1.6-i%2*.5)*s,'#f5d39988');}
 }
}
// A golden eagle: broad wings with separated primaries, fan tail, heavy
// hooked beak and a golden nape. Geometry is shared by the viewing angles.
const eagle={
 wing:new Path2D('M8,3 C13,-14 10,-28 -1,-45 C-12,-62 -22,-75 -37,-92 Q-44,-96 -42,-86 L-34,-71 L-55,-89 Q-63,-95 -59,-84 L-45,-64 L-67,-76 Q-73,-79 -70,-72 L-52,-56 L-71,-65 Q-76,-67 -75,-61 L-54,-46 L-69,-50 Q-74,-53 -72,-47 L-49,-33 C-35,-19 -23,-15 -15,0Z'),
 coverts:new Path2D('M7,-2 C7,-22 -2,-39 -21,-57 Q-33,-65 -41,-71 Q-43,-61 -36,-54 L-49,-60 Q-47,-49 -38,-43 L-51,-48 Q-47,-36 -37,-30 Q-26,-19 -14,-5Z'),
 shoulder:new Path2D('M3,-4 C5,-20 -7,-36 -17,-44 Q-25,-48 -31,-51 Q-28,-45 -20,-36 L-30,-42 Q-25,-33 -17,-28 L-25,-30 Q-20,-20 -11,-15Z'),
 tail:new Path2D('M-16,-5 L-56,-15 Q-62,-14 -58,-7 L-55,-4 L-63,-4 Q-65,-1 -61,2 L-55,4 L-60,6 Q-61,11 -56,12 Q-35,12 -16,5Z'),
 body:new Path2D('M-48,2 Q-34,-11 -17,-12 Q0,-15 16,-8 Q26,-7 29,3 Q31,13 15,21 C-5,25 -19,16 -32,12Z'),
 dorsal:new Path2D('M-48,1 Q-36,-10 -15,-16 Q1,-20 17,-13 Q27,-9 27,1 Q27,10 12,15 Q-14,21 -46,9Z'),
 head:new Path2D('M8,-5 C4,-12 10,-19 22,-21 Q33,-21 38,-14 L41,-7 L37,3 Q30,12 20,11 L16,8 L9,10 L11,3 L6,5Z'),
 crown:new Path2D('M9,-12 Q17,-22 30,-19 Q22,-17 18,-13 L21,-14 L14,-6 L17,-8 L11,1 L12,-5 L7,-1Z'),
 beak:new Path2D('M31,-12 Q40,-12 46,-8 Q50,-5 47,2 Q45,6 41,7 L43,0 Q37,1 33,-2 L30,-5Z'),
 headTop:new Path2D('M12,-8 Q22,-15 32,-10 Q38,-7 40,-2 Q41,2 35,6 Q29,10 19,8 L12,7Z'),
 beakTop:new Path2D('M34,-6 Q48,-6 48,-1 Q47,4 34,4 L36,1Z')
};
const wingFeathers=[[-28,-55,-43,-78],[-37,-52,-58,-77],[-42,-45,-63,-65],[-43,-39,-63,-54],[-34,-31,-54,-44],[-24,-27,-41,-35]];
const edgeEagle='#291c22';
function eagleWing(c,span,sweep,back,lit){
 c.save();c.transform(1,0,sweep,span,0,0);
 const shade=back?['#624834','#342734','#2b1f26']:['#876142','#655040','#422d32'];
 path(c,eagle.wing,grad(c,6,-3,-47,-80,[[0,shade[0]],[.50,shade[1]],[1,shade[2]]]),edgeEagle,1.65);
 path(c,eagle.coverts,grad(c,5,-4,-27,-66,[[0,back?'#78563e':'#ac7a4d'],[1,back?'#473430':'#654839']]));
 if(!back||lit)path(c,eagle.shoulder,back?'#ad80524d':'#d7a67282');
 stroke(c,back?'#bd936845':'#e4bc8380',1.25,t=>{
  for(const [x,y,a,b] of wingFeathers){t.moveTo(x,y);t.quadraticCurveTo(x-3,y-9,a,b);}
 });
 c.restore();
}
function eagleTalons(c,side,grip){
 c.save();c.translate(-8+(side===1?10:0),side===1?14:11);c.rotate(side===1?-.10:.12);
 const colors=['#4f2e21','#de963b'];
 for(const [index,color] of colors.entries())stroke(c,color,index?2.45:4.7,t=>{
  t.moveTo(0,0);t.lineTo(3,8);t.quadraticCurveTo(2,12,9,13);
  t.moveTo(3,9);t.quadraticCurveTo(11,8,grip?14:17,grip?14:11);
  t.moveTo(3,9);t.quadraticCurveTo(7,11,grip?7:13,grip?17:15);
 });
 stroke(c,'#37302f',1.8,t=>{t.moveTo(8,13);t.quadraticCurveTo(12,13,10,16);t.moveTo(grip?14:17,grip?14:11);t.lineTo(grip?12:16,grip?17:14);});
 c.restore();
}
function drawCat(c,{x,y,scale:s,face,style,view,time,reduced}){
 const top=view==='top',stretch=style==='jump',low=style==='crouch',walk=style==='stalk'||style==='carry';
 const beat=reduced||!walk?0:Math.sin(time*16),coat='#ad7755',cream='#eed6aa',ink='#543a36';
 c.save();c.translate(x,y);c.scale(s*face,s);
 if(view==='3d')c.transform(.96,-.065,.10,.9,0,0);
 if(!top)circle(c,0,3,44,5,'#30201e38');
 stroke(c,ink,9,p=>{p.moveTo(-33,top?-5:low?-19:-27);p.bezierCurveTo(-52,-16,-64,top?-29:-48,-59,-46+beat*2)});
 stroke(c,coat,6,p=>{p.moveTo(-33,top?-5:low?-19:-27);p.bezierCurveTo(-52,-16,-64,top?-29:-48,-59,-46+beat*2)});
 if(top){
  for(const k of [-1,1])for(const a of [-20,20])circle(c,a+beat*5*k,k*17,13,5,ink);
  circle(c,-7,0,38,19,ink);circle(c,-7,0,36,17,coat);
 }else{
  const bodyY=low?-21:stretch?-19:-29;
  for(const [x0,sign] of [[-25,1],[19,-1],[-29,-1],[24,1]]){
   const dx=stretch?sign*17:beat*8*sign,endY=stretch?-6:-1;
   stroke(c,ink,8,p=>{p.moveTo(x0,bodyY+5);p.lineTo(x0+dx,endY);});
   circle(c,x0+dx+3,endY,8,4,cream);
  }
  circle(c,-9,bodyY,stretch?45:37,low?13:15,ink);
  circle(c,-9,bodyY,stretch?43:35,low?11:13,coat);
  circle(c,11,bodyY+9,13,6,'#e5bf8d',-.3);
 }
 const hy=top?0:low?-22:stretch?-25:-33;
 for(const d of [-1,1]){
  const ex=top?23:27+d*8,ey=hy+(top?d*12:-12);
  c.beginPath();c.moveTo(ex-6,ey);c.lineTo(ex-3,ey-12);c.lineTo(ex+8,ey+1);c.closePath();
  c.fillStyle=ink;c.fill();c.fillStyle='#d99585';
  c.beginPath();c.moveTo(ex-2,ey);c.lineTo(ex-2,ey-8);c.lineTo(ex+5,ey);c.closePath();c.fill();
 }
 circle(c,28,hy,18,14,ink);circle(c,29,hy,16,12,coat);
 circle(c,38,hy+5,8,5.5,cream);circle(c,44,hy+4,3.8,2.4,'#65383b');
 circle(c,35,hy-2,3.4,2.8,'#ecdb84');circle(c,35.6,hy-2,.85,2.2,ink);
 if(top){circle(c,35,hy+8,3.4,2.8,'#ecdb84');circle(c,35.6,hy+8,.85,2.2,ink);}
 stroke(c,ink,.9,p=>{p.moveTo(40,hy+7);p.lineTo(52,hy+4);p.moveTo(40,hy+8);p.lineTo(51,hy+11)});
 for(const dx of [-19,-8,3])stroke(c,'#714c40',2,p=>{const base=top?-13:hy-11;p.moveTo(dx,base);p.quadraticCurveTo(dx+5,base+5,dx+2,base+9)});
 c.restore();
}
function drawBird(c,{x,y,scale:s=1,time=0,direction=1,bank=0,dive=0,carrying=false,view='side',reduced=false}){
 const top=view==='top',iso=view==='3d',turn=clamp(bank,0,1),q=clamp(dive,0,1);
 // One strong downstroke, a softer upstroke and a glide. The near and far
 // wing don't merely spin the body: each folds around a separate shoulder.
 const cycle=reduced?0:carrying?Math.sin(time*16):Math.sin(time*10.1);
 const coast=carrying||reduced?1:.35+.65*Math.pow(Math.max(0,Math.sin(time*1.9)),2);
 const beat=cycle*coast,tuck=Math.sin(Math.PI*q)*.54;
 const tilt=carrying?-.20:Math.sin(Math.PI*q)*.44;
 c.save();c.translate(x,y);c.scale((direction<0?-1:1)*s,s);c.rotate((top?.21:.11)*turn+(top?0:tilt));
 if(iso)c.transform(.96,-.065,.10,.95,0,0);
 c.scale(1-.17*turn,1);
 path(c,eagle.tail,grad(c,-39,-13,-36,13,[[0,'#cc9f67'],[.46,'#997653'],[1,'#533a33']]),edgeEagle,1.6);
 stroke(c,'#392c33a0',1.15,t=>{t.moveTo(-54,-8);t.lineTo(-27,-2);t.moveTo(-60,0);t.lineTo(-29,2);t.moveTo(-54,8);t.lineTo(-28,5);});
 if(top){
  const reach=1-tuck-.22*Math.max(0,beat);
  eagleWing(c,-Math.max(.34,reach-turn*.22),.06+tuck*.38,true,true);
  eagleWing(c,Math.max(.34,reach+turn*.12),.06+tuck*.44,false,true);
  path(c,eagle.dorsal,grad(c,10,-16,-16,10,[[0,'#b58953'],[.55,'#735140'],[1,'#523737']]),edgeEagle,1.8);
  path(c,eagle.headTop,grad(c,27,-10,28,8,[[0,'#d7a460'],[.5,'#b88048'],[1,'#69473c']]),edgeEagle,1.45);
  path(c,eagle.beakTop,'#e9af4c','#5a3826',1.25);
  circle(c,31,-6,1.54,1.25,'#271b23');circle(c,31,5,1.54,1.25,'#271b23');
  if(carrying||q>.83){
   // A narrow accent on each clenched claw rather than a second head shape.
   stroke(c,'#e0a149',2,t=>{t.moveTo(-4,-11);t.lineTo(1,-14);t.moveTo(-4,11);t.lineTo(1,14);});
  }
 }else{
  c.save();c.translate(-4,-5);
  eagleWing(c,.56-tuck*.45+beat*.29,.38+tuck*.30,true,false);c.restore();
  if(carrying||q>.74)eagleTalons(c,-1,carrying);
  path(c,eagle.body,grad(c,3,-15,-4,23,[[0,'#ae8051'],[.36,'#876044'],[1,'#694439']]),edgeEagle,1.8);
  stroke(c,'#e6b47a85',1.25,t=>{t.moveTo(-22,7);t.quadraticCurveTo(-9,12,5,10);t.moveTo(-20,11);t.quadraticCurveTo(-7,16,7,13);});
  c.save();c.translate(-9,0);
  eagleWing(c,-.37+tuck*.23+beat*.36,.24+tuck*.52,false,true);c.restore();
  if(carrying||q>.73)eagleTalons(c,1,carrying);
  path(c,eagle.head,grad(c,24,-19,21,10,[[0,'#d7a763'],[.48,'#bb8350'],[1,'#92613e']]),edgeEagle,1.65);
  path(c,eagle.crown,'#f3c380');path(c,eagle.beak,grad(c,45,-11,42,6,[[0,'#ffe091'],[.48,'#edac42'],[1,'#a9642a']]),'#5c3c28',1.45);
  circle(c,31,-11,2.4,2.05,'#ffe498',.15);circle(c,31.7,-11,1.3,1.15,'#201820');
  stroke(c,'#694732',1.15,t=>{t.moveTo(27,-14);t.quadraticCurveTo(30,-15,34,-13);t.moveTo(37,-6);t.lineTo(41,-6);});
 }
 c.restore();
}

function portrait(c,p){
 const {width:w,height:h}=c.canvas;
 const setting=p.fur==='Ähre'?['#fbeac4','#e5be79','#9d742c',1.42]:
  p.fur==='Kiesel'?['#ffefcc','#e2c29c','#b28243',1.37]:
  p.fur==='Pünktchen'?['#f0eef9','#c9c4dc','#857994',1.31]:
  ['#fff0d3','#e8c99e','#b68545',1.19];
 c.save();c.scale(w/200,h/100);
 c.fillStyle=grad(c,0,0,150,110,[[0,setting[0]],[1,setting[1]]]);c.fillRect(0,0,200,100);
 circle(c,132,34,41,33,'#fff9e64c',-.29);
 c.beginPath();c.moveTo(0,84);c.quadraticCurveTo(49,70,100,82);c.quadraticCurveTo(154,93,200,75);c.lineTo(200,100);c.lineTo(0,100);c.fillStyle='#77522c23';c.fill();
 for(const [x,y,sz] of [[15,88,1.1],[30,93,.7],[168,85,1.4],[185,92,.88]]){
  stroke(c,setting[2]+'a8',1.25,l=>{l.moveTo(x,y);l.quadraticCurveTo(x-3*sz,y-13*sz,x+1,y-20*sz);l.moveTo(x,y-5*sz);l.quadraticCurveTo(x+2*sz,y-10*sz,x+7*sz,y-11*sz);});
 }
 draw(c,{x:91,y:91,groundY:91,scale:setting[3],p,reduced:true});
 c.restore();
}
return {draw,drawBird,drawCat,portrait};
})();
