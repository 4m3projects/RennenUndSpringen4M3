const test=require('node:test');
const assert=require('node:assert/strict');
const {TRACKS,racer,advance,bot,validResume,restoreRacer,setCourse}=require('./race.js');
const tick=(p,n,input={})=>{for(let j=0;j<n;j++)advance(p,.01,input)};
function startAtWall(){setCourse(0);const r=racer('Bobby');tick(r,250,{right:true});return r;}
test('a short upward tap starts a full climb; horizontal movement waits',()=>{
 const r=startAtWall();assert.equal(r.x,272);assert.equal(r.y,0);
 tick(r,1,{up:true});assert.equal(r.climb,0);tick(r,20,{right:true});
 assert.ok(r.y>0&&r.y<52);assert.ok(r.x<290);
 tick(r,60);assert.equal(r.y,52);assert.equal(r.x,298);assert.equal(r.ledge,0);
});
test('a tap near the edge animates a safe hop with a soft landing',()=>{
 const r=startAtWall();tick(r,1,{up:true});tick(r,75);
 tick(r,34,{right:true});assert.ok(r.x>=356&&r.x<370);
 const from=r.x;tick(r,1,{down:true});assert.equal(r.drop,0);
 tick(r,19);assert.ok(r.x>from&&r.y>0&&r.drop===0);
 tick(r,38);assert.equal(r.y,0);assert.equal(r.x,412);assert.equal(r.slow,0);assert.ok(r.land>0);
});
test('running off a ledge is slower, but the run continues',()=>{
 const r=startAtWall();tick(r,1,{up:true});tick(r,75);tick(r,80,{right:true});assert.ok(r.slow>0);
 const start=r.x;tick(r,10,{right:true});assert.ok(r.x>start&&r.x<start+10);
});
test('the first track starts without tunnels; later shortcuts still work on a tap',()=>{
 assert.equal(TRACKS[0].tunnels.length,0);setCourse(1);const r=racer('Bobby');r.x=414;
 tick(r,1,{down:true});tick(r,9);assert.equal(r.tunnel,0);assert.ok(r.y<0);
 tick(r,68);assert.equal(r.x,675);assert.equal(r.tunnel,-1);assert.equal(r.y,0);
});
function eagleOpportunity(){
 const {birdFlight,courseTrack}=require('./race.js');
 const t=courseTrack(2);const [a,b]=t.birds[0];
 const x=t.hides.find(v=>v>a+24&&v<a+100);
 let time=0;while(time<3.54&&Math.abs(birdFlight(time,0,a,b).x-x)>1)time+=.005;
 return {time,x};
}
test('eagle patrol dives and sets the hamster back down at the start without ending the run',()=>{
 const {birdFlight,courseTrack}=require('./race.js');
 const [a,b]=courseTrack(2).birds[0];
 assert.ok(birdFlight(1.2,0,a,b).x>birdFlight(.5,0,a,b).x);
 setCourse(2);const {time,x}=eagleOpportunity(),p=racer('Flocke');
 Object.assign(p,{x,elapsed:time});
 tick(p,2);assert.equal(p.eagle,0);assert.equal(p.caught,false);
 tick(p,66);assert.equal(p.effect,'eagle');assert.ok(p.y>0);
 const before=p.x;p.rewards=['drop:0'];p.sandBathed=true;
 tick(p,105);assert.ok(p.x<before&&p.x>0&&p.y>0,'carrier stays visible while returning');
 assert.ok(!p.caught);tick(p,130);assert.equal(p.x,0);assert.equal(p.y,0);
 assert.equal(p.effect,'eagle','the hamster catches its breath after the eagle sets it down');
 tick(p,45,{right:true});assert.equal(p.x,0,'held input cannot skip the breather');
 const remaining=require('./race.js').EAGLE_EXIT_TIME-p.effectTime;advance(p,remaining-.02,{right:true});
 assert.equal(p.x,0);assert.equal(p.effect,'eagle');
 advance(p,.021,{right:true});assert.equal(p.x,0);assert.equal(p.effect,null);
 assert.deepEqual(p.rewards,['drop:0']);assert.equal(p.sandBathed,true);
 tick(p,20,{right:true});assert.ok(p.x>0&&!p.caught);
});
test('ducking into a green shelter after a dive starts cancels it',()=>{
 setCourse(2);const {time,x}=eagleOpportunity(),p=racer('Flocke');
 Object.assign(p,{x,elapsed:time});tick(p,2);assert.equal(p.eagle,0);
 tick(p,1,{down:true});assert.ok(p.hidden&&!p.caught);assert.equal(p.eagle,-1);tick(p,100);assert.equal(p.caught,false);
});
test('computer completes each course',()=>{
 for(let i=0;i<TRACKS.length;i++){setCourse(i);const p=racer('Andy',true);for(let n=0;n<8000&&p.finished===null&&!p.caught;n++)advance(p,.01,bot(p));assert.ok(p.finished!==null,'course '+(i+1)+' x='+p.x+' caught='+p.caught);}
});
test('resume validates against the saved course even before the course loads',()=>{
 setCourse(0);
 for(const [level,key,id,x,y] of [[1,'climb',2,1372,43],[2,'ledge',3,1630,74],[2,'drop',4,2210,26],[2,'tunnel',2,1835,-17]]){
  const p={...racer('Bobby'),[key]:id,x,y};
  const save={v:1,mode:'solo',level,elapsed:18,players:[p]};
  assert.equal(validResume(save),save);
  assert.equal(validResume({...save,level:0}),null);
 }
});
test('legacy saves can resume during a climb or descent and finish the motion',()=>{
 setCourse(2);
 for(const key of ['climb','drop']){
  const p={...racer('Bobby'),[key]:4,x:key==='climb'?2089:2210,y:31};
  delete p.motion;delete p.dropX;
  const r=restoreRacer(p);assert.ok(r.motion>0);tick(r,125);
  assert.equal(r[key],-1);assert.ok(Number.isFinite(r.x));assert.equal(r.y,key==='climb'?64:0);
 }
});
test('the four target times are distinct and even Extreme is attainable on all courses',()=>{
 const {TARGETS,targetTime,meetsTarget}=require('./race.js');
 for(let level=0;level<TRACKS.length;level++){
  assert.ok(TARGETS.easy[level]>TARGETS.normal[level]&&TARGETS.normal[level]>TARGETS.hard[level]&&TARGETS.hard[level]>TARGETS.extreme[level]);
  setCourse(level);
  const p=racer('Bobby');
  for(let n=0;n<8000&&p.finished===null&&!p.caught;n++)advance(p,.01,bot(p,1));
  assert.ok(p.finished<=targetTime(level,'extreme'));
  assert.ok(meetsTarget(p.finished,level,'extreme'));
 }
});
test('a missed target records a best time but does not unlock a course; a time equal to the displayed goal counts',()=>{
 const {emptyProgress,applyFinish,meetsTarget}=require('./race.js');
 const slow=applyFinish(emptyProgress(),12.01,0,'normal');
 assert.equal(slow.unlocked,0);assert.equal(slow.best.normal[0],12.01);
 assert.equal(meetsTarget(12.004,0,'normal'),true);
 const pass=applyFinish(slow,12,0,'normal');
 assert.equal(pass.unlocked,1);assert.equal(pass.best.normal[0],12);
 const retry=applyFinish(pass,15,0,'normal');
 assert.equal(retry.unlocked,1);assert.equal(retry.best.normal[0],12);
 const last=applyFinish(retry,18,2,'hard');
 assert.equal(last.unlocked,3);assert.equal(last.best.hard[2],18);
 assert.equal(last.best.easy[2],undefined);assert.equal(pass.best.hard[2],undefined);
});
test('existing course unlocks migrate from points without importing best times',()=>{
 const {migratePoints}=require('./race.js');
 const old=migratePoints([['Jens',6],['Isa',2],['Other',1]]);
 assert.equal(old.get('jens').unlocked,2);
 assert.equal(old.get('isa').unlocked,1);
 assert.equal(old.has('other'),false);
 assert.deepEqual(old.get('jens').best.normal,[]);
});
function delayedRacer(level,size,missed){
 setCourse(level,size);
 const p=racer('Bobby'), step=1/60, delay=.15;
 let pending=null, cooldown=0, wasBusy=false, climbs=0;
 for(let frame=0;frame<7800&&p.finished===null&&!p.caught;frame++){
  const busy=p.climb>=0||p.drop>=0||p.tunnel>=0;
  if(wasBusy&&!busy)cooldown=delay;
  wasBusy=busy;
  const {right,down,up}=bot(p,1), input={right,up:false,down:false}; // no CPU pace modifier
  if(busy)pending=null;
  else if(cooldown>0){cooldown-=step;input.right=false;}
  else{
   if(!pending&&(down||up)){
    const key=down?'down':'up', retry=key==='up'&&climbs++===missed?.32:0;
    pending={key,at:p.elapsed+delay+retry};
   }
   if(pending&&p.elapsed+1e-8>=pending.at){input[pending.key]=true;pending=null;}
  }
  advance(p,step,input);
 }
 return p;
}
test('Extreme remains achievable with 150 ms reaction pauses and a missed climb tap',()=>{
 const {meetsTarget}=require('./race.js');
 for(let level=0;level<TRACKS.length;level++){
  for(let missed=0;missed<TRACKS[level].ledges.length;missed++){
   const p=delayedRacer(level,'short',missed);
   assert.equal(p.caught,false);
   assert.ok(meetsTarget(p.finished,level,'extreme'),`course ${level+1}, late climb ${missed+1}: ${p.finished}`);
  }
 }
});
test('the ideal-time reference completes each course and leaves room below Extreme',()=>{
 const {idealTime,targetTime}=require('./race.js');
 const rounded=TRACKS.map((_,level)=>{
  const ideal=idealTime(level);
  assert.ok(Number.isFinite(ideal)&&ideal>5&&ideal<targetTime(level,'extreme'));
  return Math.round(ideal*10)/10;
 });
 assert.deepEqual(rounded.slice(0,2),[7.5,9.7]);
});
test('the four sizes add playable sections, preserve Short and leave time for a late input',()=>{
 const {LENGTHS,courseTrack,idealTime,targetTime,meetsTarget}=require('./race.js');
 for(let level=0;level<TRACKS.length;level++){
  let previous=0;
  for(const size of Object.keys(LENGTHS)){
   const track=courseTrack(level,size);
   assert.ok(track.finish>previous);previous=track.finish;
   assert.deepEqual(track.ledges.slice(0,TRACKS[level].ledges.length),TRACKS[level].ledges);
   const ideal=idealTime(level,size);
   assert.ok(ideal>0&&ideal<targetTime(level,'extreme',size));
   for(const missed of [0,track.ledges.length-1]){
    const p=delayedRacer(level,size,missed);
    assert.equal(p.caught,false);
    assert.ok(meetsTarget(p.finished,level,'extreme',size),`${level} ${size}: ${p.finished}`);
   }
  }
 }
});
test('a saved extension resumes with its own geometry, and records do not mix sizes',()=>{
 const {courseTrack,emptyProgress,applyFinish}=require('./race.js');
 const p={...racer('Bobby'),x:1900,y:18,climb:2};
 const save={v:1,mode:'solo',level:0,difficulty:'normal',courseLength:'long',elapsed:18,players:[p]};
 assert.ok(p.x<courseTrack(0,'long').finish);
 assert.equal(validResume(save),save);assert.equal(validResume({...save,courseLength:'short'}),null);
 const short=applyFinish(emptyProgress(),10,0,'normal','short');
 const longer=applyFinish(short,19,0,'normal','long');
 assert.equal(longer.best.normal[0],10);
 assert.equal(longer.best['long:normal'][0],19);
});
test('wheel stops the hamster until it enters; alternating fresh taps or holding right both work',()=>{
 setCourse(3);
 const atGate=489-18,p=racer('Flocke');p.x=atGate;
 tick(p,50,{right:true});assert.equal(p.x,atGate);assert.equal(p.wheel,-1);
 tick(p,1,{up:true});assert.equal(p.wheel,0);
 tick(p,1,{pulseRight:true});const first=p.wheelCharge;assert.ok(first>0);
 tick(p,16,{pulseRight:true});assert.equal(p.wheelCharge,first);
 for(let i=0;i<5;i++){
  tick(p,15);tick(p,1,i%2?{pulseRight:true}:{pulseLeft:true});
 }
 assert.equal(p.wheel,-1);assert.equal(p.x,489+86);
 const fallback=racer('Flocke');fallback.x=atGate;tick(fallback,1,{up:true});
 tick(fallback,302,{right:true});assert.equal(fallback.wheel,-1);assert.ok(fallback.x>=489+86);
});
test('the raft moves continuously through the entire cycle, including docking and wrap',()=>{
 const {raftPose,BRIDGE_PERIOD}=require('./race.js');
 const a=397,b=575;let prev=raftPose(0,0,a,b);
 assert.equal(prev.left,true);
 for(let t=.005;t<BRIDGE_PERIOD+.05;t+=.005){
  const cur=raftPose(t,0,a,b);
  assert.ok(Math.abs(cur.x-prev.x)<2.1, String(t));
  prev=cur;
 }
 assert.equal(raftPose(BRIDGE_PERIOD,0,a,b).x,raftPose(0,0,a,b).x);
});
test('a missing raft causes a splash, a climb back and exactly ten seconds of recovery',()=>{
 const {BRIDGE_OPEN}=require('./race.js');setCourse(4);
 const p=racer('Flocke');p.x=397-18;p.elapsed=BRIDGE_OPEN+.42;
 tick(p,25,{});assert.equal(p.x,397-18);assert.equal(p.bridge,-1);assert.equal(p.caught,false);
 tick(p,1,{right:true});assert.equal(p.effect,'water');assert.equal(p.caught,false);assert.equal(p.waterFalls,1);
 const at=p.elapsed;tick(p,73,{right:true});assert.equal(p.effect,'water');assert.ok(p.x>397&&p.y<0);
 tick(p,180,{right:true});assert.ok(p.x>397&&p.y<0&&!p.caught,'more than two seconds of paddling before grabbing the ring');
 tick(p,230,{right:true});assert.ok(p.x<397&&p.y===0&&!p.caught);
 const save={v:1,mode:'solo',level:4,elapsed:p.elapsed,players:[p]};
 assert.equal(validResume(save),save);
 const resumed=restoreRacer(p);assert.equal(resumed.waterFalls,1);tick(resumed,516,{right:true});assert.equal(resumed.effect,'water');
 tick(resumed,2,{right:true});assert.equal(resumed.effect,null);assert.ok(resumed.elapsed-at>=10);
 assert.ok(resumed.x<397-18&&!resumed.caught);
 const bank=resumed.x;tick(resumed,50,{right:true});assert.equal(resumed.x,bank);
 tick(resumed,1,{});tick(resumed,5,{right:true});assert.ok(resumed.x>bank);
});
test('boarding in the last safe moment carries the hamster across before return',()=>{
 const {BRIDGE_OPEN}=require('./race.js');setCourse(4);
 const p=racer('Flocke');p.x=397-18;p.elapsed=BRIDGE_OPEN-.04;
 tick(p,1,{right:true});assert.equal(p.bridge,0);tick(p,250);
 assert.equal(p.bridge,-1);assert.equal(p.x,575+15);assert.equal(p.caught,false);
});
test('a visibly reachable raft remains boardable on touch-sized frame steps',()=>{
 const {courseTrack,raftPose,BRIDGE_PERIOD,BRIDGE_OPEN}=require('./race.js');
 const track=courseTrack(4,'short'),[a,b]=track.bridges[0];
 for(const dt of [1/120,1/60,1/30,.035]){
  for(const time of [BRIDGE_OPEN+.12,BRIDGE_PERIOD-.09]){
   const pose=raftPose(time,0,a,b);assert.equal(pose.left,true);
   assert.ok(pose.x-pose.width/2<=a+2);
   const p=racer('Flocke');p.x=a-18;p.elapsed=time;
   advance(p,dt,{right:true},track);
   assert.equal(p.bridge,0);assert.equal(p.effect,null);
   for(let j=0;j<Math.ceil(3/dt);j++)advance(p,dt,{},track);
   assert.equal(p.bridge,-1);assert.equal(p.x,b+15);assert.equal(p.caught,false);
  }
  const lastGreen=Array.from({length:820},(_,j)=>BRIDGE_OPEN+j/1000).find(time=>!raftPose(time,0,a,b).left)-.001;
  const p=racer('Flocke');p.x=a-18;p.elapsed=lastGreen;
  assert.equal(raftPose(lastGreen+dt,0,a,b).left,false);
  advance(p,dt,{right:true},track);
  assert.equal(p.bridge,0,'input on the last rendered green frame must not drown');
  const tap=racer('Flocke');tap.x=a-18;tap.elapsed=lastGreen;
  advance(tap,dt,{pulseRight:true},track);
  assert.equal(tap.bridge,0,'a short touch pulse at the bank must also board');
 }
});
test('in-wheel progress and a bridge crossing survive validation and restore',()=>{
 let p=racer('Pünktchen');p.x=471;setCourse(3);tick(p,1,{up:true});tick(p,25,{right:true});
 let save={v:1,mode:'solo',level:3,elapsed:p.elapsed,players:[p]};
 assert.equal(validResume(save),save);p=restoreRacer(p);assert.ok(p.wheelCharge>0);tick(p,300,{right:true});assert.equal(p.wheel,-1);
 setCourse(4);p=racer('Flocke');p.x=379;tick(p,20,{right:true});
 save={v:1,mode:'solo',level:4,elapsed:p.elapsed,players:[p]};
 assert.equal(validResume(save),save);p=restoreRacer(p);tick(p,240);assert.equal(p.bridge,-1);
});
test('Kiesel runs faster and climbs slower, and the original skins restore to the new names',()=>{
 const {skinFor}=require('./race.js');setCourse(0);
 const a=racer('Flocke'),b=racer('Kiesel');tick(a,100,{right:true});tick(b,100,{right:true});assert.ok(b.x>a.x);
 a.x=272;b.x=272;tick(a,1,{up:true});tick(b,1,{up:true});tick(a,38);tick(b,38);assert.ok(b.y<a.y);
 assert.equal(skinFor('Bobby'),'Flocke');assert.equal(restoreRacer({...racer('Andy'),fur:'Andy'}).name,'Pünktchen');
});
test('feeding uses earned tokens but the free ration can recover a tired or underweight hamster',()=>{
 const care=require('./race-care.js');
 let entry={tokens:0,care:{Flocke:{energy:0,weight:-8}},runs:{},retired:[]};
 assert.ok(care.blocked(care.pet(entry,'Flocke')));
 assert.equal(care.feed(entry,'Flocke','mix'),null);
 let now=600000;
 entry=care.feed(entry,'Flocke','basic',now);assert.equal(care.blocked(care.pet(entry,'Flocke')),true);
 assert.equal(care.rationWait(entry,'Flocke',now),300000);
 assert.equal(care.feed(entry,'Flocke','basic',now+299999),null);
 assert.ok(care.feed(entry,'Pünktchen','basic',now)===null,'a healthy second hamster does not need food');
 assert.equal(care.rationWait(entry,'Pünktchen',now),0);
 now+=300000;entry=care.feed(entry,'Flocke','basic',now);assert.equal(care.blocked(care.pet(entry,'Flocke')),false);
 for(let i=0;i<8;i++){now+=300000;const next=care.feed(entry,'Flocke','basic',now);if(next)entry=next;}
 assert.deepEqual(care.pet(entry,'Flocke'),{energy:72,weight:0});assert.equal(care.balance(entry),0);
 assert.equal(care.feed(entry,'Flocke','basic'),null);
});
test('finished races award marks, longer races cost more, and overfeeding changes speed',()=>{
 const care=require('./race-care.js');
 const fresh={tokens:4,care:{}};
 const short=care.raceResult(fresh,'Kiesel',{courseLength:'short',ratio:1,gain:2});
 const long=care.raceResult(fresh,'Kiesel',{courseLength:'veryLong',ratio:1,gain:2});
 assert.equal(care.balance(short),6);assert.ok(care.pet(long,'Kiesel').energy<care.pet(short,'Kiesel').energy);
 assert.equal(care.pace(care.pet(fresh,'Kiesel')),1);
 assert.equal(care.pet(care.feed(short,'Kiesel','greens'),'Kiesel').weight,care.pet(short,'Kiesel').weight);
 const fed=care.feed(care.feed(fresh,'Kiesel','mix'),'Kiesel','mix');
 assert.equal(care.balance(fed),0);assert.ok(care.pace(care.pet(fed,'Kiesel'))<1);
 assert.ok(care.weightGrams(care.pet(fed,'Kiesel'),133)>133);
 assert.equal(care.balance(care.raceResult(fresh,'Kiesel',{courseLength:'long',ratio:.1,gain:0})),4);
});
test('a ghost trace follows the recorded clock rather than running its own physics',()=>{
 const replay=require('./race-ghost.js'),t=replay.create(),p=racer('Flocke');
 replay.sample(t,p,0);p.x=90;p.y=5;p.face=-1;
 replay.sample(t,p,1);p.x=140;p.y=9;p.hidden=true;
 replay.sample(t,p,2,true);
 assert.equal(replay.at(t,.5,'Flocke').x,45);
 assert.equal(replay.at(t,1.5,'Flocke').y,7);
 assert.equal(replay.at(t,3,'Flocke').hidden,true);
 const restored=replay.restore(JSON.parse(JSON.stringify(t)),1120);
 assert.equal(replay.at(restored,1.5,'Flocke').x,115);
});
test('eight sequential profiles and their traces are valid; legacy two-lane saves remain valid',()=>{
 const replay=require('./race-ghost.js'),p=Array.from({length:8},(_,i)=>racer('Spieler '+(i+1),false,'Flocke'));
 const state={v:1,mode:'duo',level:0,players:p,elapsed:0,duel:{turn:7,traces:Array.from({length:8},replay.create)}};
 assert.equal(validResume(state),state);
 assert.equal(validResume({...state,duel:{...state.duel,turn:8}}),null);
 assert.ok(validResume({...state,duel:null,players:p.slice(0,2)}));
});
test('long waits compact a ghost recording without losing the next usable samples',()=>{
 const replay=require('./race-ghost.js'),p=racer('Flocke'),t=replay.create();
 for(let i=0;i<3200;i++){p.x=i/10;replay.sample(t,p,i*.10);}
 assert.ok(t.frames.length<1101);assert.ok(t.gap>95);
 p.x=500;replay.sample(t,p,320,true);
 assert.equal(replay.at(t,320,'Flocke').x,500);
});

test('CPU difficulty changes reaction and leaves a realistic lead on Easy',()=>{
 const {raceBot}=require('./race.js');
 const p=startAtWall();p.cpu=true;
 assert.equal(raceBot(p,'easy',.01).up,false);
 assert.equal(raceBot({...p},'extreme',.01).up,true);
 for(let i=1;i<49;i++)assert.equal(raceBot(p,'easy',.01).up,false);
 assert.equal(raceBot(p,'easy',.01).up,true);
 const times=['easy','normal','hard','extreme'].map(d=>{
  const cpu=racer('Pünktchen',true);
  for(let n=0;n<2000&&cpu.finished===null;n++)advance(cpu,.012,raceBot(cpu,d,.012));
  assert.ok(cpu.finished>0);
  return cpu.finished;
 });
 assert.ok(times.every((s,i)=>!i||s<times[i-1]));
 assert.ok(times[0]-times[1]>2);
});

test('each CPU difficulty finishes all courses in all four lengths',()=>{
 const {raceBot,LENGTHS}=require('./race.js');
 for(const length of Object.keys(LENGTHS))for(let level=0;level<TRACKS.length;level++){
  setCourse(level,length);
  for(const d of ['easy','normal','hard','extreme']){
   const cpu=racer('Pünktchen',true);
   for(let n=0;n<12000&&!cpu.caught&&cpu.finished===null;n++)advance(cpu,.012,raceBot(cpu,d,.012));
   assert.ok(cpu.finished!==null,`${length}/${level+1}/${d}`);
  }
 }
 setCourse(0);
});

test('thumbstick has a neutral centre, four directions and stable diagonal transitions',()=>{
 const {stickDirection:d}=require('./race.js');
 assert.deepEqual([[0,0],[.28,0],[1,.15],[-1,.1],[.12,-1],[-.15,1]].map(([x,y])=>d(x,y,null)),[null,null,'right','left','up','down']);
 assert.equal(d(.58,-.65,'right'),'right');assert.equal(d(.58,-.65,'up'),'up');
 assert.equal(d(.35,-.65,'right'),'up');assert.equal(d(.02,.19,'up'),null);
});

test('explicit touch preferences survive device changes; only Auto follows the pointer',()=>{
 const {prefersStick}=require('./race.js');
 for(const coarse of [false,true]){
  assert.equal(prefersStick('buttons',true,coarse),false,'arrow buttons remain selected');
  assert.equal(prefersStick('stick',true,coarse),true,'stick remains selected');
  assert.equal(prefersStick('auto',true,coarse),coarse);
  for(const pref of ['buttons','stick','auto'])assert.equal(prefersStick(pref,false,coarse),false,'legacy two-human races keep separate arrow buttons');
 }
});

test('a slower tie between the first two players does not hide a later winner',()=>{
 const {raceStandings}=require('./race.js');
 const players=[18,18,12,16,19,21,15,20].map((finished,i)=>({...racer('Player '+(i+1)),finished}));
 const original=[...players],{ranked,leaders}=raceStandings(players);
 assert.deepEqual(leaders,[players[2]]);
 assert.deepEqual(ranked.map(p=>p.finished),[12,15,16,18,18,19,20,21]);
 assert.deepEqual(players,original,'ranking must preserve turn order');
});

test('all joint winners share the displayed best time, even if another player did not finish',()=>{
 const {raceStandings}=require('./race.js');
 const players=[{...racer('First'),finished:18},{...racer('Second'),finished:12.001},
  {...racer('Third'),finished:12.004},{...racer('Fourth'),finished:12.003},
  {...racer('Fifth'),caught:true}];
 const {ranked,leaders}=raceStandings(players);
 assert.deepEqual(leaders,players.slice(1,4));
 assert.deepEqual(ranked,[...players.slice(1,4),players[0],players[4]]);
 assert.deepEqual(raceStandings([{...racer('Solo'),finished:12}]).leaders.map(p=>p.name),['Solo']);
 assert.deepEqual(raceStandings([racer('Running'),{...racer('Out'),caught:true}]).leaders,[]);
 assert.deepEqual(raceStandings([]),{ranked:[],leaders:[]});
});

test('later patrols turn around and the returning eagle can catch or be avoided in cover',()=>{
 const {birdFlight,courseTrack,DIVE_TIME}=require('./race.js');
 const t=courseTrack(8),k=1,[a,b,pattern]=t.birds[k];
 assert.equal(pattern,'relay');
 const x=t.hides.find(v=>v>=a+10&&v<=b-10);
 assert.ok(x);
 const flights=[1,-1].map(dir=>{
  for(let n=0;n<2000;n++){
   const time=n*.005,f=birdFlight(time,k,a,b,pattern);
   if(f.visible&&f.direction===dir&&Math.abs(f.x-x)<1)return time;
  }
  return null;
 });
 assert.ok(flights.every(t=>t!==null));
 setCourse(8);
 const exposed=racer('Flocke'),hidden=racer('Flocke');
 for(const p of [exposed,hidden]){
  Object.assign(p,{x,elapsed:flights[1]});tick(p,2);
  assert.equal(p.eagle,k);assert.equal(p.eagleDir,-1);
 }
 tick(hidden,1,{down:true});tick(hidden,120);
 assert.ok(hidden.hidden&&!hidden.caught);
 tick(exposed,Math.ceil((DIVE_TIME+.25)*100));
 assert.equal(exposed.effect,'eagle');assert.ok(exposed.x<x&&exposed.y>0);
 advance(exposed,require('./race.js').EAGLE_EXIT_TIME+.01,{});assert.equal(exposed.x,0);assert.ok(!exposed.caught&&exposed.effect===null);
 setCourse(0);
});

test('two staggered late patrols have separate zones, safe cover and vulnerable blind sprints',()=>{
 const {courseTrack,birdFlight}=require('./race.js'),t=courseTrack(9);
 assert.equal(t.birds.length,2);
 const [[a,b,pattern],[c,d,later]]=t.birds;
 assert.ok(b<c);assert.notEqual(pattern,later);
 for(const [k,[from,to,kind]] of t.birds.entries()){
  assert.ok(t.hides.some(x=>x>=from&&x<=to));
  assert.equal(birdFlight(0,k,from,to,kind).visible,true);
  const outcomes=new Set();
  for(let i=0;i<80;i++){
   const p=racer('Flocke');Object.assign(p,{x:from-3,elapsed:i*.09});
   for(let n=0;n<110&&!p.effect;n++)advance(p,.01,{right:true},t);
   outcomes.add(p.effect==='eagle'?'caught':'clear');
  }
  assert.deepEqual(outcomes,new Set(['caught','clear']));
 }
 const [shorter]=courseTrack(9,'regular').birds.slice(1);
 assert.ok(shorter[0]>t.finish,'original extension index precedes newly added patrols');
});

test('a late patrol can take a hamster directly off a crate without snapping it to the ground',()=>{
 const {birdFlight,courseTrack,DIVE_TIME}=require('./race.js');
 const t=courseTrack(11);
 const k=t.birds.length-1,[a,b,pattern]=t.birds[k],ledge=2,[l,r,height]=t.ledges[ledge],x=(Math.max(a,l)+Math.min(b,r))/2;
 assert.ok(x>a&&x<b);
 const p=racer('Flocke');Object.assign(p,{x,y:height,ledge});
 while(Math.abs(birdFlight(p.elapsed,k,a,b,pattern).x-x)>1)p.elapsed+=.005;
 advance(p,.01,{down:true},t);
 assert.equal(p.eagle,k);assert.equal(p.hidden,false);
 const stillExposed=!p.caught;
 assert.ok(stillExposed);
 for(let n=0;n<Math.ceil((DIVE_TIME+.2)*100);n++){
  advance(p,.01,{},t);
  assert.ok(p.y>=height,'the eagle must lift the hamster from crate height');
 }
 assert.equal(p.effect,'eagle');assert.equal(p.ledge,-1);assert.ok(p.y>height);
 const save={v:1,mode:'solo',level:11,elapsed:p.elapsed,players:[p]};
 assert.equal(validResume(save),save);
 const resumed=restoreRacer(p);
 advance(resumed,.5,{},t);
 assert.ok(resumed.y>height);assert.equal(validResume({...save,players:[resumed]}).players[0],resumed);
 advance(resumed,require('./race.js').EAGLE_EXIT_TIME+.01,{},t);
 assert.equal(resumed.x,0);assert.ok(!resumed.caught&&resumed.effect===null);
});
test('running directly through a hunting shadow is not enough to escape a dive',()=>{
 const {birdFlight,courseTrack}=require('./race.js');
 const t=courseTrack(2),[a,b,pattern]=t.birds[0];
 for(const dir of ['left','right']){
  const p=racer('Kiesel'),x=(a+b)/2;
  p.x=x;p.elapsed=0;
  while(Math.abs(birdFlight(p.elapsed,0,a,b,pattern).x-x)>1)p.elapsed+=.005;
  advance(p,.01,{[dir]:true},t);assert.equal(p.eagle,0);
  for(let n=0;n<65;n++)advance(p,.01,{[dir]:true},t);
  assert.equal(p.effect,'eagle');
 }
});

test('both night courses keep their owl patrols at every length and share the owl demonstration',()=>{
 const api=require('./race.js'),demo=require('./race-demo.js');
 for(const length of Object.keys(api.LENGTHS)){
  for(const level of [9,14]){
   const track=api.courseTrack(level,length);
   assert.equal(track.night,true);
   assert.ok(track.birds.length>=2);
  }
  assert.equal(api.courseTrack(8,length).night,undefined);
 }
 const clip=demo.make('owl','Flocke',api);
 assert.ok(clip.track.night);
 assert.ok(clip.frames.some(({p})=>p.effect==='eagle'&&p.x>0));
 assert.ok(clip.frames.some(({p})=>p.effect==='eagle'&&p.x===0));
 assert.ok(!clip.frames.at(-1).p.caught);
});

test('food points reward each completed obstacle once and give a target bonus',()=>{
 const {collectRacePoint,restoreRacePoints,racePointGain,courseTrack}=require('./race.js');
 const t=courseTrack(1,'short'),p=racer('Flocke');
 p.land=.22;
 assert.equal(collectRacePoint({drop:0},p),'climbPoint');
 assert.equal(collectRacePoint({drop:0},p),null);
 assert.equal(collectRacePoint({tunnel:0},p),'tunnelPoint');
 assert.equal(collectRacePoint({bridge:-1},p),null);
 assert.deepEqual(restoreRacePoints([...p.rewards,'tunnel:0','tunnel:990','bad:1'],t),['drop:0','tunnel:0']);
 assert.equal(racePointGain(p,1,'easy','short'),2);
 p.finished=7;
 assert.equal(racePointGain(p,1,'easy','short'),6);
 p.finished=500;
 assert.equal(racePointGain(p,1,'easy','short'),4);
 assert.equal(racePointGain({...p,cpu:true},1,'easy','short'),0);
 assert.equal(collectRacePoint({tunnel:1},{...p,caught:true}),null);
});

test('care gate explains the exact reason, while species weights stay independent',()=>{
 const care=require('./race-care'),{HAMSTERS,idealTime}=require('./race.js');
 assert.deepEqual(care.gate({weight:-7,energy:14}),{lowWeight:true,lowEnergy:true});
 assert.deepEqual(care.gate({weight:-6,energy:14}),{lowWeight:false,lowEnergy:true});
 assert.deepEqual(care.gate({weight:-7,energy:15}),{lowWeight:true,lowEnergy:false});
 assert.equal(care.blocked({weight:-6,energy:15}),false);
 assert.deepEqual(care.comfortRange(HAMSTERS['Ähre'].grams),[311.5,348.5]);
 assert.deepEqual(HAMSTERS['Ähre'].range,[200,500]);
 for(let level=0;level<12;level++)assert.ok(idealTime(level,'short','Ähre')>0);
});

test('difficulty cannot go below the played level without a reset',()=>{
 const {respectDifficultyFloor}=require('./race.js');
 assert.equal(respectDifficultyFloor('easy',null),'easy');
 assert.equal(respectDifficultyFloor('normal','hard'),'hard');
 assert.equal(respectDifficultyFloor('extreme','hard'),'extreme');
 assert.equal(respectDifficultyFloor('easy','extreme'),'extreme');
});

test('weighing is required after three races or when an unmeasured hamster may be too light',()=>{
 const care=require('./race-care');let h={};
 assert.equal(care.weighStatus(h,'Flocke').due,false);
 for(let i=1;i<=3;i++){
  h=care.raceResult(h,'Flocke',{courseLength:'short',ratio:1,gain:0});
  assert.equal(care.weighStatus(h,'Flocke').due,i===3);
 }
 h=care.weigh(h,'Flocke');assert.deepEqual(care.weighStatus(h,'Flocke'),{checked:true,fresh:true,due:false,lastWeight:-3,races:0});
 const cold={care:{Flocke:{energy:60,weight:-7}}};assert.equal(care.weighStatus(cold,'Flocke').due,true);
 assert.equal(care.weighStatus(care.weigh(cold,'Flocke'),'Flocke').due,false);
 assert.equal(care.weighStatus(h,'Ähre').due,false);
});

test('hamsters unlock at levels 3, 6, and 9; existing rosters are grandfathered',()=>{
 const {unlockedHamsters,preserveOldRoster,applyFinish,emptyProgress}=require('./race.js');
 let p=emptyProgress();
 const names=['Flocke','Pünktchen','Kiesel','Ähre'];
 assert.deepEqual(unlockedHamsters(p.unlocked),names.slice(0,1));
 for(let course=0;course<12;course++){
  p=applyFinish(p,5,course,'easy','short');
  assert.deepEqual(unlockedHamsters(p.unlocked),names.slice(0,1+Math.min(3,Math.floor((course+1)/3))));
 }
 const old=preserveOldRoster({...emptyProgress(),unlocked:2});
 assert.deepEqual(unlockedHamsters(old.unlocked,old.priorHamsters),names.slice(0,3));
 const next=applyFinish(old,5,2,'easy','short');
 assert.deepEqual(unlockedHamsters(next.unlocked,next.priorHamsters),names.slice(0,3));
 assert.deepEqual(unlockedHamsters(3,preserveOldRoster({...emptyProgress(),unlocked:3}).priorHamsters),names);
});

test('Andy previews use real obstacle rules on their own independent course',()=>{
 const api=require('./race.js'),demo=require('./race-demo.js');
 const simulated=(k,fur='Flocke')=>demo.make(k,fur,api).frames.map(f=>f.p);
 const run=simulated('run');
 assert.ok(run.some(p=>p.climb===0));
 assert.ok(run.some(p=>p.drop===0&&p.safe));
 assert.ok(simulated('tunnel').some(p=>p.tunnel===0&&p.y<0));
 assert.ok(simulated('wheel').some(p=>p.wheel===0&&p.wheelCharge>0));
 const raft=simulated('bridge');
 assert.equal(raft[0].x,211);
 assert.equal(raft[0].bridge,-1);
 assert.ok(raft.some(p=>p.bridge===0));
 assert.ok(raft.at(-1).x>397&&!raft.at(-1).caught);
 for(const [key,direction] of [['bird',1],['returningBird',-1]]){
  const bird=simulated(key);
  assert.ok(bird.some(p=>p.eagle===0&&p.eagleDir===direction));
  assert.ok(bird.some(p=>p.effect==='eagle'));
  assert.ok(!bird.at(-1).caught&&bird.at(-1).effect===null&&bird.at(-1).x===0);
 }
 assert.ok(simulated('goal').at(-1).finished!==null);
 assert.ok(simulated('flax').some(p=>p.flaxUntil!=null));
 assert.ok(simulated('sand').some(p=>p.sandUntil!=null));
 assert.ok(simulated('cat').some(p=>p.hidden&&p.catCover===0));
 const returnCat=simulated('catReturn'),drying=simulated('waterRecovery');
 assert.ok(returnCat.some(p=>p.effect==='cat')&&!returnCat.at(-1).caught&&returnCat.at(-1).x===0);
 assert.ok(drying.some(p=>p.effect==='water'&&p.x>229&&p.y<0));
 assert.ok(!drying.at(-1).caught&&drying.at(-1).x<211&&drying.at(-1).effect===null);
 assert.ok(!simulated('cat').at(-1).caught&&simulated('cat').at(-1).catPassed.includes(0));
 assert.equal(simulated('tunnel','Ähre')[0].fur,'Ähre');
 assert.equal(run[0].x,165,'later frames cannot change the still image');
});

test('both weight warnings slow actual running, fatigue stacks, and severe underweight still blocks',()=>{
 const care=require('./race-care.js'),{courseTrack}=require('./race.js'),track=courseTrack(0);
 const conditions=[{weight:0,energy:100},{weight:-4,energy:100},{weight:5,energy:100},{weight:-4,energy:20}];
 const steps=conditions.map(state=>{
  const p=racer('Flocke');
  p.raceFit=care.pace(state);
  advance(p,.3,{right:true},track);
  return p.x/track.speed/.3;
 });
 assert.equal(steps[0],1);
 assert.ok(steps[1]<=.92&&steps[2]<=.90);
 assert.ok(steps[3]<steps[1]);
 assert.equal(care.blocked(conditions[1]),false);
 assert.equal(care.blocked(conditions[2]),false);
 assert.equal(care.blocked({weight:-7,energy:100}),true);
 assert.equal(care.pace({weight:-8,energy:0}),.78);
});

test('quick feeding shows an affordable, useful paid option independent of the free timer',()=>{
 const care=require('./race-care.js'),h=(tokens,weight,energy)=>({tokens,care:{Flocke:{weight,energy}},freeRationAt:{Flocke:Date.now()}});
 assert.equal(care.quickFood(h(2,-4,60),'Flocke',0),'mix');
 assert.equal(care.feed(h(2,-4,60),'Flocke','basic'),null);
 assert.equal(care.quickFood(h(1,-4,60),'Flocke',0),null);
 assert.equal(care.quickFood(h(1,0,20),'Flocke',1),'greens');
 assert.equal(care.quickFood(h(3,5,20),'Flocke',2),'greens');
 assert.equal(care.quickFood(h(3,0,100),'Flocke',1),null);
 assert.equal(care.quickFood(h(0,-7,15),'Flocke',0),null);
});

test('flax costs time once above ground, but the tunnel bypasses it without a snack',()=>{
 const api=require('./race.js'),care=require('./race-care.js');
 for(const length of Object.keys(api.LENGTHS)){
  const track=api.courseTrack(6,length),[enter,leave]=track.tunnels[0];
  const p={...racer('Flocke'),x:track.flax-23};
  advance(p,.02,{right:true},track);
  assert.ok(p.flaxUntil>p.elapsed);
  const at=p.x,save={v:1,mode:'solo',level:6,elapsed:p.elapsed,courseLength:length,players:[p]};
  assert.equal(validResume(save),save);
  const r=api.restoreRacer(p);
  for(let n=0;n<40;n++)advance(r,.02,{right:true},track);
  assert.equal(r.x,at);assert.equal(r.flaxEaten,undefined);
  for(let n=0;n<70;n++)advance(r,.02,{right:true},track);
  assert.equal(r.flaxEaten,undefined);
  assert.equal(r.x,at);
  for(let n=0;n<40;n++)advance(r,.02,{right:true},track);
  assert.equal(r.flaxEaten,true);assert.ok(r.x>at);
  r.x=track.flax-23;advance(r,.02,{right:true},track);assert.equal(r.flaxUntil,undefined);
  const bypass={...racer('Flocke'),x:enter};advance(bypass,.02,{down:true},track);
  for(let n=0;n<60;n++)advance(bypass,.02,{right:true},track);
  assert.ok(bypass.x>=leave);assert.equal(bypass.flaxEaten,undefined);
 }
 const h={care:{Flocke:{energy:70,weight:-2}}},opts={courseLength:'short',ratio:1,gain:0};
 assert.equal(care.pet(care.raceResult(h,'Flocke',{...opts,ateFlax:true}),'Flocke').weight,-1);
 assert.equal(care.pet(care.raceResult(h,'Flocke',opts),'Flocke').weight,-3);
});

test('one sand bath requires two full rolls, and restores energy without adding weight',()=>{
 const {courseTrack,SAND_PAUSE,SAND_ROLLS,obstaclePhase}=require('./race.js'),care=require('./race-care.js'),track=courseTrack(7);
 const p={...racer('Flocke'),x:track.sand-19};advance(p,.02,{right:true},track);assert.equal(p.sandUntil,undefined);
 advance(p,.02,{down:true},track);assert.equal(p.x,track.sand);assert.ok(p.sandUntil>p.elapsed);
 const save={v:1,mode:'solo',level:7,elapsed:p.elapsed,players:[p]};
 assert.equal(validResume(save),save);
 const quote=p.sandQuote;
 assert.ok(Number.isInteger(quote)&&quote>=0&&quote<4);assert.equal(SAND_ROLLS,2);
 for(let n=0;n<55;n++)advance(p,.02,{down:true},track);
 assert.ok(obstaclePhase(p,'sandUntil',SAND_PAUSE)<.50);assert.equal(p.sandBathed,undefined);
 for(let n=0;n<15;n++)advance(p,.02,{right:true},track);
 assert.ok(obstaclePhase(p,'sandUntil',SAND_PAUSE)>.50);assert.equal(p.x,track.sand);assert.equal(p.sandQuote,quote);
 for(let n=0;n<53;n++)advance(p,.02,{down:true},track);
 assert.equal(p.sandBathed,true);assert.equal(p.sandUntil,undefined);assert.equal(p.x,track.sand);
 advance(p,.02,{right:true},track);assert.ok(p.x>track.sand);
 const h={care:{Flocke:{energy:70,weight:-2}}},opts={courseLength:'short',ratio:1,gain:0};
 const bath=care.pet(care.raceResult(h,'Flocke',{...opts,tookSandBath:true}),'Flocke'),normal=care.pet(care.raceResult(h,'Flocke',opts),'Flocke');
 assert.equal(bath.weight,normal.weight);assert.equal(bath.energy-normal.energy,7);
});

test('both predators give the player five full seconds to read at the start',()=>{
 const api=require('./race.js');
 for(const [kind,duration,level] of [['eagle',api.EAGLE_EXIT_TIME,2],['cat',api.CAT_EXIT_TIME,12]]){
  const at=api.predatorSetDownAt(kind),p=racer('Flocke'),track=api.courseTrack(level);
  assert.ok(Math.abs(duration-at-5)<1e-8);
  Object.assign(p,{effect:kind,failedAt:500,effectTime:at-.02,x:8,elapsed:20});
  advance(p,.02,{right:true},track);
  assert.equal(p.x,0);assert.equal(p.y,0);
  const started=p.elapsed;
  advance(p,4.99,{right:true},track);
  assert.equal(p.x,0);assert.equal(p.effect,kind);
  assert.ok(p.elapsed-started>4.98,'the race clock keeps going');
  advance(p,.011,{right:true},track);
  assert.equal(p.effect,null);assert.equal(p.x,0);
  advance(p,.05,{right:true},track);
  assert.ok(p.x>0&&!p.caught);
 }
});

test('cat stalks and pounces on an exposed runner, but tunnel and shelter keep it safe',()=>{
 const api=require('./race.js'),track=api.courseTrack(12),[a,,spot]=track.cats[0],[enter,leave]=track.tunnels[0];
 const exposed={...racer('Flocke'),x:a};
 advance(exposed,.01,{},track);assert.equal(exposed.cat,0);
 for(let i=0;i<80;i++)advance(exposed,.01,{right:true},track);
 assert.equal(exposed.effect,null);assert.ok(exposed.elapsed-exposed.catAt>api.CAT_POUNCE-api.CAT_LEAP);
 for(let i=0;i<26;i++)advance(exposed,.01,{right:true},track);
 assert.equal(exposed.effect,'cat');assert.equal(exposed.caught,false);
 const save={v:1,mode:'solo',level:12,elapsed:exposed.elapsed,players:[exposed]};
 assert.equal(validResume(save),save);
 advance(exposed,.5,{},track);assert.equal(exposed.caught,false);
 advance(exposed,api.predatorSetDownAt('cat'),{right:true},track);
 assert.equal(exposed.x,0);assert.equal(exposed.effect,'cat','the cat also sets the hamster down for a short breather');
 advance(exposed,api.CAT_EXIT_TIME,{},track);assert.equal(exposed.x,0);assert.ok(!exposed.caught&&exposed.effect===null);
 const hidden={...racer('Flocke'),x:spot};
 advance(hidden,.02,{},track);advance(hidden,.02,{down:true},track);
 assert.ok(hidden.hidden&&hidden.catCover===0);
 advance(hidden,.15,{right:true},track);assert.ok(hidden.hidden);
 for(let i=0;i<65;i++)advance(hidden,.02,{right:true},track);
 assert.ok(hidden.x>spot&&!hidden.hidden&&!hidden.caught&&hidden.catPassed.includes(0));
 const underground={...racer('Flocke'),x:enter};advance(underground,.02,{down:true},track);
 for(let i=0;i<65;i++)advance(underground,.02,{right:true},track);
 assert.ok(underground.x>=leave&&underground.cat==null&&!underground.caught);
 assert.equal(api.TRACKS.length,16);
});

test('all cat patrols cross the shelter and every zone offers two viable escape routes',()=>{
 const {catPose,courseTrack}=require('./race.js');
 for(const level of [12,13,14]){
  const track=courseTrack(level);
  for(const [k,[a,b,spot]] of track.cats.entries()){
   const [enter,exit]=track.tunnels.find(([l,r])=>l+18<a&&r>b+8);
   assert.ok(enter<spot&&exit>b);
   const p={...racer('Flocke'),x:enter};advance(p,.02,{down:true},track);
   for(let i=0;i<Math.ceil((exit-enter)/8.4)+2;i++)advance(p,.02,{right:true},track);
   assert.ok(p.x>=exit&&!p.caught&&p.cat==null);
   const idle=Array.from({length:300},(_,i)=>catPose(p,track,k,i*.02).at);
   assert.ok(Math.min(...idle)<spot&&Math.max(...idle)>spot);
   assert.ok(idle.every((x,i)=>!i||Math.abs(x-idle[i-1])<7));
   const hide={...racer('Flocke'),x:spot,elapsed:1};
   advance(hide,.01,{},track);
   const before=catPose(hide,track,k).at;
   advance(hide,.01,{down:true},track);
   assert.equal(hide.catCover,k);
   assert.ok(Math.abs(catPose(hide,track,k).at-before)<12);
   for(let i=0;i<100;i++)advance(hide,.02,{right:true},track);
   assert.ok(!hide.caught&&hide.catPassed.includes(k));
   const sprint={...racer('Kiesel'),x:a,elapsed:2,catPassed:k?[0]:[]};
   for(let i=0;i<145;i++)advance(sprint,.01,{right:true},track);
   assert.equal(sprint.effect,'cat','an exposed sprinter cannot run through a cat encounter');
  }
 }
});

test('mandatory baths are on the main path, never bypassed by a tunnel, and flaxes lie over tunnels',()=>{
 const {courseTrack}=require('./race.js');
 for(let level=0;level<TRACKS.length;level++){
  const t=courseTrack(level);
  if(Number.isFinite(t.flax))assert.ok(t.tunnels.some(([a,b])=>a+45<t.flax-22&&b>t.flax));
  if(!Number.isFinite(t.sand))continue;
  assert.ok(t.tunnels.every(([a,b])=>t.sand<a-29||t.sand>b+29));
  const p={...racer('Flocke'),x:t.sand-19};
  for(let i=0;i<65;i++)advance(p,.02,{right:true},t);
  assert.equal(p.x,t.sand);
  advance(p,.02,{down:true},t);
  assert.ok(p.sandUntil>p.elapsed);
  for(let i=0;i<130;i++)advance(p,.02,{right:true},t);
  assert.ok(p.x>t.sand&&p.sandBathed);
 }
});

test('local duel ranks the same earned points as a time discount, keeps raw times, and ranks withdrawals behind finishers',()=>{
 const {raceStandings,duelResult}=require('./race.js'), rules=[0,'normal','short'];
 const scarce={...racer('Isa'),finished:10},bonus={...racer('Sebastian'),finished:10.4,rewards:['drop:0','drop:1']};
 const out={...racer('Jens'),caught:true,effect:'cat',failedAt:720,x:728,rewards:['drop:0']};
 const wet={...racer('Kai'),caught:true,effect:'water',failedAt:700,x:727,rewards:['drop:0','drop:1']};
 const ranking=raceStandings([scarce,wet,out,bonus],rules);
 assert.deepEqual(ranking.ranked,[bonus,scarce,out,wet]);assert.deepEqual(ranking.leaders,[bonus]);
 assert.deepEqual(duelResult(bonus,...rules),{points:6,time:1040,adjusted:740,distance:0});
 assert.deepEqual(raceStandings([wet,out],rules).leaders,[]);
 assert.deepEqual(raceStandings([scarce,bonus]).leaders,[scarce],'the raw time remains the rule outside local duels');
});

test('common device profiles follow 4M3 order and normalize duplicates without editing saved profiles',()=>{
 const {sharedPlayerChoices}=require('./race.js'), profiles=[
  {id:'p-isa',name:' Isa '},{id:'p-seb',name:'Sebastian'},{id:'copy',name:'jens'},
  {id:'p-isa',name:'Duplicate ID'},{id:'../no',name:'Invalid'}
 ];
 assert.deepEqual(sharedPlayerChoices({version:1,order:['p-seb','__self__','p-isa','copy'],profiles},
  {name:'Jens'},{version:1,players:[{name:'Isa'},{name:'Kai'}]}),['Sebastian','Jens','Isa','Kai']);
});

test('replays keep a caught hamster at impact, calculate clock-aligned places and keep old traces',()=>{
 const ghost=require('./race-ghost.js'),trace=ghost.create();
 const p={...racer('Flocke'),x:155};ghost.sample(trace,p,1);
 p.x=230;ghost.sample(trace,p,2);
 const lost={...p,x:257,elapsed:2.65,caught:true,effect:'water',failedAt:230,effectTime:.65};
 ghost.sample(trace,lost,2.65,true);
 assert.equal(ghost.compare(trace,1.5,lost).x,192.5);
 const mark=ghost.compare(ghost.restore(trace,1000),4,lost);
 assert.equal(mark.x,230);assert.equal(mark.ghostOut,true);assert.equal(mark.caught,false);
 assert.deepEqual([...ghost.places([{i:0,x:190},{i:1,x:230,out:true},{i:2,x:210}])],[[2,1],[0,2],[1,3]]);
 assert.equal(ghost.places([{i:0,x:25},{i:1,x:25}]).get(1),1);
});

test('profile snapshots only take a device display name and known-format figure ID',()=>{
 const {sharedPlayerProfiles,validFigureId}=require('./race.js');
 assert.deepEqual(sharedPlayerProfiles({version:1,order:['__self__','isa'],profiles:[{id:'isa',name:'Isa',figure:'sun',retired:true}]},
  {name:'Jens',figure:'kai',email:'not-for-a-race'},null),[{id:'__self__',name:'Jens',figure:'kai'},{id:'isa',name:'Isa',figure:'sun'}]);
 assert.equal(validFigureId('../../asset.svg'),'');
 assert.equal(validFigureId('https://example.test/portrait.svg'),'');
 assert.equal(validFigureId('abc-123'),'abc-123');
});

test('free care can always release an exhausted hamster without points',()=>{
 const care=require('./race-care.js'),fur='Flocke',now=400000;
 for(const weight of [-8,-7,-6,0,6]){
  for(const energy of [0,14,100]){
   for(const cooldown of [true,false]){
    let h={tokens:0,care:{[fur]:{weight,energy}},freeRationAt:cooldown?{[fur]:now-1000}:{}};
    assert.equal(care.feed(h,fur,'recovery',now),null,'emergency feeding needs a fresh actual weight');
    h=care.weigh(h,fur);
    const kind=weight<=-7?(cooldown?'recovery':'basic'):'rest';
    const fed=care.feed(h,fur,kind,now)??h;
    assert.equal(care.blocked(care.pet(fed,fur)),false);
    assert.equal(care.balance(fed),0);
    assert.equal(care.feed(fed,fur,'recovery',now),null,'no repeated reserve when fit');
    if(cooldown)assert.deepEqual(fed.freeRationAt,h.freeRationAt,'normal timer unchanged');
   }
  }
 }
 const canPurchase=care.weigh({tokens:2,care:{[fur]:{weight:-8,energy:0}},freeRationAt:{[fur]:now}},fur);
 assert.equal(care.feed(canPurchase,fur,'recovery',now),null,'weight food affordable');
 assert.equal(care.blocked(care.pet(care.feed(canPurchase,fur,'mix',now),fur)),false);
});

test('the meadow pauses once above ground and the tunnel bypasses it at every length',()=>{
 const api=require('./race.js'),dt=.01;
 for(const length of Object.keys(api.LENGTHS)){
  const track=api.courseTrack(15,length),gate=track.butterflyMeadow;
  const [entry,exit]=track.tunnels.find(([a,b])=>a<gate&&gate<b);
  const p=api.racer('Flocke');p.x=gate-2;
  for(let n=0;n<10&&!p.butterflySeen;n++)api.advance(p,dt,{right:true},track);
  assert.equal(p.x,gate);
  assert.ok(p.butterflyUntil>p.elapsed);
  const saved={v:1,mode:'solo',level:15,courseLength:length,difficulty:'normal',elapsed:p.elapsed,players:[p]};
  assert.ok(api.validResume(saved));
  for(let n=0;n<180;n++)api.advance(p,dt,{right:true},track);
  assert.equal(p.x,gate);
  assert.ok(!p.moving);
  for(let n=0;n<60;n++)api.advance(p,dt,{right:true},track);
  assert.ok(p.x>gate);
  assert.equal(p.butterflyUntil,undefined);
  for(let n=0;n<90;n++)api.advance(p,dt,{left:true},track);
  for(let n=0;n<120;n++)api.advance(p,dt,{right:true},track);
  assert.equal(p.butterflyUntil,undefined);
  const q=api.racer('Flocke');q.x=entry;
  api.advance(q,dt,{down:true},track);
  assert.ok(q.tunnel>=0);
  for(let n=0;n<100;n++)api.advance(q,dt,{right:true},track);
  assert.ok(q.x>=exit&&!q.butterflySeen);
 }
});

test('the meadow is a distinct sixth track; old IDs and best times do not move',()=>{
 const api=require('./race.js'), order=require('./race-course-order.js');
 assert.equal(order.ids.length,16);
 assert.deepEqual(order.ids.slice(3,8),[3,4,15,5,6]);
 assert.equal(order.rank(14),15);
 assert.equal(api.courseTrack(4).butterflyMeadow,undefined);
 const legacy={...api.emptyProgress(),unlocked:4,best:{normal:[null,null,null,null,41,33]}};
 const meadow=api.applyFinish(legacy,37,4,'normal');
 assert.equal(meadow.unlocked,15);
 assert.ok(order.atMost(4,meadow.unlocked)&&!order.atMost(5,meadow.unlocked));
 assert.equal(meadow.best.normal[5],33);
 const later=api.applyFinish(meadow,12,15,'normal');
 assert.equal(later.unlocked,5);
 assert.equal(later.best.normal[15],12);
 assert.equal(api.applyFinish({...later,unlocked:13},10,15,'normal').unlocked,13);
 assert.equal(api.unlockedHamsters(15).includes('Kiesel'),false);
 const p=api.racer('Flocke');p.x=1511;p.elapsed=11;p.butterflySeen=true;p.butterflyUntil=12;
 assert.ok(api.validResume({v:1,mode:'solo',level:4,difficulty:'normal',elapsed:p.elapsed,players:[p]}));
 api.setCourse(4);assert.equal(api.restoreRacer(p).butterflyUntil,undefined);
 assert.ok(require('./race-demo.js').make('butterflies','Flocke',api).frames.some(({p})=>p.butterflyUntil!=null));
});

test('eagle and owl spot a runner at either edge of their visible hunting shadow',()=>{
 const {birdFlight,courseTrack,DIVE_TIME}=require('./race.js'),dt=.012;
 for(const level of [2,9,14])for(const length of ['short','veryLong']){
  const t=courseTrack(level,length),k=0,[a,b,pattern]=t.birds[k];
  for(const [x,want,key] of [[a-9,a+5,'right'],[b+9,b-5,'left']]){
   const p={...racer('Kiesel'),x};
   let time=0;
   while(time<12&&Math.abs(birdFlight(time+dt,k,a,b,pattern).x-want)>1)time+=.005;
   assert.ok(time<12);p.elapsed=time;
   advance(p,dt,{[key]:true},t);assert.equal(p.eagle,k);
   for(let n=0;n<Math.ceil((DIVE_TIME+.05)/dt);n++)advance(p,dt,{[key]:true},t);
   assert.equal(p.effect,'eagle');
  }
 }
});

test('a late but timely dive into cover sends the bird away without ending the run',()=>{
 const {courseTrack,DIVE_TIME,validResume}=require('./race.js');
 for(const level of [2,9,14]){
  const t=courseTrack(level),[a,b]=t.birds[0];
  const x=t.hides.find(x=>x>=a&&x<=b&&!t.tunnels.some(([enter])=>Math.abs(enter-x)<50));
  assert.ok(Number.isFinite(x));
  const p={...racer('Flocke'),x,elapsed:2,eagle:0,eagleAim:x,eagleFrom:x-40,eagleDir:1,eagleTime:DIVE_TIME-.018};
  advance(p,.025,{down:true},t);
  assert.ok(p.hidden&&!p.effect&&!p.caught);
  assert.equal(p.eagle,-1);assert.equal(p.eagleRetreat.zone,0);
  assert.ok(validResume({v:1,mode:'solo',level,courseLength:'short',difficulty:'normal',elapsed:p.elapsed,players:[p]}));
  for(let n=0;n<115;n++)advance(p,.012,{},t);
  assert.ok(p.hidden&&!p.effect&&!p.eagleRetreat);
 }
});

test('daylight butterfly sightings recur after their introductory level, with optional tunnel shortcuts',()=>{
 const api=require('./race.js'),order=require('./race-course-order.js');
 const rows=order.ids.filter(id=>Number.isFinite(api.courseTrack(id).butterflyMeadow));
 assert.deepEqual(rows,[15,5,8,10,13]);
 for(const size of Object.keys(api.LENGTHS))for(const id of rows){
  const t=api.courseTrack(id,size),x=t.butterflyMeadow;
  assert.ok(!t.night);
  const [entry,exit]=t.tunnels.find(([a,b])=>a+45<x&&x<b);
  const r={...api.racer('Flocke'),x:x-1};
  api.advance(r,.01,{right:true},t);
  assert.ok(r.butterflyUntil>r.elapsed);
  const q={...api.racer('Flocke'),x:entry};
  api.advance(q,.01,{down:true},t);
  for(let n=0;n<200&&q.x<exit;n++)api.advance(q,.01,{right:true},t);
  assert.equal(q.x,exit);assert.equal(q.butterflySeen,undefined);
 }
 assert.equal(api.courseTrack(10).wideMeadow,true);
});

test('remixed tracks keep historical lengths and obstacle indices; unfinished runs retain their edition',()=>{
 const api=require('./race.js');
 for(const id of [5,7,8,10,12,13])for(const size of Object.keys(api.LENGTHS)){
  const old=api.courseTrack(id,size,false),next=api.courseTrack(id,size,true);
  assert.equal(next.finish,old.finish);
  for(const key of ['ledges','tunnels','wheels','bridges','birds','cats'])if(old[key]){
   assert.deepEqual(next[key].slice(0,old[key].length),old[key],key+' indices');
  }
  assert.ok(api.targetTime(id,'extreme',size)>api.targetTime(id,'extreme',size,false));
 }
 const p={...api.racer('Flocke'),x:1873,elapsed:12,butterflySeen:true,butterflyUntil:14};
 const save={v:1,mode:'solo',level:10,courseLength:'short',elapsed:12,players:[p]};
 assert.equal(api.validResume(save),null);
 assert.ok(api.validResume({...save,variedCourses:true}));
 assert.ok(api.validResume({...save,players:[{...api.racer('Flocke'),x:1873,elapsed:12}]}));
});

test('new flax timings leave legacy online clocks and result bonuses unchanged',()=>{
 const api=require('./race.js'),track=api.courseTrack(6);
 const newer={...racer('Flocke'),x:track.flax-23},older={...newer};
 advance(newer,.02,{right:true},track);
 advance(older,.02,{right:true},{...track,legacyFlax:true});
 assert.equal(newer.flaxUntil-newer.elapsed,2.85);
 assert.equal(older.flaxUntil-older.elapsed,1.65);
 const oldTime=api.targetTime(6,'normal','short',true,false);
 assert.ok(Math.abs(api.targetTime(6,'normal','short',true)-oldTime-1.2)<1e-8);
 const finisher={...newer,finished:oldTime+.9};
 assert.equal(api.racePointGain(finisher,6,'normal','short',true,false),2);
 assert.equal(api.racePointGain(finisher,6,'normal','short',true,true),4);
});

test('↑ enters a visible shelter on either side of the entrance; a tap only peeks',()=>{
 const {availableShelter}=require('./race.js');
 const t={finish:400,speed:188,hides:[152],ledges:[],tunnels:[],birds:[]};
 for(const x of [128,152,176]){
  const p={...racer('Flocke'),x};assert.equal(availableShelter(p,t),152);
  advance(p,.01,{up:true},t);assert.ok(p.hidden);assert.equal(p.x,152);
  advance(p,.01,{pulseRight:true},t);assert.ok(p.shelterPeekUntil>p.elapsed);
  for(let n=0;n<45;n++)advance(p,.01,{},t);
  assert.ok(p.hidden);assert.equal(p.x,152);
  for(let n=0;n<70;n++)advance(p,.01,{right:true},t);
  assert.ok(!p.hidden&&p.x>152);
 }
 const gap={...racer('Flocke'),x:177};advance(gap,.01,{up:true},t);assert.equal(gap.hidden,false);
});

test('peek stays inside during a cat wait or active owl shadow',()=>{
 const {shelterDanger,courseTrack,birdFlight}=require('./race.js');
 const cat=courseTrack(12),p={...racer('Flocke'),x:cat.cats[0][2]};
 advance(p,.01,{up:true},cat);
 for(let i=0;i<48;i++)advance(p,.01,{right:true},cat);
 assert.ok(p.hidden&&p.shelterPeekUntil>p.elapsed&&shelterDanger(p,cat)&&!p.effect);
 const owl={finish:700,speed:188,night:true,hides:[300],ledges:[],tunnels:[],birds:[[230,400,'return']]};
 const q={...racer('Flocke'),x:300};
 for(let i=0;i<2500;i++){const t=i/240,f=birdFlight(t,0,...owl.birds[0]);if(Math.abs(f.x-q.x)<3){q.elapsed=t;break;}}
 assert.ok(q.elapsed>0);
 advance(q,.01,{},owl);assert.equal(q.eagle,0);
 advance(q,.01,{up:true},owl);assert.ok(q.hidden&&q.eagleRetreat);
 for(let i=0;i<60;i++)advance(q,.01,{right:true},owl);
 assert.ok(q.hidden&&q.shelterPeekUntil>q.elapsed&&!q.effect);
 for(let i=0;i<600&&q.hidden;i++)advance(q,.01,{right:true},owl);
 assert.ok(!q.hidden&&q.x>300&&!q.effect);
});

test('↑ and ↓ distinguish a hideout from a co-located tunnel, and ↑ still climbs a crate',()=>{
 const t={finish:450,speed:188,hides:[150],ledges:[],tunnels:[[150,280]],birds:[]};
 const a={...racer('Flocke'),x:150},b={...racer('Flocke'),x:150};
 advance(a,.01,{up:true},t);advance(b,.01,{down:true},t);
 assert.ok(a.hidden&&a.tunnel<0);assert.ok(!b.hidden&&b.tunnel===0);
 const edge={...t,tunnels:[],ledges:[[172,210,48]]},c={...racer('Flocke'),x:154};
 advance(c,.01,{up:true},edge);assert.ok(!c.hidden&&c.climb===0);
});

test('all layout sizes give each patrol cover without cluttering tunnels or the finish',()=>{
 const api=require('./race.js');
 let count=0;
 for(const level of api.TRACKS.keys())for(const length of Object.keys(api.LENGTHS))for(const varied of [false,true]){
  const t=api.courseTrack(level,length,varied),legacy=api.courseTrack(level,length,varied,false);
  const title=level+' '+length+' varied='+varied;
  for(const key of ['finish','ledges','bridges','tunnels','wheels','birds','cats'])assert.deepEqual(t[key],legacy[key],title+': original obstacle positions '+key);
  for(const [a,b] of t.birds||[]){
   const local=t.hides.filter(x=>x>=a&&x<=b);
   assert.ok(local.length===1||local.length===0&&t.hides.some(x=>x<a&&x>=a-146),title+': patrol '+a);
  }
  for(const [,,spot] of t.cats||[])assert.ok(t.hides.includes(spot),title+': cat shelter');
  assert.ok(t.hides.length<=(t.birds?.length??0)+(t.cats?.length??0),title+': shelter budget');
  for(const [i,x] of t.hides.entries()){
   assert.ok(i===0||x-t.hides[i-1]>=112,title+': shelter spacing');
   assert.ok(x>=96&&t.finish-x>=120,title+': start/finish');
   const cat=t.cats?.some(([, ,spot])=>spot===x);
   for(const [a,b] of t.tunnels)assert.ok(Math.min(Math.abs(a-x),Math.abs(b-x))>=(cat?56:64),title+': tunnel opening');
   const p={...racer('Flocke'),x};
   assert.equal(api.availableShelter(p,t),x,title+': actual usable shelter');
  }
  count++;
 }
 assert.equal(count,128);
 assert.equal(api.courseTrack(9).hides.length,2);
 assert.equal(api.courseTrack(9,'short',true,false).hides.length,11);
 assert.equal(api.courseTrack(14).hides.length,4);
});
