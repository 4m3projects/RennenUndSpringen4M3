const test=require('node:test'),a=require('node:assert/strict'),R=require('./tier-rules.js');
test('held gestures follow all four actual directions and reject noise/diagonals',()=>{
 const s=(dx,dy,height=250)=>R.heldSwipe(dx,dy,height);
 a.equal(s(0,-50),'gas');a.equal(s(0,50),'brake');
 a.equal(s(-50,0),'left');a.equal(s(50,0),'right');
 a.equal(s(62,-70),null);a.equal(s(0,12),null);a.equal(s(26,0,180),'right');
});
test('swipe area excludes the toolbar and the buffer but is wider than the jump area',()=>{
 a.equal(R.inSwipeField(24,60,320,380,300),true);
 a.equal(R.inJumpField(24,60,320,380,300),false);
 a.equal(R.inSwipeField(100,285,320,380,300),false);
 a.equal(R.inSwipeField(100,305,320,380,300),false);
});
