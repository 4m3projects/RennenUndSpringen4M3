/* Flax capsule silhouettes and shared mouth/reach choreography for the race. */
const RaceFlaxArt=(()=>{
'use strict';
const clamp=v=>Math.min(1,Math.max(0,v));
const ease=v=>{v=clamp(v);return v*v*(3-2*v);};
const lerp=(a,b,t)=>a+(b-a)*t;
const leanOrigin={x:-19,y:-2};
function pose(phase,view='side',reduced=false){
 if(!Number.isFinite(phase))return null;
 const t=clamp(phase),reach=ease(t/.37),pull=ease((t-.36)/.23),easeOff=ease((t-.87)/.13);
 const lift=reach*(1-easeOff),grip=pull*(1-easeOff);
 const chew=reduced?0:Math.sin((t-.57)*53)*ease((t-.56)/.07)*(1-ease((t-.82)/.08));
 const angle=-lift*(.94-.19*pull);
 if(view==='top'){
  const shift=-4*lift,stretch=1+.088*lift;
  return {lift,grip,chew,angle:0,shift,stretch,mouth:{x:(43+chew)*stretch,y:shift-2}};
 }
 const mx=44+chew*.7,my=-24+chew*1.35;
 const a=view==='3d'?.96*mx+.08*my:mx,b=view==='3d'?-.065*mx+.98*my:my;
 const dx=a-leanOrigin.x,dy=b-leanOrigin.y;
 return {lift,grip,chew,angle,mouth:{
  x:leanOrigin.x+Math.cos(angle)*dx-Math.sin(angle)*dy,
  y:leanOrigin.y+Math.sin(angle)*dx+Math.cos(angle)*dy
 }};
}
function line(c,w,color,trace){
 c.beginPath();trace(c);c.lineWidth=w;c.strokeStyle=color;c.stroke();
}
function stem(c,w,trace){
 line(c,w+2,'#34543a',trace);
 line(c,w,'#a7bd6e',trace);
}
function capsule(c,x,y,size,tilt,empty=false){
 c.save();c.translate(x,y);c.rotate(tilt);c.scale(size,size);
 c.beginPath();c.moveTo(0,-7);c.bezierCurveTo(8,-5,9,3,5,5);
 c.quadraticCurveTo(0,8,-5,5);c.bezierCurveTo(-9,2,-7,-5,0,-7);
 c.strokeStyle='#654127';c.lineWidth=1.6;c.fillStyle=empty?'#c19862':'#bc7338';c.fill();c.stroke();
 line(c,1.35,'#f9d38c',p=>{p.moveTo(-2,-5);p.quadraticCurveTo(-6,-1,-4,3);});
 line(c,1.2,'#824b28',p=>{p.moveTo(0,-5);p.quadraticCurveTo(3,-1,2,5);});
 if(empty){
  c.beginPath();c.ellipse(1,-2,3.8,2.1,-.28,0,Math.PI*2);c.fillStyle='#653e24';c.fill();
 }
 c.restore();
}
function draw(c,{x,y,scale,view='side',phase=null,reduced=false,eaten=false,racer=null}){
 const s=Math.max(.56,scale),top=view==='top',h=top?72:105;
 const p=pose(phase,view,reduced),bend=p?p.grip:0;
 const tipX=lerp(2,racer&&p?(racer.x+p.mouth.x*racer.scale-x)/s:-36,bend);
 const tipY=lerp(-h,racer&&p?(racer.y+p.mouth.y*racer.scale-y)/s:-h*.59,bend);
 const stemX=f=>tipX*f*f+9*f*(1-f);
 const stemY=f=>tipY*f;
 c.save();c.translate(x,y);c.scale(s,s);c.lineCap='round';c.lineJoin='round';
 if(top){
  c.beginPath();c.ellipse(1,1,16,6,-.13,0,Math.PI*2);c.fillStyle='#23351d40';c.fill();
 }
 // Keep the rooted base in place while the upper stalk bends towards the paws.
 for(const [f,d,w] of [[.33,-18,1.4],[.23,18,1.4],[.57,-13,1.15],[.69,15,1.1]]){
  const u=stemX(f),v=stemY(f),rx=u+d*(1-bend*.38),ry=v-16;
  c.beginPath();c.moveTo(u,v);c.quadraticCurveTo(u+d*.92,v-2,rx,ry);
  c.quadraticCurveTo(u+d*.1,v-13,u,v);c.fillStyle='#718f50';c.fill();c.strokeStyle='#405d3c';c.lineWidth=w;c.stroke();
 }
 stem(c,2.65,t=>{t.moveTo(0,0);t.quadraticCurveTo(7,tipY*.51,tipX,tipY);});
 for(const [f,dx,dy,size,tilt] of [[.61,-18,-17,.81,-.32],[.73,19,-15,.82,.22],[.84,-13,-13,.88,-.2],[.86,12,-7,.68,.26]]){
  const bx=stemX(f),by=stemY(f),cx=bx+dx*(1-bend*.34),cy=by+dy;
  stem(c,1.42,q=>{q.moveTo(bx,by);q.quadraticCurveTo(bx+dx*.78,by-2,cx,cy+4);});
  capsule(c,cx,cy,size,tilt);
 }
 const opened=eaten||(p&&phase>.78);
 capsule(c,tipX,tipY,1.15,-bend*.5,opened);
 if(p&&!reduced&&phase>.57&&phase<.84){
  for(let i=0;i<4;i++){
   const a=clamp((phase-.57)*7-i*.23);
   if(a<=0||a===1)continue;
   c.beginPath();c.ellipse(tipX-2-i*1.1+a*(5+i*4),tipY+1+9*a*a,1.7,.85,i*.4,0,Math.PI*2);
   c.fillStyle=i%2?'#8f5b2b':'#e0ad5d';c.fill();
  }
 }
 c.restore();
}
return {draw,pose,leanOrigin};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=RaceFlaxArt;
