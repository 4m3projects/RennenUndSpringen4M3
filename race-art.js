/* Hand-drawn vector shapes. Coordinates are rooted at the near paws, not at
   the center of the sprite, so the character stays on the terrain in each view. */
const HamsterArt=(()=>{
'use strict';
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const palette={
 Flocke:{outline:'#62381f',deep:'#874423',back:'#bf6c2f',gold:'#eca453',lit:'#ffce7e',cheek:'#fff4d8',shadow:'#e6ab71',ear:'#d78b87',toe:'#d9987d',iris:'#372219'},
 'Pünktchen':{outline:'#332d47',deep:'#413749',back:'#655874',gold:'#95869b',lit:'#bdacbe',cheek:'#fff3df',shadow:'#d8af9e',ear:'#c88594',toe:'#d39795',iris:'#302539'},
 Kiesel:{outline:'#542e29',deep:'#633c32',back:'#81554a',gold:'#ae7b65',lit:'#d8a583',cheek:'#fff0cd',shadow:'#d29874',ear:'#cb8081',toe:'#d09786',iris:'#342120'}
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
 bird:new Path2D('M-46,-5 C-34,-1 -22,-5 -7,3 L-3,0 Q-1,-5 5,-4 L12,-2 L16,1 L11,4 Q9,8 3,10 L-9,11 L-17,16 L-14,6 C-25,10 -38,8 -46,-5Z')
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
function ear(c,x,y,r,p,far){
 c.save();c.translate(x,y);c.rotate(r);
 path(c,shape.ear,far?p.deep:p.gold,p.outline,1.8);
 path(c,shape.innerEar,far?p.back:p.ear);
 if(!far)stroke(c,'#ffe0c275',1,t=>{t.moveTo(-2,-9);t.quadraticCurveTo(4,-11,5,-6)});
 c.restore();
}
function face(c,p,kind,closed){
 ear(c,25,-49,.25,p,true);
 path(c,shape.head,grad(c,15,-52,17,-16,[[0,p.lit],[.48,p.gold],[1,p.back]]),p.outline,2);
 path(c,shape.jaw,grad(c,32,-32,29,-17,[[0,p.cheek],[1,p.shadow]]));
 // The lighter stripe on Bobby's forehead is also visible without a nameplate.
 if(kind==='Flocke')path(c,shape.blaze,'#ffe3a7b3');
 ear(c,5,-46,-.38,p,false);
 if(closed)stroke(c,p.iris,1.7,t=>{t.moveTo(24,-36);t.quadraticCurveTo(28,-33,31,-37)});
 else{
  circle(c,27,-37,5.3,6.1,p.deep,.12);circle(c,28,-37,4.2,5.5,p.iris,.12);
  circle(c,29,-39,1.6,1.6,'#fffdf2');circle(c,26,-35,.75,.75,'#edd4b4');
 }
 circle(c,17,-24,5.4,2.1,'#e998862e',-.12);
 circle(c,45,-29.3,3.8,2.9,'#694340',-.18);
 circle(c,46,-30.3,1.5,.65,'#efaa9c',-.18);
 stroke(c,p.outline,1,t=>{t.moveTo(45,-27);t.lineTo(43,-24);t.quadraticCurveTo(40,-22,37,-24);});
 stroke(c,p.outline+'ad',.76,t=>{t.moveTo(40,-26);t.quadraticCurveTo(46,-26,53,-28);t.moveTo(40,-24);t.quadraticCurveTo(48,-23,54,-22);t.moveTo(39,-22);t.quadraticCurveTo(46,-21,50,-18);});
}
function fromAbove(c,p,phase,climb,blink){
 const swing=Math.sin(phase)*5;
 c.save();
 paw(c,-16+swing,-13,-.24,p,true);paw(c,-17-swing,13,.24,p,true);
 paw(c,11-swing,-13-climb*4,-.14,p,false);paw(c,11+swing,13+climb*4,.14,p,false);
 circle(c,-29,2,6,3,p.deep);

 path(c,shape.above,grad(c,-15,-24,0,23,[[0,p.lit],[.41,p.gold],[1,p.deep]]),p.outline,2);
 circle(c,-8,-12,16,5.5,p.cheek+'b3',-.04);
 circle(c,22,-9,12,6,p.cheek,-.15);circle(c,22,9,12,6,p.cheek,.15);
 ear(c,9,-14,-.3,p,false);ear(c,11,14,2.98,p,false);
 for(const side of [-1,1]){
  circle(c,29,side*9,blink?1:3.3,2.3,p.iris);
  if(!blink)circle(c,30,side*9-1,.85,.85,'#fff9e6');
  stroke(c,p.outline+'aa',.85,t=>{t.moveTo(37,side*4);t.lineTo(46,side*11);t.moveTo(37,side*6);t.lineTo(44,side*15);});
 }
 circle(c,43,0,3.4,3.2,'#694340');circle(c,44,-.9,1,.65,'#f4af9d');
 c.restore();
}
function draw(c,{x,y,groundY=y,scale:s=1,p,view='side',reduced=false}){
 const style=palette[p.fur]||palette.Flocke,m=p.motion||0,step=p.step||0;
 const climbing=p.climb>=0,dropping=p.drop>=0,land=p.land||0,run=p.moving&&!climbing&&!dropping;
 const swing=run&&!reduced?Math.sin(step)*8:0, hop=run&&!reduced?Math.cos(step*2)*2.1:0;
 const blink=!run&&p.elapsed%3.8>3.64;
 // Detached shadows stay on the ground during the hop and soften with height.
 const height=Math.max(0,groundY-y);
 if(view!=='top')circle(c,x,groundY+s*1.6,Math.max(13,27*s-height*.10),3.6*s,'#17282733');
 if(dropping&&land===0&&!reduced&&p.safe&&m>.37)circle(c,x-14*s,y+2,2.1*s,1.4*s,'#f4d28d88');
 c.save();c.translate(x,y+(view==='top'?0:hop));c.scale(s,s);if(p.face<0)c.scale(-1,1);
 if(view==='top'){
  c.translate(0,-2); if(climbing)c.rotate(-.08*Math.sin(m*Math.PI));
  fromAbove(c,style,reduced||!run?0:step,climbing?1:0,blink);c.restore();return;
 }
 const rot=climbing?-.9*Math.pow(Math.sin(Math.PI*m),.7):dropping?(p.safe?.48:.93)*Math.sin(Math.PI*m):0;
 if(!reduced||climbing||dropping)c.rotate(rot);
 if(land&&!reduced){const q=land/.23;c.scale(1+q*.17,1-q*.22);}
 if(climbing&&!reduced){c.translate(4*Math.sin(m*Math.PI),-4*Math.sin(m*Math.PI));}
 if(dropping&&p.safe)c.scale(1.04,.94);
 if(view==='3d'){c.transform(.96,-.065,.08,.98,0,0);}
 const reach=climbing?14*Math.sin(Math.PI*m):0;
 paw(c,-20+swing,-3,swing*.026,style,true);paw(c,14-swing+reach,-4-reach,0.04,style,true);
 circle(c,-33,-12,6.4,4.5,style.deep,-.72);
 path(c,shape.body,grad(c,-24,-45,-6,-5,[[0,style.lit],[.32,style.gold],[.78,style.back],[1,style.deep]]),style.outline,2);
 path(c,shape.belly,grad(c,-12,-25,-7,-4,[[0,style.cheek],[1,style.shadow]]));
 path(c,shape.ridge,'#ffe9b680');
 for(const [a,b] of [[-25,-32],[-28,-27],[-14,-36],[-16,-30],[-24,-12]])stroke(c,'#fff4d85b',.85,l=>{l.moveTo(a,b);l.quadraticCurveTo(a+3,b-1.6,a+6,b-.7);});
 paw(c,-18-swing,-1,-swing*.045,style,false);
 paw(c,13+swing+reach,-1-reach,-.02-swing*.033,style,false);
 c.save();if(climbing)c.rotate(.10);if(run)c.translate(.08*swing,.55*hop);
 face(c,style,p.fur,blink);c.restore();
 if(view==='3d'){circle(c,-14,-36,12,2.4,'#ffe9ba55',-.25);}
 c.restore();
 if(land&&!reduced){
  const d=(1-land/.23)*19;
  for(let i=0;i<5;i++){const dx=(i-2)*d*.53;circle(c,x+dx*s,y-(Math.abs(i-2)*.3+1)*d*.33*s,(2-i%2*.5)*s,(1.6-i%2*.5)*s,'#f5d39988');}
 }
}
function drawBird(c,x,y,s,phase,reduced){
 c.save();c.translate(x,y);c.scale(s,s);if(!reduced)c.rotate(.21*Math.sin((phase-6)*4));
 path(c,shape.bird,'#49362f','#2b2626',1.45);
 stroke(c,'#876e58',1.1,t=>{t.moveTo(-32,3);t.quadraticCurveTo(-16,1,-7,7);});
 circle(c,7,0,1.2,1.2,'#ffe28a');
 c.restore();
}
return {draw,drawBird};
})();
