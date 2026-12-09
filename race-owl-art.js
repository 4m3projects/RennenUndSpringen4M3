/* Vector owl for night patrols. Uses the same screen-space shoulder and
   contact point as the eagle; it never changes the runner or the route. */
const RaceOwlArt=(()=>{
 'use strict';
 const ink='#30212d',dusk='#554450',wingLight='#ad816c',wingDark='#635064',warm='#b48465',cream='#ead0aa';
 const tau=Math.PI*2;
 const clamp=n=>Math.max(0,Math.min(1,n));
 const tail=new Path2D('M-16,-8 Q-30,-6 -42,-12 Q-49,-11 -46,-6 L-42,-3 Q-50,-1 -46,4 L-39,6 Q-43,12 -36,12 Q-23,9 -14,6Z');
 const wing=new Path2D('M7,-2 C7,-20 -4,-38 -21,-52 C-31,-62 -45,-69 -54,-64 Q-57,-60 -49,-53 Q-63,-53 -62,-47 Q-60,-43 -51,-40 Q-63,-38 -57,-32 Q-54,-28 -43,-28 Q-50,-22 -42,-19 Q-36,-16 -29,-17 Q-33,-10 -27,-8 Q-17,-2 7,3Z');
 const cover=new Path2D('M4,-5 C0,-22 -11,-37 -29,-50 Q-39,-57 -50,-59 Q-42,-48 -31,-43 Q-38,-43 -42,-44 Q-37,-36 -26,-34 Q-31,-32 -34,-33 Q-28,-25 -18,-24 Q-24,-20 -23,-20 Q-17,-11 4,-5Z');
 const body=new Path2D('M-32,-4 C-30,-17 -12,-24 5,-20 C21,-17 27,-6 26,8 C27,23 11,29 -8,24 C-21,22 -31,13 -32,-4Z');
 const dorsal=new Path2D('M-34,0 C-35,-9 -22,-17 -7,-19 C9,-21 27,-14 29,-2 C32,11 13,20 -7,20 C-24,18 -34,11 -34,0Z');
 const sideHead=new Path2D('M-12,-12 Q-15,-22 -15,-31 Q-7,-31 0,-24 Q12,-30 21,-24 Q26,-29 34,-29 L32,-19 Q41,-12 38,0 Q35,11 22,14 Q7,17 -5,10 Q-14,4 -12,-12Z');
 const topHead=new Path2D('M5,-13 Q13,-23 23,-19 Q27,-23 34,-23 L32,-16 Q41,-11 40,0 Q40,10 32,15 L34,22 Q27,22 23,18 Q12,20 5,13 Q-1,4 5,-13Z');
 const sideBeak=new Path2D('M27,-3 Q34,-2 35,3 Q34,7 30,10 L29,5 Q24,3 27,-3Z');
 const topBeak=new Path2D('M37,-4 Q45,-4 45,0 Q43,4 37,4 Q39,0 37,-4Z');
 function path(c,p,fill,edge=ink,width=1.65){
  c.fillStyle=fill;c.fill(p);
  if(edge){c.strokeStyle=edge;c.lineJoin='round';c.lineWidth=width;c.stroke(p);}
 }
 function gradient(c,x1,y1,x2,y2,colors){
  const g=c.createLinearGradient(x1,y1,x2,y2);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
 }
 function oval(c,x,y,rx,ry,fill,stroke=null,angle=0){
  c.beginPath();c.ellipse(x,y,rx,ry,angle,0,tau);c.fillStyle=fill;c.fill();
  if(stroke){c.lineWidth=1.35;c.strokeStyle=stroke;c.stroke();}
 }
 function line(c,color,width,paint){
  c.beginPath();paint(c);c.lineCap='round';c.strokeStyle=color;c.lineWidth=width;c.stroke();
 }
 function drawWing(c,{x=0,y=0,span=1,sweep=0,near=true}){
  c.save();c.translate(x,y);c.transform(1,0,sweep,span,0,0);
  path(c,wing,gradient(c,-5,-5,-58,-64,near?[warm,wingDark,dusk]:[dusk,wingDark,'#3f364c']));
  path(c,cover,gradient(c,-8,-10,-48,-58,near?[cream,wingLight,'#987066']:['#a37f71','#8b6e72',wingDark]),null);
  line(c,near?'#f4d0a589':'#e0c3a366',2,p=>{
   p.moveTo(-46,-55);p.quadraticCurveTo(-40,-56,-35,-53);p.moveTo(-48,-45);p.quadraticCurveTo(-41,-46,-34,-43);
   p.moveTo(-46,-35);p.quadraticCurveTo(-38,-37,-31,-33);p.moveTo(-37,-25);p.quadraticCurveTo(-29,-28,-23,-24);
  });
  line(c,'#34273780',1.25,p=>{
   p.moveTo(-49,-53);p.quadraticCurveTo(-34,-55,-22,-48);p.moveTo(-51,-40);p.quadraticCurveTo(-38,-43,-22,-37);
   p.moveTo(-43,-28);p.quadraticCurveTo(-31,-31,-16,-25);p.moveTo(-29,-17);p.quadraticCurveTo(-23,-19,-13,-15);
  });
  c.restore();
 }
 function eye(c,x,y,r){
  oval(c,x,y,r,r*1.04,'#ffb84c',ink);
  oval(c,x+.6,y+.1,r*.48,r*.66,'#211b25');
  oval(c,x+1.25,y-r*.32,r*.22,r*.21,'#fff6d7');
 }
 function talon(c,x,y,clenched){
  const shape=p=>{
   p.moveTo(x,y);p.quadraticCurveTo(x+2,y+5,x+4,y+9);
   p.moveTo(x+4,y+8);p.quadraticCurveTo(x+9,y+7,x+(clenched?11:14),y+(clenched?10:12));
   p.moveTo(x+4,y+9);p.quadraticCurveTo(x+6,y+11,x+9,y+12);
  };
  line(c,ink,3.8,shape);line(c,'#d7a268',2.2,shape);
 }
 function draw(c,{x,y,scale:s=1,time=0,direction=1,bank=0,dive=0,carrying=false,view='side',reduced=false}){
  const top=view==='top',q=clamp(dive),turn=clamp(bank);
  const phase=reduced?0:Math.sin(time*(carrying?13.5:8.8));
  const beat=phase*(carrying?1:.63+.37*Math.max(0,Math.sin(time*1.6)));
  const fold=Math.sin(q*Math.PI)*.34,lean=carrying?-.13:Math.sin(q*Math.PI)*.30;
  c.save();c.translate(x,y);c.scale((direction<0?-1:1)*s,s);c.rotate((top?.20:.12)*turn+(top?0:lean));
  if(view==='3d')c.transform(.97,-.06,.08,.95,0,0);
  c.scale(1-turn*.14,1);
  path(c,tail,gradient(c,-38,-9,-18,8,['#8d6980',wingDark,dusk]));
  line(c,'#dfb894bc',1.55,p=>{p.moveTo(-43,-5);p.lineTo(-32,-2);p.moveTo(-42,2);p.lineTo(-31,5);});
  if(top){
   const extend=(carrying?.86:1)-fold-.19*Math.max(0,beat);
   drawWing(c,{span:-Math.max(.38,extend-.19*turn),sweep:.10+fold*.36,near:false});
   drawWing(c,{span:Math.max(.38,extend+.13*turn),sweep:.10+fold*.37});
   path(c,dorsal,gradient(c,-13,-13,15,12,[wingLight,wingDark,dusk]));
   path(c,topHead,gradient(c,25,-20,35,20,['#b28974',warm,'#745461']));
   oval(c,27,-7,11,8,cream,'#7f5a60',.16);oval(c,27,7,11,8,cream,'#7f5a60',-.16);
   eye(c,31,-6,4.45);eye(c,31,6,4.45);
   path(c,topBeak,'#dda96a',ink,1.3);
   if(carrying||q>.81){
    line(c,'#f1bd76',2.25,p=>{
     for(const side of [-1,1]){
      p.moveTo(-1,side*9);p.quadraticCurveTo(3,side*12,7,side*(carrying?10:14));
     }
    });
   }
  }else{
   drawWing(c,{x:-5,y:-7,span:.66-fold*.6+beat*.31,sweep:.37+fold*.45,near:false});
   if(carrying||q>.74)talon(c,-7,12,carrying);
   path(c,body,gradient(c,-12,-15,-9,24,[wingLight,wingDark,dusk]));
   oval(c,2,11,20,12,'#d7ab86',null,-.04);
   line(c,'#694951b2',1.35,p=>{
    p.moveTo(-9,8);p.quadraticCurveTo(-6,11,-3,8);p.moveTo(2,8);p.quadraticCurveTo(5,11,8,8);
    p.moveTo(-4,15);p.quadraticCurveTo(-1,18,2,15);p.moveTo(8,15);p.quadraticCurveTo(11,18,14,15);
   });
   drawWing(c,{x:-8,y:-1,span:Math.min(-.16,-.44+fold*.36+beat*.40),sweep:.21+fold*.47});
   if(carrying||q>.74)talon(c,1,16,carrying);
   path(c,sideHead,gradient(c,8,-25,19,10,[wingLight,warm,'#8e655c']));
   oval(c,10,-8,12,13,'#d5af95','#79545a',-.20);
   oval(c,24,-8,13,14,cream,'#79545a',.19);
   eye(c,12,-10,5.25);eye(c,25,-10,6.65);
   path(c,sideBeak,'#e7b77d',ink,1.35);
  }
  c.restore();
 }
 return Object.freeze({draw});
})();
