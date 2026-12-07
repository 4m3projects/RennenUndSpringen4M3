const test=require('node:test');
const assert=require('node:assert/strict');
const sound=require('./race-sound');
test('effects stay silent until enabled and resumed',()=>{
 let made=0,notes=0;
 const a={setValueAtTime(){},exponentialRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(){}};
 const node=()=>({gain:a,frequency:a,connect(){},disconnect(){},start(){notes++},stop(){}});
 const s=sound.create(()=>{made++;return {state:'running',currentTime:0,createGain:node,createOscillator:node};});
 s.arm();s.play('finish');assert.equal(made,0);assert.equal(notes,0);
 s.setEnabled(true);s.arm();s.play('count');assert.equal(made,1);assert.equal(notes,1);
 s.play('finish');assert.ok(notes>4);const after=notes;
 s.setEnabled(false);s.play('finish');assert.equal(notes,after);
});
test('a scene cue only happens on entry, with a celebratory signal at the finish',()=>{
 const p={finished:null,effect:null,eagle:-1,hidden:false,tunnel:-1,climb:-1,wheel:-1,bridge:-1,land:0};
 for(const [k,v,name] of [['climb',0,'climb'],['wheel',0,'wheel'],['bridge',0,'raft'],['tunnel',0,'dig'],['hidden',true,'hide'],['eagle',0,'dive'],['effect','water','splash'],['effect','eagle','caught'],['finished',12,'finish']]){
  const n={...p,[k]:v};assert.deepEqual(sound.transitions(p,n),[name]);assert.deepEqual(sound.transitions(n,n),[]);
 }
});
test('movement cadence follows paw animation and changes with the surface',()=>{
 const p={finished:null,effect:null,eagle:-1,hidden:false,tunnel:-1,climb:-1,wheel:-1,bridge:-1,drop:-1,ledge:-1,land:0,step:6,moving:true};
 assert.deepEqual(sound.transitions(sound.snapshot(p),{...p,step:6.4}),['step']);
 assert.deepEqual(sound.transitions(sound.snapshot(p),{...p,step:6.4,ledge:0}),['woodStep']);
 assert.deepEqual(sound.transitions(sound.snapshot({...p,tunnel:0}),{...p,step:6.4,tunnel:0}),['tunnelStep']);
 assert.deepEqual(sound.transitions(sound.snapshot({...p,step:4,wheel:0}),{...p,step:4.4,wheel:0}),['wheelStep']);
 for(const extra of [{moving:false},{drop:0},{hidden:true},{bridge:0},{climb:0}]){
  assert.deepEqual(sound.transitions(sound.snapshot({...p,...extra}),{...p,...extra,step:6.4}),[]);
 }
 assert.deepEqual(sound.transitions(sound.snapshot({...p,tunnel:0}),p),['tunnelOut']);
 assert.deepEqual(sound.transitions(sound.snapshot({...p,bridge:0}),p),['raftOff']);
});
