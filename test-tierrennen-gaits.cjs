const test=require('node:test'),a=require('node:assert/strict');
const {gaitPose,tailSway,headingDelta,turnTarget,easeTurn,hareEarPose}=require('./tier-scene.js');
test('hare plants forepaws, gathers hind feet, pushes off, and clears the ground',()=>{
 const p=t=>gaitPose('hop',t);
 a.ok(p(0)[2]<.07&&p(0)[4]>.30);
 a.ok(p(.24)[1]<-.1&&p(.24)[4]<.06&&p(.24)[5]>.3);
 a.ok(p(.36)[0]>.2&&p(.36)[4]<.06&&p(.36)[5]<0);
 a.ok(p(.59)[1]>.25&&p(.59)[2]>.35&&p(.59)[4]>.25);
 a.ok(p(.87)[2]<p(.73)[2]);
});
test('gaits and tail are continuous and stop animating at rest',()=>{
 for(const g of ['hop','gallop','bound','trot','stalk','spring','canter']){
  a.deepEqual(gaitPose(g,0),gaitPose(g,1));
  a.deepEqual(gaitPose(g,.51,false),gaitPose(g,0,false));
  a.ok(gaitPose(g,.9999).every((n,i)=>Math.abs(n-gaitPose(g,0)[i])<.001));
 }
 a.notDeepEqual(gaitPose('gallop',.5),gaitPose('bound',.5));
 for(const k of ['brush','wag','curl','rings']){
  for(let i=0;i<200;i++)a.ok(Math.abs(tailSway(i/30,0,true,k))<.04);
  a.equal(tailSway(2,0,false,k),0);
 }
});

test('turns swing tails outward, with a smoother return to center',()=>{
 a.ok(Math.abs(headingDelta(2*Math.PI-.06,.04)-.10)<1e-8);
 a.ok(turnTarget(.1,.42,0,1)>.65);
 a.ok(turnTarget(.1,.1,1,1)<-.8);
 a.ok(turnTarget(.1,.1,-1,1)>.8);
 a.equal(turnTarget(.1,.42,-1,0),0);
 const value=easeTurn(0,.8,.034);
 a.ok(value>0&&value<.4);
 a.ok(easeTurn(value,0,.2)<value);
 a.ok(tailSway(0,1,true,'brush')>tailSway(0,1,true,'wag'));
 a.ok(tailSway(0,-1,true,'curl')<-.25);
});
test('hare ears fold back with speed and both react to steering',()=>{
 for(const side of [-1,1]){
  const still=hareEarPose(0,0,.35,side),fast=hareEarPose(1,0,.35,side);
  a.ok(still.pitch>-.15&&fast.pitch<-.85);
  a.ok(hareEarPose(1,1,.35,side).side>fast.side+.28);
  a.ok(hareEarPose(1,-1,.35,side).side<fast.side-.28);
 }
});
test('roe deer bounds higher than the wild boar, independent of racing rules',()=>{
 a.ok(gaitPose('spring',.62)[1]>.22);
 a.ok(gaitPose('canter',.62)[1]<.075);
});
