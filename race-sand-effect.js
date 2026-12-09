/* A small, deterministic sand spray for the two rolls in a sand bath.
   This painter never affects the race clock, controls or collisions. */
const RaceSandEffect=(()=>{
 'use strict';
 const BURSTS=[.025,.17,.33,.525,.67,.82];
 const EARTH=['#a45c22','#bb782e','#d28e3e','#f2ca78'];
 const EDGE='#58381e';
 const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
 const mix=(a,b,t)=>a+(b-a)*t;
 function variation(n){
  const k=Math.imul(n+43,0x45d9f3b)>>>0;
  return ((k^(k>>>13))>>>0)/4294967295;
 }
 function oval(c,x,y,rx,ry,col){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=col;c.fill();
 }
 function grain(c,x,y,r,angle,col,s){
  c.save();
  c.translate(x,y);
  c.rotate(angle);
  // Keep the irregular silhouette and dark contour even on the pale bath.
  c.beginPath();c.moveTo(-1.16*r,-.12*r);
  c.quadraticCurveTo(-.92*r,-.91*r,.04*r,-.9*r);
  c.lineTo(.96*r,-.54*r);c.quadraticCurveTo(1.48*r,-.31*r,.98*r,.46*r);
  c.lineTo(.32*r,.85*r);c.quadraticCurveTo(-.85*r,1.08*r,-1.16*r,-.12*r);
  c.closePath();
  c.fillStyle=col;c.fill();
  c.strokeStyle=EDGE;c.lineWidth=Math.max(.85,.96*s);c.stroke();
  if(r>1.8*s)oval(c,-.2*r,-.38*r,.33*r,.12*r,'#fff0c1');
  c.restore();
 }
 function paintReduced(c,x,y,s,t,view,inherited){
  const local=(t%0.5)*2;
  const rounded=Math.sin(local*Math.PI);
  const height=view==='top'?11:16;
  c.globalAlpha=inherited*(.18+.58*rounded);
  // A static cluster with a soft phase envelope, not a series of jumps.
  for(const sign of [-1,1]){
   for(let j=0;j<4;j++){
    const dx=sign*(21+j*6.8)*s,dy=(-height-(j%2)*6+j*1.7)*s;
    grain(c,x+dx,y+dy,(1.62+(j%3)*.36)*s,sign*.55,EARTH[j],s);
   }
  }
 }
 function paint(ctx,{x,y,scale,progress,reduced=false,view='side'}){
  if(![x,y,scale,progress].every(Number.isFinite)||scale<=0||progress<=0||progress>=1)return;
  const c=ctx,s=clamp(scale,.58,1.8),top=view==='top',iso=view==='3d';
  const inherited=c.globalAlpha*Math.min(1,progress*10,(1-progress)*9);
  c.save();
  try{
   if(reduced){paintReduced(c,x,y,s,progress,view,inherited);return;}
   const dustHeight=top?0.68:iso?0.87:1;
   for(let burst=0;burst<BURSTS.length;burst++){
    const age=progress-BURSTS[burst];
    const duration=.24+(burst%3)*.016;
    if(age<=0||age>=duration)continue;
    const u=age/duration,fade=Math.min(1,u*7)*(1-Math.pow(u,2.1));
    const bias=burst%2===0?1:-1; // kicks alternate with the rolling feet
    for(const sign of [-1,1]){
     const stronger=sign===bias;
     c.globalAlpha=inherited*fade*(stronger?.23:.14);
     oval(c,x+sign*(18+22*u)*s,y-(4+6*u)*s,(5+11*u)*s,(3+4*u)*s,'#bf884b');
     c.globalAlpha=inherited*fade*.12;
     oval(c,x+sign*(24+23*u)*s,y-(10+8*u)*s,(4+7*u)*s,(3+4*u)*s,'#dda858');
     for(let j=0;j<7;j++){
      const seed=1+burst*23+j*7+(sign>0?5:0);
      const a=variation(seed),b=variation(seed+71),f=variation(seed+107);
      const reach=mix(stronger?38:29,stronger?78:56,a);
      const lift=mix(13,40,b)*dustHeight;
      // Ballistic outward movement with the landing following the
      // visual depth of this camera; actual ground contact is unchanged.
      const px=x+sign*(mix(7,15,f)+reach*(.72*u+.28*u*u))*s;
      const py=y+((f-.52)*(top?21:iso?10:4)*u-4-4*lift*u*(1-u))*s;
      const r=mix(1.15,2.45,b)*(1-u*.24)*s;
      c.globalAlpha=inherited*fade*(stronger?.99:.86);
      grain(c,px,py,r,sign*(u*2.35+f-.28),EARTH[(j+burst+(sign>0?1:0))%EARTH.length],s);
     }
    }
   }
  }finally{c.restore();}
 }
 return Object.freeze({paint});
})();
