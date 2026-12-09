/* Scenic insects and the meadow reaction, shared by every camera. */
const RaceFalterArt=(()=>{
 const wing=new Path2D('M0 0 C-2 -10 -10 -15 -15 -11 C-19 -6 -11 1 -4 3 C-12 2 -14 11 -7 11 Q-2 10 0 3Z');
 const mothWing=new Path2D('M0 -3 Q-7 -13 -14 -9 Q-14 -5 -8 2 Q-13 9 -7 9 Q-3 7 0 2Z');
 const heart=new Path2D('M0 5 C-9 -1 -6 -8 -2 -5 Q-1 -5 0 -3 Q2 -7 5 -5 C10 -2 5 3 0 5Z');
 const colors=[['#ffb04c','#963746'],['#db8ff4','#5b3c97'],['#75dceb','#275b91']];
 function pose(at,index,time,reduced,night){
  const t=reduced?.4:time, phase=t*(1.9+index*.17)+index*2.2;
  return {x:at+35+index*26+Math.sin(phase)*22,z:5+index*12+Math.cos(phase*.8)*7,height:83+index*8+Math.sin(phase*.77)*12,
   turn:Math.cos(phase)*.34,flap:reduced?.87:.42+.58*Math.abs(Math.sin(t*(night?19:15)+index)),index,night};
 }
 function draw(c,x,y,scale,p){
  const [color,edge]=p.night?['#dacfaa','#655774']:colors[p.index%colors.length];
  c.save();c.translate(x,y);c.scale(scale,scale);c.rotate(p.turn);
  for(const sign of [-1,1]){
   c.save();c.scale(sign*p.flap,1);c.fillStyle=color;c.strokeStyle=edge;c.lineWidth=1.6;
   const shape=p.night?mothWing:wing;
   c.fill(shape);c.stroke(shape);
   c.beginPath();c.arc(-9,-5,2.4,0,Math.PI*2);c.fillStyle=p.night?'#948275':'#fff4c9';c.fill();c.restore();
  }
  c.strokeStyle=p.night?'#ede0c5':'#39213b';c.lineWidth=1.6;c.lineCap='round';
  c.beginPath();c.moveTo(0,6);c.lineTo(0,-5);c.moveTo(0,-4);c.quadraticCurveTo(-3,-8,-4,-9);c.moveTo(0,-4);c.quadraticCurveTo(3,-8,4,-9);c.stroke();
  c.restore();
 }
 function hearts(c,x,y,s,progress,reduced){
  c.save();
  for(let i=0;i<5;i++){
   const age=reduced?.48:progress*1.27-i*.145+.09;
   if(age<0||age>1)continue;
   const side=i%2?1:-1,t=reduced?0:age,arc=Math.abs(Math.sin(t*Math.PI*3))*9;
   const size=(.98+i%3*.17)*(reduced?1:.66+.40*Math.sin(Math.min(1,age*3)*Math.PI/2));
   c.save();c.globalAlpha=Math.min(1,(1-age)*5);
   c.translate(x+(side*(9+t*20)+(i-2)*6)*s,y-(18+t*51+arc+i*2)*s);
   c.rotate(side*(.20-t*.12));c.scale(s*size,s*size);
   c.strokeStyle='#fff5fc';c.lineWidth=4;c.stroke(heart);
   c.fillStyle='#ff769d';c.strokeStyle='#8c325f';c.lineWidth=1.65;c.fill(heart);c.stroke(heart);c.restore();
  }
  c.restore();
 }
 return {pose,draw,hearts};
})();
