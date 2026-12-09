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

test('water audio follows the fall, paddling, ring and shake, with only one sound per transition',()=>{
 const {WATER_SOUND_CUES,WATER_GRIP,WATER_CLIMB_END}=require('./race.js');
 const p={finished:null,effect:'water',effectTime:0};
 assert.deepEqual(sound.transitions({...p,effect:null},p,WATER_SOUND_CUES),['splash']);
 const cues=[];
 for(let n=1;n<=600;n++){
  const before=sound.snapshot(p);p.effectTime=n/60;
  cues.push(...sound.transitions(before,p,WATER_SOUND_CUES));
  assert.deepEqual(sound.transitions(sound.snapshot(p),p,WATER_SOUND_CUES),[]);
 }
 assert.deepEqual(cues,['waterPaddle','waterPaddle','waterPaddle','waterPaddle','ringSplash','shoreDrip','waterShake','waterShake','waterShakeSoft','waterShakeSoft']);
 assert.deepEqual(sound.transitions({...p,effectTime:WATER_GRIP-.2},{...p,effectTime:WATER_CLIMB_END+.4},WATER_SOUND_CUES),['waterShake']);
});

test('the sand effect sounds once on entry and once on the second roll',()=>{
 const {SAND_PAUSE,FLAX_PAUSE}=require('./race.js');
 const p={finished:null,effect:null,elapsed:1,sandUntil:1+SAND_PAUSE};
 assert.deepEqual(sound.transitions({...p,sandUntil:undefined},p,[],SAND_PAUSE,FLAX_PAUSE),['sand']);
 assert.deepEqual(sound.transitions(sound.snapshot({...p,elapsed:2.1}),{...p,elapsed:2.3},[],SAND_PAUSE,FLAX_PAUSE),['sand']);
 assert.deepEqual(sound.transitions(sound.snapshot({...p,elapsed:2.3}),{...p,elapsed:2.4},[],SAND_PAUSE,FLAX_PAUSE),[]);
});
