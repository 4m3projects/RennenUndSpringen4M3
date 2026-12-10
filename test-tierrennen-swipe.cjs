const test=require('node:test'),a=require('node:assert/strict'),R=require('./tier-rules.js');
test('swipes accept up and down, are proportional and ignore sideways or long presses',()=>{
 const s=(dy,dx=0,ms=200,h=250)=>R.verticalSwipe(dx,dy,ms,h);
 a.equal(s(-50).direction,'gas');a.equal(s(50).direction,'brake');
 a.ok(s(-115).seconds>s(-40).seconds);
 a.equal(s(-70,62),null);a.equal(s(12),null);a.equal(s(80,0,1000),null);
 a.equal(s(-26,0,150,180).direction,'gas');
});
test('swipe area excludes the toolbar and the buffer but is wider than the jump area',()=>{
 a.equal(R.inSwipeField(24,60,320,380,300),true);
 a.equal(R.inJumpField(24,60,320,380,300),false);
 a.equal(R.inSwipeField(100,285,320,380,300),false);
 a.equal(R.inSwipeField(100,305,320,380,300),false);
});
