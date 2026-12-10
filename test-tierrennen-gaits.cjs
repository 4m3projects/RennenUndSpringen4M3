const test=require('node:test'),a=require('node:assert/strict');
const {gaitPose,tailSway}=require('./tier-scene.js');
test('hare plants forepaws, gathers hind feet, pushes off, and clears the ground',()=>{
 const p=t=>gaitPose('hop',t);
 a.ok(p(0)[2]<.07&&p(0)[4]>.30);
 a.ok(p(.24)[1]<-.1&&p(.24)[4]<.06&&p(.24)[5]>.3);
 a.ok(p(.36)[0]>.2&&p(.36)[4]<.06&&p(.36)[5]<0);
 a.ok(p(.59)[1]>.25&&p(.59)[2]>.35&&p(.59)[4]>.25);
 a.ok(p(.87)[2]<p(.73)[2]);
});
test('gaits and tail are continuous and stop animating at rest',()=>{
 for(const g of ['hop','gallop','bound','trot','stalk']){
  a.deepEqual(gaitPose(g,0),gaitPose(g,1));
  a.deepEqual(gaitPose(g,.51,false),gaitPose(g,0,false));
  a.ok(gaitPose(g,.9999).every((n,i)=>Math.abs(n-gaitPose(g,0)[i])<.001));
 }
 a.notDeepEqual(gaitPose('gallop',.5),gaitPose('bound',.5));
 for(const k of ['brush','wag','curl','rings']){
  for(let i=0;i<200;i++)a.ok(Math.abs(tailSway(i/30,1,true,k))<.09);
  a.equal(tailSway(2,0,false,k),0);
 }
});
