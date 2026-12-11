'use strict';
const test=require('node:test'),a=require('node:assert/strict'),R=require('./tier-rules.js'),E=require('./tier-effects.js');
const at=(g,changes)=>({...g,time:g.time+.1,...changes});
test('local sound events distinguish jumps, dry feet, wood and splashes',()=>{
 const g=R.create(),old=E.snapshot(g);
 a.deepEqual(E.cues(old,at(g,{jumpTime:.80}),R),['climb']);
 a.deepEqual(E.cues({...old,jumpTime:.09},at(g,{}),R),['land']);
 a.deepEqual(E.cues(old,at(g,{stride:2.61,speed:5}),R),['step']);
 a.deepEqual(E.cues(old,at(g,{hit:'log',hitSerial:1,impact:.7}),R),['caught']);
 a.deepEqual(E.cues(old,at(g,{hit:'pond',hitSerial:1,impact:1}),R),['splash']);
 a.deepEqual(E.cues(old,at(g,{stars:1}),R),['point']);
 a.deepEqual(E.cues(old,at(g,{done:true}),R),[]);
 a.deepEqual(E.cues(old,{...g,speed:9,stride:40},R),[]);
});
test('paddling, climbing and forepaw landing chime once on their own transitions',()=>{
 const g=R.create(1,'rafts'),h=R.featureAt(g.course);g.s=h.at+1;
 a.deepEqual(E.cues(E.snapshot(g),at(g,{recoveryTime:0,hit:'pond',impact:.94}),R),['splash']);
 a.deepEqual(E.cues(E.snapshot(at(g,{recoveryTime:.47})),{...at(g,{recoveryTime:.57}),time:.2},R),['waterPaddle']);
 a.deepEqual(E.cues(E.snapshot(at(g,{recoveryTime:1.75})),{...at(g,{recoveryTime:1.89}),time:.2},R),['climb']);
 a.deepEqual(E.cues(E.snapshot(g),at(g,{boardTime:0}),R),['woodStep']);
 a.deepEqual(E.cues(E.snapshot(at(g,{boardTime:.15})),{...at(g,{boardTime:.23}),time:.2},R),['raft']);
});
test('the countdown and result are not repeated; only a win creates confetti',()=>{
 const createFragment=()=>({kids:[],append(x){this.kids.push(x);}}),doc={createDocumentFragment:createFragment,createElement:()=>({style:{}})};
 const box={n:0,replaceChildren(f){this.n=f?.kids.length||0;}};
 const sounds=[],r={matches:false},ef=E.create(R,{play:t=>sounds.push(t)},box,r,doc);
 ef.countdown(3);ef.countdown(3);ef.countdown(2);ef.go(R.create());ef.finish(false);ef.finish(true);
 a.equal(box.n,0);a.deepEqual(sounds,['count','count','go','point']);
 ef.reset();ef.finish(true);a.equal(box.n,36);a.equal(sounds.at(-1),'finish');
 ef.reset();r.matches=true;ef.finish(true);a.equal(box.n,0);a.equal(sounds.at(-1),'finish');
 ef.reset();
});
