'use strict';
const CourseOrder=typeof module!=='undefined'?require('./race-course-order.js'):HamsterCourseOrder;
const TRACKS=[{finish:1120,ledges:[[290,370,52],[725,823,61]],tunnels:[],speed:188},{finish:1720,ledges:[[240,326,52],[715,812,60],[1390,1485,70]],tunnels:[[410,675],[990,1310]],speed:188},{finish:2440, ledges:[[225,315,54],[715,801,78],[1025,1120,56],[1600,1700,74],[2100,2210,64]], tunnels:[[425,690],[1260,1570],[1815,2070]], speed:188,birds:[[1330,1475],[1880,2020]],hides:[1315,1430,1860,1950]},
 {finish:1920,ledges:[[211,300,53],[875,955,69],[1570,1670,61]],wheels:[489,1270],tunnels:[[1005,1180]],speed:188},
 {finish:2230,ledges:[[191,282,57],[744,830,67],[1774,1860,62]],bridges:[[397,575],[1140,1330],[1938,2108]],tunnels:[[1402,1640]],speed:188},
 {finish:2730,ledges:[[213,301,59],[1110,1192,73],[1750,1830,67],[2390,2491,77]],wheels:[434,2027],bridges:[[836,1007],[1490,1680]],tunnels:[[559,795],[1245,1450],[2142,2345]],birds:[[626,753,'return'],[2200,2310,'relay']],hides:[605,714,2178,2260],speed:188},
 {finish:2380,ledges:[[210,292,59],[694,788,75],[1270,1360,66],[2104,2211,79]],tunnels:[[347,634],[850,1170],[1510,1810]],wheels:[1946],flax:480,speed:188},
 {finish:2480,ledges:[[189,284,64],[958,1058,72],[1830,1925,69]],bridges:[[376,540],[1194,1390],[2120,2310]],wheels:[722,1566],sand:873,tunnels:[[1430,1520]],speed:188},
 {finish:2610,ledges:[[219,310,63],[813,906,82],[1590,1694,71],[2280,2395,80]],tunnels:[[400,727],[1137,1486],[1770,2152]],birds:[[510,646,'return'],[1250,1365,'relay'],[1940,2065,'sweep']],hides:[452,1280,1990],speed:188},
 {finish:2820,night:true,ledges:[[194,294,67],[1214,1321,71],[2415,2525,83]],wheels:[610,1980],bridges:[[865,1050],[2180,2360]],tunnels:[[342,569],[1420,1794]],birds:[[1461,1663,'return']],extraBirds:[[1798,1910,'relay']],hides:[1530,1740,1784,1842,1894],flax:470,sand:1130,speed:188},
 {finish:3170,ledges:[[201,296,66],[1275,1370,74],[2580,2680,82]],bridges:[[420,592],[903,1080],[1486,1663],[2070,2253],[2850,3040]],wheels:[717,2408],tunnels:[[1744,2000]],speed:188},
 {finish:3580,ledges:[[216,326,68],[1149,1261,83],[2160,2270,74],[3186,3300,86]],wheels:[451,1630,2760],bridges:[[899,1081],[1850,2040],[2937,3127]],tunnels:[[573,852],[1320,1570],[2340,2675]],birds:[[650,794,'return'],[1400,1520,'sweep'],[2470,2600,'sweep']],extraBirds:[[1743,1815,'relay'],[2230,2310,'return']],hides:[680,1425,1764,2498],sand:392,speed:188},
 {finish:2380,speed:188,ledges:[[210,302,56],[1050,1140,60],[1930,2035,63]],tunnels:[[616,920],[1430,1680]],cats:[[650,855,678]],hides:[678],flax:1560,wheels:[1780]},
 {finish:3130,speed:188,ledges:[[215,305,60],[1290,1390,70],[2810,2920,77]],tunnels:[[870,1190],[2490,2720],[1870,2175]],wheels:[500,2280],bridges:[[1510,1695]],cats:[[900,1130,928],[1900,2130,1932]],hides:[928,1932],sand:738},
 {finish:3720,night:true,speed:188,ledges:[[225,330,64],[1540,1650,72],[3250,3360,84]],tunnels:[[636,950],[1850,2100],[2480,2830],[450,605]],wheels:[2290],bridges:[[1080,1270],[2940,3125]],cats:[[670,893,700],[2520,2790,2555]],birds:[[1790,1935,'return'],[3446,3565,'relay']],hides:[700,1780,1810,2555,3475],flax:540,sand:3175},
 {finish:1630,speed:188,ledges:[[242,319,53],[1150,1234,56]],tunnels:[[539,923]],butterflyMeadow:705}
];
// More variety after the introductory tracks. Never move an existing obstacle
// index; earlier saves and room rules retain the original edition.
const COURSE_VARIANTS=Object.freeze({
 5:{butterflyMeadow:1370,extraTime:4.5}, // Adventure trail: flowers on the dry bank.
 7:{flax:648,tunnels:[[568,703]],extraTime:2}, // Water wheel: seeds between river and wheel.
 8:{butterflyMeadow:1185,wheels:[1000],extraTime:5.5}, // Woodland clearing.
 10:{butterflyMeadow:1873,wideMeadow:true,flax:1192,tunnels:[[1114,1225]],extraTime:4.5}, // Second full meadow, with a burrow underneath.
 12:{sand:1280,extraTime:3}, // Cat corner: a safe sand bath between hazards.
 13:{butterflyMeadow:1795,tunnels:[[1725,1844]],extraTime:3} // Herb garden: butterflies on the riverbank.
});
function addCourseVariety(track,level,varied){
 const extra=varied&&COURSE_VARIANTS[level];
 if(!extra)return track;
 const {extraTime,wheels,tunnels,...details}=extra;
 return {...track,...details,variedCourses:true,...(wheels?{wheels:[...(track.wheels||[]),...wheels]}:{}),...(tunnels?{tunnels:[...track.tunnels,...tunnels]}:{})};
}
const LENGTHS=Object.freeze({short:0,regular:1,long:2,veryLong:4});
const lengthFor=value=>Object.hasOwn(LENGTHS,value)?value:'short';
const EXTENSIONS=[
 {span:520,ledges:[[158,242,53]]},
 {span:790,ledges:[[123,211,55],[628,718,66]],tunnels:[[271,595]]},
 {span:1100,ledges:[[123,215,59],[519,613,72],[900,997,67]],tunnels:[[264,483],[663,862]],birds:[[733,815]],hides:[494,779]},
 {span:940,ledges:[[184,270,57],[742,823,63]],wheels:[400],tunnels:[[510,692]]},
 {span:1050,ledges:[[150,240,62],[825,907,73]],bridges:[[357,535]],tunnels:[[586,783]]},
 {span:1320,ledges:[[143,242,65],[1104,1193,72]],wheels:[379],bridges:[[849,1033]],tunnels:[[515,768]],birds:[[570,705]],hides:[551,700]}
];
const extraStyles=[0,1,2,3,4,5,3,4,2,5,4,5,3,4,5,1];
const permutations=[0,24,-14,12];
const layoutCache=new Map;
function addPatrolCover(track){
 if(!track.birds?.length)return track;
 // Shorten burrows that used to run directly under the hunt area. Keep their
 // indices stable so an older save can step out instead of losing the run.
 const tunnels=track.tunnels.map(([a,b])=>{
  const crossing=track.birds.find(([from,to])=>a<to&&b>from&&a<from-30);
  return crossing?[a,Math.min(b,crossing[0]-22)]:[a,b];
 });
 const hides=new Set(track.hides||[]);
 for(const [a,b] of track.birds){
  for(const x of [a-12,a+(b-a)*.40,a+(b-a)*.76]){
   const place=Math.round(x);
   if(!track.ledges.some(([l,r])=>place>=l-5&&place<=r+5)&&
      !track.bridges?.some(([l,r])=>place>=l-12&&place<=r+12)&&
      !tunnels.some(([enter,exit])=>place>=enter-13&&place<=Math.min(exit,enter+38)))hides.add(place);
  }
 }
 return {...track,tunnels,hides:[...hides].sort((a,b)=>a-b)};
}
// The cabin itself occupies roughly 60 world units. Reserve clear ground
// around it and around both mouths of a tunnel, even after course extensions.
function spaceShelters(track){
 const hides=[...new Set((track.cats||[]).map(([, ,spot])=>spot))];
 const clear=x=>x>=96&&x<=track.finish-120&&
  hides.every(y=>Math.abs(x-y)>=112)&&
  track.tunnels.every(([a,b])=>Math.abs(x-a)>=64&&Math.abs(x-b)>=64)&&
  track.ledges.every(([a,b])=>x<a-48||x>b+45)&&
  (track.bridges||[]).every(([a,b])=>x<a-54||x>b+44)&&
  (track.wheels||[]).every(a=>x<a-58||x>a+122)&&
  [track.sand,track.flax,track.butterflyMeadow].every(a=>!Number.isFinite(a)||Math.abs(x-a)>=64);
 for(const [a,b] of [...(track.birds||[])].sort((p,q)=>p[0]-q[0])){
  // One visible refuge near the middle of a patrol. Prefer a designed
  // position when it is similarly useful rather than sprinkling extra ones.
  if(hides.some(x=>x>=a&&x<=b))continue;
  const mid=a+(b-a)*.44;
  const choices=Array.from({length:b-a-27},(_,i)=>a+16+i).filter(clear);
  choices.sort((x,y)=>(Math.abs(x-mid)-(track.hides?.includes(x)?14:0))-
   (Math.abs(y-mid)-(track.hides?.includes(y)?14:0))||x-y);
  if(choices.length){hides.push(choices[0]);continue;}
  // If a wall or water occupies the whole patrol, put the refuge in the
  // approach instead of obscuring the only tunnel mouth (Hamster-Rallye).
  for(let x=a-18;x>=a-146;x--)if(clear(x)){hides.push(x);break;}
 }
 return {...track,hides:hides.sort((a,b)=>a-b),spacedShelters:true};
}
function courseTrack(level,courseLength='short',varied=true,spaced=true){
 const base=TRACKS[level],count=LENGTHS[lengthFor(courseLength)];
 if(!base)return undefined;
 const key=level+':'+count+':'+Number(varied&&!!COURSE_VARIANTS[level])+':'+Number(spaced);
 if(layoutCache.has(key))return layoutCache.get(key);
 // Add new patrols after the historical indices, including extension birds.
 // An older save in the middle of a dive still points to the original zone.
 const withExtraBirds=track=>base.extraBirds?{...track,birds:[...(track.birds||[]),...base.extraBirds]}:track;
 const prepare=raw=>{const patched=addCourseVariety(addPatrolCover(withExtraBirds(raw)),level,varied);return spaced?spaceShelters(patched):patched;};
 if(!count){const original=prepare(base);layoutCache.set(key,original);return original;}
 const ext=EXTENSIONS[extraStyles[level]],variant={...base,finish:base.finish+count*ext.span};
 for(const k of ['ledges','tunnels','birds','hides','wheels','bridges'])variant[k]=[...(base[k]||[])];
 for(let i=0;i<count;i++){
  const origin=base.finish+i*ext.span,shift=permutations[i],offset=origin+shift;
  for(const [a,b,height] of ext.ledges)variant.ledges.push([a+offset,b+offset,height+(i%3)*3]);
  for(const key of ['tunnels','bridges'])for(const [a,b] of ext[key]||[])variant[key].push([a+offset,b+offset]);
  for(const [a,b] of ext.birds||[]){
   const pattern=level>=5?['return','relay','sweep','relay'][i]:null;
   variant.birds.push(pattern?[a+offset,b+offset,pattern]:[a+offset,b+offset]);
  }
  for(const key of ['hides','wheels'])for(const x of ext[key]||[])variant[key].push(x+offset);
 }
 const prepared=prepare(variant);layoutCache.set(key,prepared);return prepared;
}
let TRACK=courseTrack(0);
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const between=(v,a,b)=>v>=a&&v<=b;
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
const WALL_DISTANCE=18;
const EDGE_DISTANCE=14;
const BUTTERFLY_PAUSE=2.2;
const LEGACY_FLAX_PAUSE=1.65,FLAX_PAUSE=2.85,FLAX_REACH=22,SAND_ROLLS=2,SAND_PAUSE=2.40,SAND_REACH=29,SAND_SAYINGS=4;
const flaxPauseFor=track=>track?.legacyFlax?LEGACY_FLAX_PAUSE:FLAX_PAUSE;
const obstaclePhase=(p,until,duration)=>p[until]==null?null:clamp(1-(p[until]-p.elapsed)/duration,0,1);
const sandReady=(p,track)=>!p.sandBathed&&p.sandUntil==null&&p.y===0&&Math.abs(p.x-track.sand)<=SAND_REACH;
const tunnelEntry=(p,track)=>track.tunnels.findIndex(([a,b])=>between(p.x,a-13,Math.min(a+45,b-8)));
const WHEEL_EXIT=86;
const WHEEL_HOLD_SECONDS=3;
const WHEEL_TAP_GAIN=.17;
const WHEEL_TAP_GAP=.12;
const BRIDGE_PERIOD=3.55;
const BRIDGE_OPEN=1.15;
const bridgePhase=(sec,k)=>(sec+k*1.17)%BRIDGE_PERIOD;
function raftPose(sec,k,a,b){
 const phase=bridgePhase(sec,k),left=a+7,right=b-7, arrive=BRIDGE_OPEN+.82,leave=arrive+.46;
 let x=left;
 if(phase>=leave)x=mix(right,left,ease(clamp((phase-leave)/(BRIDGE_PERIOD-leave),0,1)));
 else if(phase>=arrive)x=right;
 else if(phase>=BRIDGE_OPEN)x=mix(left,right,ease((phase-BRIDGE_OPEN)/(arrive-BRIDGE_OPEN)));
 // The same deck edge drives both the visible signal and the boarding rule.
 const width=Math.min(67,(b-a)*.45);
 return {phase,x,width,left:x-width/2<=a+2,right:phase>=arrive&&phase<leave};
}
function atGate(x,g){return Math.abs(x-(g-WALL_DISTANCE))<.055;}
const TARGETS=Object.freeze({
 easy:Object.freeze([15,23,33,38,48,54,49,61,55,64,69,82,40,55,69,23]),
 normal:Object.freeze([12,18,27,29,40,44,38,49,44,52,55,67,32,46,57,18]),
 hard:Object.freeze([10.5,15.5,23,24,34,37,32,41,37,44,47,58,26,38,47,15]),
 extreme:Object.freeze([9.6,14,21.2,21.8,29,32,27,35,31,37,40,49,22,32,39,13.2])
});
const difficultyFor=value=>Object.hasOwn(TARGETS,value)?value:'normal';
const profileKey=name=>name.trim().normalize('NFKC').toLowerCase();
const HAMSTERS={
 Flocke:{pace:1,climb:1,grams:26,range:[20,30],species:'roborovski'},
 'Pünktchen':{pace:1,climb:1,grams:43,range:[34.5,58],species:'djungarian'},
 Kiesel:{pace:1.07,climb:1.16,grams:133,range:[100,160],species:'syrian'},
 'Ähre':{pace:1.03,climb:1.10,grams:330,range:[200,500],species:'field'}
};
const HAMSTER_UNLOCKS=Object.freeze({Flocke:0,'Pünktchen':3,Kiesel:6,'Ähre':9});
const OLD_HAMSTER_ORDER=Object.freeze(['Flocke','Pünktchen','Kiesel','Ähre']);
const unlockedHamsters=(level,prior=[])=>Object.keys(HAMSTER_UNLOCKS).filter(name=>CourseOrder.atMost(HAMSTER_UNLOCKS[name],level)||prior.includes(name));
function preserveOldRoster(profile){
 const earned=OLD_HAMSTER_ORDER.filter((name,index)=>profile.unlocked>=index&&profile.unlocked<HAMSTER_UNLOCKS[name]);
 return earned.length?{...profile,priorHamsters:earned}:profile;
}
const legacyHamsters={Bobby:'Flocke',Andy:'Pünktchen'};
const skinFor=fur=>Object.hasOwn(HAMSTERS,fur)?fur:legacyHamsters[fur]||'Flocke';
function migrateName(name){return Object.hasOwn(legacyHamsters,name)?legacyHamsters[name]:name;}
function isSkin(fur){return Object.hasOwn(HAMSTERS,fur)||Object.hasOwn(legacyHamsters,fur);}

const ADDED_TARGETS=Object.freeze({
 easy:Object.freeze([8,11,16,16,18.5,22]), normal:Object.freeze([6.7,9,13,13,15.4,19]), hard:Object.freeze([5.7,7.6,11.3,12.4,13.7,16]), extreme:Object.freeze([5,6.8,10.2,10.8,11.1,14])
});
const targetTime=(level,difficulty,courseLength='short',varied=true,longFlax=true)=>{
 const kind=difficultyFor(difficulty),sandTime=Number.isFinite(TRACKS[level]?.sand)?SAND_PAUSE-1.10:0;
 const flaxTime=longFlax&&Number.isFinite((varied?COURSE_VARIANTS[level]?.flax:undefined)??TRACKS[level]?.flax)?FLAX_PAUSE-LEGACY_FLAX_PAUSE:0;
 const value=flaxTime+TARGETS[kind][level]+ADDED_TARGETS[kind][extraStyles[level]]*LENGTHS[lengthFor(courseLength)]+sandTime+(varied?(COURSE_VARIANTS[level]?.extraTime??0):0);
 return Math.round(value*10)/10;
};
const hundredths=seconds=>Math.round(seconds*100);
const meetsTarget=(seconds,level,difficulty,courseLength,varied=true,longFlax=true)=>Number.isFinite(seconds)&&seconds>=0&&hundredths(seconds)<=hundredths(targetTime(level,difficulty,courseLength,varied,longFlax));
const DIFFICULTY_ORDER=['easy','normal','hard','extreme'];
function respectDifficultyFloor(chosen,floor){
 return DIFFICULTY_ORDER.includes(floor)&&DIFFICULTY_ORDER.indexOf(difficultyFor(chosen))<DIFFICULTY_ORDER.indexOf(floor)?floor:difficultyFor(chosen);
}
function emptyProgress(){return {unlocked:0,best:{easy:[],normal:[],hard:[],extreme:[]}};}
function migratePoints(scores){
 const legacy=new Map;
 for(const [name,points] of scores)if(typeof name==='string'&&Number.isFinite(points)&&points>=2){
  legacy.set(profileKey(name),{...emptyProgress(),unlocked:points>=6?2:1});
 }
 return legacy;
}
const recordKey=(difficulty,courseLength)=>lengthFor(courseLength)==='short'?difficultyFor(difficulty):lengthFor(courseLength)+':'+difficultyFor(difficulty);
function applyFinish(previous,seconds,level,difficulty,courseLength,varied=true){
 const next={...previous,best:{...previous.best}};
 const key=recordKey(difficulty,courseLength),times=[...(next.best[key]||[])];
 const prior=times[level],time=hundredths(seconds)/100;
 if(prior==null||time<prior)times[level]=time;
 next.best[key]=times;
 if(meetsTarget(seconds,level,difficulty,courseLength,varied))next.unlocked=CourseOrder.max(next.unlocked,CourseOrder.next(level)??level);
 return next;
}

function startClimb(p,id){p.climb=id;p.motion=0;p.face=1;p.moving=true;}
function startDrop(p,safe){
 p.drop=p.ledge;p.ledge=-1;p.dropX=p.x;p.safe=safe;p.face=1;p.motion=0;p.moving=true;
}
function validResume(a){
 const track=Number.isInteger(a?.level)?courseTrack(a.level,a.courseLength,a.variedCourses===true,a.spacedShelters===true):null;
 if(!track||a.v!==1||!['solo','duo','cpu'].includes(a.mode)||!Number.isFinite(a.elapsed)||a.elapsed<0||
    !Array.isArray(a.players))return null;
 const n=a.players.length;
 if(a.countdown!=null&&(!Number.isFinite(a.countdown)||a.countdown<0||a.countdown>3))return null;
 if(a.mode==='duo'&&a.duel){
  if(n<2||n>8||!Number.isInteger(a.duel.turn)||a.duel.turn<0||a.duel.turn>=n||
     !Array.isArray(a.duel.traces)||a.duel.traces.length!==n)return null;
 }else if(n!==(a.mode==='solo'?1:2))return null;
 const index=(n,length)=>Number.isInteger(n)&&n>=-1&&n<length;
 for(const p of a.players){
  if(!p||typeof p.name!=='string'||p.name.length>24||!isSkin(p.fur)||
     !Number.isFinite(p.x)||!between(p.x,0,track.finish)||!Number.isFinite(p.y)||!between(p.y,-55,p.effect==='eagle'?145:100)||
     !Number.isFinite(p.elapsed)||p.elapsed<0||!Number.isFinite(p.slow)||p.slow<0||
     !(p.finished===null||(Number.isFinite(p.finished)&&p.finished>=0))||
     !index(p.tunnel,track.tunnels.length)||!['climb','ledge','drop'].every(k=>index(p[k],track.ledges.length)))return null;
  if(!index(p.wheel??-1,track.wheels?.length||0)||!index(p.bridge??-1,track.bridges?.length||0))return null;
  if(p.wheel>=0&&(!Number.isFinite(p.wheelCharge)||!between(p.wheelCharge,0,1)||![-1,0,1].includes(p.wheelAxis)||!Number.isFinite(p.wheelTap)))return null;
  if(p.bridge>=0&&(!Number.isFinite(p.motion)||!between(p.motion,0,1)))return null;
  if(!index(p.eagle??-1,track.birds?.length||0))return null;
  if(p.eagleRetreat!=null&&(!index(p.eagleRetreat.zone,track.birds?.length||0)||p.eagleRetreat.zone<0||!Number.isFinite(p.eagleRetreat.x)||!Number.isFinite(p.eagleRetreat.at)||!Number.isFinite(p.eagleRetreat.takeoff)||!between(p.eagleRetreat.takeoff,0,1)||![-1,1].includes(p.eagleRetreat.dir)))return null;
  if(p.eagle>=0&&!['eagleTime','eagleAim','eagleFrom'].every(k=>Number.isFinite(p[k])))return null;
  if(!index(p.cat??-1,track.cats?.length||0)||!index(p.catCover??-1,track.cats?.length||0))return null;
  if(p.cat>=0&&!Number.isFinite(p.catAt))return null;
  if(p.catCover>=0&&(!p.hidden||!Number.isFinite(p.catHideUntil)))return null;
  if(p.catTurn!=null&&(!index(p.catTurn.zone,track.cats?.length||0)||p.catTurn.zone<0||!Number.isFinite(p.catTurn.at)||!Number.isFinite(p.catTurn.x)))return null;
  if(p.catPassed!=null&&(!Array.isArray(p.catPassed)||p.catPassed.length>(track.cats?.length||0)||!p.catPassed.every(k=>k>=0&&index(k,track.cats.length))))return null;
  if(p.butterflyUntil!=null&&((a.level!==4&&!Number.isFinite(track.butterflyMeadow))||p.butterflySeen!==true||!Number.isFinite(p.butterflyUntil)||!between(p.butterflyUntil,p.elapsed,p.elapsed+BUTTERFLY_PAUSE+1e-8)))return null;
  if(p.butterflySeen!=null&&((a.level!==4&&!Number.isFinite(track.butterflyMeadow))||p.butterflySeen!==true))return null;
  if(p.flaxUntil!=null&&(!Number.isFinite(track.flax)||!Number.isFinite(p.flaxUntil)||!between(p.flaxUntil,p.elapsed,p.elapsed+FLAX_PAUSE+1e-8)))return null;
  if(p.sandUntil!=null&&(!Number.isFinite(track.sand)||!Number.isFinite(p.sandUntil)||!between(p.sandUntil,p.elapsed,p.elapsed+SAND_PAUSE+1e-8)))return null;
  if(p.sandQuote!=null&&(!Number.isInteger(p.sandQuote)||p.sandQuote<0||p.sandQuote>=SAND_SAYINGS))return null;
  if(p.sandBathed!=null&&(!Number.isFinite(track.sand)||p.sandBathed!==true))return null;
  if(p.flaxEaten!=null&&(!Number.isFinite(track.flax)||p.flaxEaten!==true))return null;
  if(p.raceFit!=null&&(!Number.isFinite(p.raceFit)||!between(p.raceFit,.78,1)))return null;
  if(p.effect!=null&&(!['eagle','water','cat'].includes(p.effect)||!Number.isFinite(p.effectTime)||!Number.isFinite(p.failedAt)))return null;
  if(p.waterFalls!=null&&(!Number.isSafeInteger(p.waterFalls)||p.waterFalls<0))return null;
  if(p.waterWait!=null&&p.waterWait!==true)return null;
  if(p.waterBank!=null&&(!Number.isFinite(p.waterBank)||!between(p.waterBank,0,track.finish)))return null;
  if(p.failedY!=null&&(!Number.isFinite(p.failedY)||!between(p.failedY,0,100)))return null;
  if(['climb','ledge','drop','tunnel','wheel','bridge'].filter(k=>p[k]>=0).length>1)return null;
 }
 return a;
}
const racePointTypes={drop:'climbPoint',tunnel:'tunnelPoint',wheel:'wheelPoint',bridge:'bridgePoint'};
function collectRacePoint(before,p){
 if(p.cpu||p.caught||p.effect)return null;
 for(const [field,label] of Object.entries(racePointTypes)){
  const index=before[field];if(!(index>=0)||p[field]!==-1)continue;
  if(field==='drop'&&p.land<=0)continue;
  const key=field+':'+index,rewards=p.rewards??=[];
  if(rewards.includes(key))continue;
  rewards.push(key);return label;
 }
 return null;
}
function racePointGain(p,level,difficulty,length,varied=true,longFlax=true){
 if(p.cpu)return 0;
 const completed=p.finished!==null&&!p.caught;
 return (p.rewards?.length||0)+(completed?2+(meetsTarget(p.finished,level,difficulty,length,varied,longFlax)?2:0):0);
}
function restoreRacePoints(value,track){
 if(!Array.isArray(value))return [];
 const limits={drop:track.ledges.length,tunnel:track.tunnels.length,wheel:track.wheels?.length||0,bridge:track.bridges?.length||0};
 return [...new Set(value.filter(key=>{
  if(typeof key!=='string')return false;
  const m=/^(drop|tunnel|wheel|bridge):(0|[1-9]\d{0,2})$/.exec(key);
  return !!m&&Number(m[2])<limits[m[1]];
 }))];
}
function restoreRacer(p){
 const copy={...racer(p.name,p.cpu,p.fur),...p,fur:skinFor(p.fur)};
 clearShelterPeek(copy);delete copy.shelterLock;
 copy.rewards=restoreRacePoints(p.rewards,TRACK);
 if(!Number.isFinite(TRACK.butterflyMeadow)){delete copy.butterflySeen;delete copy.butterflyUntil;}
 if(p.name===p.fur)copy.name=migrateName(p.name);
 // Legacy saves have height but no animation phase. Continue from that height.
 if(!Number.isFinite(p.motion)){
  if(p.climb>=0)copy.motion=clamp(p.y/TRACK.ledges[p.climb][2],0,.95);
  if(p.drop>=0)copy.motion=clamp(1-p.y/TRACK.ledges[p.drop][2],0,.95);
 }
 if(!Number.isFinite(p.dropX))copy.dropX=p.x;
 if(copy.tunnel>=0&&copy.x>=TRACK.tunnels[copy.tunnel][1]){copy.tunnel=-1;copy.y=0;}
 return copy;
}
function racer(name,cpu=false,fur=name){return {name,fur:skinFor(fur),cpu,caught:false,hidden:false,x:0,y:0,tunnel:-1,climb:-1,ledge:-1,drop:-1,slow:0,safe:false,finished:null,moving:false,elapsed:0,motion:0,face:1,dropX:0,land:0,step:0,wheel:-1,wheelCharge:0,wheelAxis:0,wheelTap:-1,bridge:-1,eagle:-1,eagleFrom:0,eagleAim:0,eagleDir:1,eagleTime:0,eagleUntil:0,effect:null,effectTime:0,failedAt:0,failure:null};}
const PREDATOR_READ_TIME=5;
const predatorSetDownAt=kind=>kind==='eagle'?2.10:1.90;
const CAT_POUNCE=1.04,CAT_LEAP=.38,CAT_HIDE_TIME=1.12,CAT_EXIT_TIME=predatorSetDownAt('cat')+PREDATOR_READ_TIME;
const SHELTER_REACH=24,SHELTER_PEEK=.38,SHELTER_GLANCE=1.15;
const WATER_RECOVERY_TIME=10,WATER_SPLASH_END=.72,WATER_RING_DROP=2.40,WATER_GRIP=3.10,WATER_CLIMB_END=4.82;
const WATER_SOUND_CUES=Object.freeze([
 [.63,'waterPaddle'],[1.20,'waterPaddle'],[1.81,'waterPaddle'],[2.54,'waterPaddle'],
 [WATER_GRIP,'ringSplash'],[WATER_CLIMB_END-.12,'shoreDrip'],
 [WATER_CLIMB_END+.12,'waterShake'],[WATER_CLIMB_END+1.16,'waterShake'],
 [WATER_CLIMB_END+2.35,'waterShakeSoft'],[WATER_CLIMB_END+3.68,'waterShakeSoft']
]);
const EAGLE_PERIOD=6.9,EAGLE_FLY=3.55,DIVE_TIME=.60,EAGLE_EXIT_TIME=predatorSetDownAt('eagle')+PREDATOR_READ_TIME;
const EAGLE_SHADOW=22;
const EAGLE_PATTERNS={
 return:{period:5.7,start:0,overhang:97,altitude:.53},
 sweep:{period:4.65,start:.12,overhang:85,altitude:.42},
 relay:{period:6.25,start:.54,overhang:106,altitude:.61}
};
function birdFlight(sec,k,a,b,pattern){
 const shape=EAGLE_PATTERNS[pattern];
 if(!shape){
  const phase=(sec+k*2.17)%EAGLE_PERIOD;
  return {visible:phase<EAGLE_FLY,x:mix(a-110,b+120,clamp(phase/EAGLE_FLY,0,1)),phase,
   direction:1,altitude:.66+.18*Math.cos(phase*1.35),turn:0};
 }
 // Smooth turnarounds outside the hunting zone create a real return pass.
 // Keep the entire loop on-screen when in camera range; adjacent birds may
 // be visible together, but each retains its own ground zone and timing.
 const {period,start,overhang,altitude}=shape;
 const phase=(sec+k*.83+period*start)%period, angle=phase/period*Math.PI*2;
 const heading=Math.sin(angle), progress=(1-Math.cos(angle))*.5;
 return {visible:true,x:mix(a-overhang,b+overhang,progress),phase,
  direction:heading>=0?1:-1,altitude:clamp(altitude+.27*Math.abs(Math.cos(angle))+.07*heading,0,1),
  turn:clamp(1-Math.abs(heading)*2.8,0,1)};
}
// A dark ground shadow marks the full active reach, including both edges.
const birdThreat=(fly,a,b)=>fly.visible&&fly.x>=a&&fly.x<=b;
const birdShadowHits=(x,fly,a,b,padding=0)=>birdThreat(fly,a,b)&&Math.abs(fly.x-x)<=EAGLE_SHADOW+padding;
function shelterAt(p,track,reach=SHELTER_REACH){
 let nearest=null,best=reach;
 for(const x of track.hides||[]){const distance=Math.abs(p.x-x);if(distance<=best){nearest=x;best=distance;}}
 return nearest;
}
function shelterNear(p,track){return shelterAt(p,track,18)!==null;}
function availableShelter(p,track){
 if(p.y!==0||p.tunnel>=0||p.climb>=0||p.drop>=0||p.wheel>=0||p.bridge>=0||p.effect||p.flaxUntil!=null||p.sandUntil!=null||p.butterflyUntil!=null)return null;
 const cover=catCoverAt(p,track);
 if(cover>=0)return track.cats[cover][2];
 if(track.ledges.some(([a])=>atGate(p.x,a))||track.wheels?.some(a=>atGate(p.x,a)))return null;
 return (p.cat??-1)<0&&catZoneAt(p,track)<0?shelterAt(p,track):null;
}
function shelterDanger(p,track){
 if(p.catCover>=0&&p.elapsed+1e-8<p.catHideUntil)return true;
 return (track.birds||[]).some(([a,b,pattern],k)=>{
  if(p.eagleRetreat?.zone===k)return true;
  if(!between(p.x,a-58,b+58))return false;
  return [0,.16,.32].some(t=>birdShadowHits(p.x+8+t*64,birdFlight(p.elapsed+t,k,a,b,pattern),a,b,14));
 });
}
function clearShelterPeek(p){delete p.shelterPeekUntil;delete p.shelterHold;}
function enterShelter(p,track,cover,spot){
 clearShelterPeek(p);
 if(cover>=0){
  const {at}=catPose(p,track,cover);
  p.catTurn={zone:cover,at:p.elapsed,x:at};
  p.catCover=cover;p.catHideUntil=p.elapsed+CAT_HIDE_TIME;
  delete p.cat;delete p.catAt;delete p.catFrom;delete p.catSide;
 }
 if(spot!==null)p.x=spot;
 p.hidden=true;duckFromBird(p,track);
}
function birdAhead(p,track=TRACK){
 return p.eagle>=0||(!p.hidden&&p.tunnel<0&&(track.birds||[]).some(([a,b,pattern],k)=>{
  if(!between(p.x,a-52,b+52))return false;
  const fly=birdFlight(p.elapsed,k,a,b,pattern);return fly.visible&&Math.abs(fly.x-p.x)<95;
 }));
}
function safeForBirds(p,track,pace){
 const speed=track.speed*pace;
 for(const [k,[a,b,pattern]] of (track.birds||[]).entries()){
  if(!between(p.x,a-45,a-EAGLE_SHADOW+1))continue;
  const crossing=(b+EAGLE_SHADOW-p.x)/speed+.12;
  for(let t=0;t<=crossing;t+=.055){
   const x=p.x+speed*t,f=birdFlight(p.elapsed+t,k,a,b,pattern);
   if(birdShadowHits(x,f,a,b,16))return false;
  }
 }
 return true;
}
function safeForBridge(p,track,pace){
 for(const [k,[a,b]] of (track.bridges||[]).entries()){
  const distance=a-WALL_DISTANCE-p.x;
  if(distance>=-.06&&distance<=19){
   const atBank=p.elapsed+Math.max(0,distance)/(track.speed*pace);
   if(!raftPose(atBank,k,a,b).left)return false;
  }
 }
 return true;
}
function catCoverAt(p,track){
 return (track.cats||[]).findIndex(([, ,spot],k)=>!p.catPassed?.includes(k)&&Math.abs(p.x-spot)<=SHELTER_REACH);
}
function catIdle(k,elapsed,[a,b]){
 // A continuous surface patrol: the shelter and tunnel entrances do not stop the cat.
 const angle=(elapsed+k*.73)*1.58;
 return {at:mix(a-20,b+25,.5+.5*Math.cos(angle)),face:Math.sin(angle)>0?-1:1,style:'stalk',lift:0};
}
function catPose(p,track,k,elapsed=p.elapsed){
 const zone=track.cats[k],spot=zone[2];
 if(p.cat===k&&Number.isFinite(p.catAt)){
  const age=Math.max(0,p.elapsed-p.catAt),leap=clamp((age-CAT_POUNCE+CAT_LEAP)/CAT_LEAP,0,1);
  const from=p.catFrom??catIdle(k,p.catAt,zone).at,side=p.catSide??1;
  const windup=CAT_POUNCE-CAT_LEAP,creep=ease(clamp(age/windup,0,1));
  // Approach from the actual side, then land within the capture distance. Never
  // mirror the cat across the runner or clamp it against one end of the patrol.
  const windupAt=p.x+side*64;
  const at=leap?mix(windupAt,p.x+side*16,ease(leap)):mix(from,windupAt,creep);
  return {at,face:-side,style:leap?'jump':age<.37?'stalk':'crouch',lift:Math.sin(leap*Math.PI)*36};
 }
 if(p.catTurn?.zone===k){
  const age=Math.max(0,elapsed-p.catTurn.at),fade=1-clamp((age-CAT_HIDE_TIME)/.36,0,1);
  return {at:p.catTurn.x+age*195,face:1,style:'stalk',lift:0,visible:fade>0,fade};
 }
 if(p.catPassed?.includes(k))return {at:spot,visible:false};
 return catIdle(k,elapsed,zone);
}
const catZoneAt=(p,track)=>(track.cats||[]).findIndex(([a,b],k)=>!p.catPassed?.includes(k)&&between(p.x,a,b));
function watchCat(p,track){
 if(p.cat>=0){
  if(p.elapsed-p.catAt+1e-8>=CAT_POUNCE){beginRecovery(p,'cat');return true;}
  return false;
 }
 const zone=catZoneAt(p,track);
 if(zone>=0){
  const from=catIdle(zone,p.elapsed,track.cats[zone]).at;
  p.cat=zone;p.catAt=p.elapsed;p.catFrom=from;p.catSide=from>=p.x?1:-1;
 }
 return false;
}
function failureKey(p){return 'runnerOut';}
function beginRecovery(p,kind){
 p.failedY=Math.max(0,p.y);p.effect=kind;p.effectTime=0;p.failedAt=p.x;
 if(kind==='water'){p.waterBank=p.x-18;p.waterFalls=Math.min(Number.MAX_SAFE_INTEGER,(p.waterFalls??0)+1);}
 delete p.flaxUntil;delete p.sandUntil;delete p.butterflyUntil;
 p.bridge=-1;p.climb=-1;p.ledge=-1;p.drop=-1;p.wheel=-1;p.moving=false;
}
function animateRecovery(p,dt){
 const water=p.effect==='water',flying=p.effect==='eagle';
 const duration=water?WATER_RECOVERY_TIME:flying?EAGLE_EXIT_TIME:CAT_EXIT_TIME;
 const t=p.effectTime=Math.min(duration,p.effectTime+dt);p.moving=false;
 if(water){
  const bank=p.waterBank??Math.max(0,p.failedAt-18),edge=p.failedAt;
  // After the splash the hamster paddles near the bank before the ring
  // arrives. All phases stay inside the same ten-second penalty.
  if(t<WATER_SPLASH_END){
   const q=ease(t/WATER_SPLASH_END);
   p.x=edge+46*q;p.y=-24*q;
  }else if(t<WATER_GRIP){
   const q=(t-WATER_SPLASH_END)/(WATER_GRIP-WATER_SPLASH_END);
   const tremble=Math.sin(q*Math.PI);
   p.x=edge+46-7*q+3.4*Math.sin(q*Math.PI*5)*tremble;
   p.y=-24+3*Math.sin(q*Math.PI*9)*tremble;
  }else if(t<WATER_CLIMB_END){
   const q=ease((t-WATER_GRIP)/(WATER_CLIMB_END-WATER_GRIP));
   p.x=mix(edge+39,bank,q);p.y=mix(-24,0,q)+Math.sin(q*Math.PI)*21;
  }else{p.x=bank;p.y=0;}
  if(t>=duration){
   p.effect=null;p.effectTime=0;p.waterWait=true;p.land=.12;delete p.waterBank;
  }
  return;
 }
 const arrival=predatorSetDownAt(p.effect);
 const q=ease(clamp((t-.18)/(arrival-.18),0,1));
 const startY=p.failedY??0;
 p.x=p.failedAt*(1-q);
 p.face=t>=arrival?1:q>0?-1:p.face;
 const lift=27*ease(clamp(t/.38,0,1))*(1-q);
 p.y=t>=arrival?0:flying?mix(startY,0,q)+lift+Math.sin(q*Math.PI)*(65-startY*.4):startY*(1-ease(clamp(t/.36,0,1)));
 if(t>=duration){
  // The trip costs time and distance, but never ends the run. Keep earned
  // points and one-off food/sand actions; only reset the live obstacles.
  p.x=0;p.y=0;p.face=1;p.effect=null;p.effectTime=0;p.eagle=-1;p.eagleUntil=p.elapsed+.8;p.land=.14;
  for(const key of ['cat','catAt','catFrom','catSide','catTurn','catPassed','failedY'])delete p[key];
 }
}
const EAGLE_RETREAT=.95;
function duckFromBird(p,track){
 if(p.eagle<0)return;
 if(!track.legacyBirds){
  const q=clamp(p.eagleTime/DIVE_TIME,0,1);
  p.eagleRetreat={zone:p.eagle,at:p.elapsed,x:mix(p.eagleFrom,p.eagleAim,q),dir:p.eagleDir===-1?-1:1,takeoff:q};
 }
 p.eagle=-1;p.eagleUntil=p.elapsed+EAGLE_RETREAT;
}
function watchEagle(p,dt,track){
 if(p.eagle>=0){
  p.eagleTime+=dt;
  if(!track.legacyBirds||p.eagleTime<DIVE_TIME-.19)p.eagleAim=p.x;
  // Reaching a refuge is checked before the dive updates. An exposed runner
  // cannot outrun the last frames simply by leaving the patrol's rectangle.
  if(p.eagleTime+1e-8>=DIVE_TIME){
   if(!track.legacyBirds||Math.abs(p.x-p.eagleAim)<64){beginRecovery(p,'eagle');return true;}
   p.eagle=-1;p.eagleUntil=p.elapsed+EAGLE_RETREAT;
  }
  return false;
 }
 if(p.elapsed<p.eagleUntil&&!p.eagleRetreat)return false;
 const seen=(track.birds||[]).findIndex(([a,b,pattern],k)=>{
  if(p.eagleRetreat?.zone===k)return false;
  const f=birdFlight(p.elapsed,k,a,b,pattern);
  return track.legacyBirds?between(p.x,a,b)&&f.visible&&Math.abs(f.x-p.x)<=EAGLE_SHADOW:birdShadowHits(p.x,f,a,b);
 });
 if(seen>=0){
  const [a,b,pattern]=track.birds[seen],flight=birdFlight(p.elapsed,seen,a,b,pattern);
  p.eagle=seen;p.eagleTime=0;p.eagleAim=p.x;p.eagleFrom=flight.x;p.eagleDir=flight.direction;
 }
 return false;
}
function advanceWheel(p,dt,input,track){
 const start=track.wheels[p.wheel];
 const axis=input.pulseLeft!==input.pulseRight?(input.pulseLeft?-1:input.pulseRight?1:0):0;
 let impulse=0;
 if(axis&&p.elapsed-p.wheelTap+1e-8>=WHEEL_TAP_GAP&&axis!==p.wheelAxis){
  impulse=WHEEL_TAP_GAIN;p.wheelTap=p.elapsed;p.wheelAxis=axis;
 }
 const held=input.right&&!input.left?dt/WHEEL_HOLD_SECONDS:0;
 p.wheelCharge=Math.min(1,p.wheelCharge+impulse+held);
 p.moving=impulse>0||held>0||p.elapsed-p.wheelTap<.23;
 if(p.moving)p.step+=dt*31;
 if(p.wheelCharge>=1){
  p.x=start+WHEEL_EXIT;p.y=0;p.wheel=-1;p.wheelCharge=0;p.land=.18;
 }
}
function advanceBridge(p,dt,track){
 const [a,b]=track.bridges[p.bridge],pose=raftPose(p.elapsed,p.bridge,a,b);
 const dest=pose.right?b+15:pose.x;
 p.x+=clamp(dest-p.x,-dt*380,dt*380);
 p.y=4;p.moving=true;p.step+=dt*20;
 if(pose.right&&p.x>=b+15-.05){p.x=b+15;p.y=0;p.bridge=-1;p.motion=0;p.land=.15;}
}
function scriptedWheel(p,dt){
 if(p.elapsed-p.wheelTap+dt+1e-8<WHEEL_TAP_GAP)return {};
 return p.wheelAxis===1?{pulseLeft:true}:{pulseRight:true};
}
function advance(p,dt,i,track=TRACK){
 if(p.caught||p.finished!==null)return;
 p.elapsed+=dt;p.slow=Math.max(0,p.slow-dt);p.land=Math.max(0,p.land-dt);p.moving=false;
 if(p.eagleRetreat&&p.elapsed>=p.eagleRetreat.at+EAGLE_RETREAT)delete p.eagleRetreat;
 if(p.effect){animateRecovery(p,dt);return;}
 if(p.waterWait){if(i.right||i.pulseRight)return;delete p.waterWait;}
 if(p.wheel>=0){advanceWheel(p,dt,i,track);return;}
 if(p.bridge>=0){advanceBridge(p,dt,track);return;}
 if(!i.up||Math.abs(p.x-p.shelterLock)>SHELTER_REACH)delete p.shelterLock;
 let leftShelter=false;
 if(p.hidden){
  if(i.left||i.down){clearShelterPeek(p);return;}
  if(i.right||i.pulseRight){
   p.shelterPeekUntil=p.elapsed+SHELTER_GLANCE;
   if(i.right)p.shelterHold??=p.elapsed;
  }
  if(!i.right)delete p.shelterHold;
  if(!i.right||p.elapsed-p.shelterHold+1e-8<SHELTER_PEEK||shelterDanger(p,track))return;
  p.hidden=false;leftShelter=true;if(i.up)p.shelterLock=shelterAt(p,track);clearShelterPeek(p);
  if(p.catCover>=0){(p.catPassed??=[]).push(p.catCover);delete p.catCover;delete p.catHideUntil;}
 }
 if(!leftShelter&&p.tunnel<0&&p.y===0&&p.climb<0&&p.drop<0&&(i.up||i.down)){
  const cover=catCoverAt(p,track),entry=tunnelEntry(p,track),spot=availableShelter(p,track);
  // A deliberate up action chooses the visible shelter. The old down action
  // remains compatible, and still prefers a tunnel at overlapping entrances.
  if(i.up&&!p.cpu&&spot!==null&&p.shelterLock!==spot&&(!i.down||cover>=0||entry<0)){
   enterShelter(p,track,cover,spot);return;
  }
  if(i.down&&cover>=0){
   enterShelter(p,track,cover,null);return;
  }
  if(i.down&&entry>=0){
   p.tunnel=entry;
   if(!track.legacyBirds)duckFromBird(p,track);else p.eagle=-1;
   p.x=Math.max(p.x,track.tunnels[entry][0]);
   delete p.cat;delete p.catAt;delete p.catFrom;delete p.catSide;return;
  }
  if(i.down&&spot!==null&&shelterNear(p,track)){
   enterShelter(p,track,-1,null);return;
  }
 }
 if(p.tunnel>=0){
  const [a,b]=track.tunnels[p.tunnel];p.x=Math.min(b,p.x+dt*420);p.y=-46*Math.pow(Math.sin(Math.PI*(p.x-a)/(b-a)),.55);p.moving=true;p.step+=dt*31;
  if(p.x>=b){p.y=0;p.tunnel=-1}return;
 }
 if(watchEagle(p,dt,track)||watchCat(p,track))return;
 if(p.butterflyUntil!=null){
  if(p.elapsed>=p.butterflyUntil)delete p.butterflyUntil;
  return;
 }
 if(p.flaxUntil!=null){
  if(p.elapsed>=p.flaxUntil){delete p.flaxUntil;p.flaxEaten=true;}
  return;
 }
 if(p.sandUntil!=null){
  if(p.elapsed>=p.sandUntil){delete p.sandUntil;p.sandBathed=true;}
  return;
 }
 if(p.climb>=0){
  const [a,,height]=track.ledges[p.climb];
  p.motion=clamp(p.motion+dt/((.48+height/240)*HAMSTERS[skinFor(p.fur)].climb),0,1);
  p.y=height*ease(p.motion);
  p.x=mix(a-WALL_DISTANCE,a+8,ease(clamp((p.motion-.48)/.52,0,1)));
  p.moving=true;
  if(p.motion>=1){p.ledge=p.climb;p.climb=-1;p.motion=0;}
  return;
 }
 if(p.drop>=0){
  const [,b,height]=track.ledges[p.drop];
  p.motion=clamp(p.motion+dt/(p.safe?.48:.40),0,1);
  p.x=mix(p.dropX,b+(p.safe?42:25),ease(p.motion));
  p.y=height*(1-p.motion*p.motion)+Math.sin(Math.PI*p.motion)*(p.safe?10:4);
  p.moving=true;
  if(p.motion>=1){p.y=0;p.drop=-1;p.motion=0;p.land=.23;if(!p.safe)p.slow=.72;}
  return;
 }
 if(i.down&&sandReady(p,track)){
  p.x=track.sand;p.face=1;p.sandUntil=p.elapsed+SAND_PAUSE;p.sandQuote=Math.floor(Math.random()*SAND_SAYINGS);return;
 }
 const dir=Number(!!i.right)-Number(!!i.left), speed=track.speed*HAMSTERS[skinFor(p.fur)].pace*(p.raceFit??1)*(p.slow?.37:1)*(i.pace||1);
 if(p.ledge>=0){
  const [a,b]=track.ledges[p.ledge];
  if(i.down&&p.x>=b-EDGE_DISTANCE){startDrop(p,true);return;}
  if(dir){
   p.x=clamp(p.x+dir*dt*speed,a,b);p.moving=true;p.face=dir;p.step+=dt*22;
   if(p.x>=b)startDrop(p,false);
  }
  return;
 }
 const next=clamp(p.x+dir*dt*speed,0,track.finish);
 if(dir>0&&Number.isFinite(track.sand)&&!p.sandBathed&&p.x<=track.sand&&next>=track.sand){
  p.x=track.sand;p.face=1;return;
 }
 const flower=track.butterflyMeadow;
 if(dir>0&&Number.isFinite(flower)&&!p.butterflySeen&&p.x<=flower&&next>=flower){
  p.x=flower;p.face=1;p.butterflySeen=true;p.butterflyUntil=p.elapsed+BUTTERFLY_PAUSE;return;
 }
 const flaxGate=track.flax-FLAX_REACH;
 if(dir>0&&Number.isFinite(track.flax)&&!p.flaxEaten&&p.x<=flaxGate&&next>=flaxGate){
  p.x=flaxGate;p.face=1;p.flaxUntil=p.elapsed+flaxPauseFor(track);return;
 }
 const approaches=(a)=>p.x<=a-WALL_DISTANCE+.05&&next>=a-WALL_DISTANCE-.05;
 const wheel=track.wheels?.findIndex(approaches)??-1;
 if(wheel>=0){
  const first=track.wheels[wheel];p.x=first-WALL_DISTANCE;
  if(i.up){p.wheel=wheel;p.wheelCharge=0;p.wheelAxis=0;p.wheelTap=p.elapsed-WHEEL_TAP_GAP;p.x=first+30;p.y=9;p.face=1;}
  return;
 }
 const bridge=track.bridges?.findIndex(([a])=>approaches(a))??-1;
 if(bridge>=0){
  const [a,b]=track.bridges[bridge];
  // Check when the runner reaches the edge, including the frame that showed the green arrow.
  const step=Math.max(0,a-WALL_DISTANCE-p.x)/speed;
  const arrival=p.elapsed-dt+Math.min(dt,step);
  p.x=a-WALL_DISTANCE;
  if(dir>0||(!i.left&&i.pulseRight)){
   if(raftPose(arrival,bridge,a,b).left||raftPose(p.elapsed,bridge,a,b).left){p.bridge=bridge;p.motion=0;p.face=1;}
   else beginRecovery(p,'water');
  }
  return;
 }
 const wall=track.ledges.findIndex(([a])=>p.x<=a-WALL_DISTANCE+.05&&next>=a-WALL_DISTANCE-.05);
 if(wall>=0){
  p.x=track.ledges[wall][0]-WALL_DISTANCE;
  if(i.up)startClimb(p,wall);
  return;
 }
 if(dir<0&&(track.ledges.some(([,b])=>p.x>=b&&next<b)||
    track.wheels?.some(a=>p.x>=a+WHEEL_EXIT&&next<a+WHEEL_EXIT)||
    track.bridges?.some(([,b])=>p.x>=b+15&&next<b+15)))return;
 p.moving=next!==p.x;p.x=next;if(p.moving){p.face=dir;p.step+=dt*(p.slow?12:22);}
 if(p.x>=track.finish)p.finished=p.elapsed;
}
function idealTime(level,courseLength,fur='Flocke'){
 const track=courseTrack(level,courseLength);
 if(!track)return null;
 const p=racer(fur,false,fur), step=.002;
 // Fly through the earliest legal entries and hop at the first safe edge.
 // This is a reproducible clean-run reference, not a certified world record.
 for(let n=0;n<110000&&p.finished===null&&!p.caught;n++){
  if(p.wheel>=0){advance(p,step,{...scriptedWheel(p,step),right:true},track);continue;}
  const edge=p.ledge>=0&&p.x>=track.ledges[p.ledge][1]-EDGE_DISTANCE;
  const entry=!p.hidden&&p.ledge<0&&track.tunnels.some(([a,b])=>between(p.x,a-13,Math.min(a+45,b-8)));
  const pace=HAMSTERS[skinFor(p.fur)].pace;
  const cover=!p.hidden&&p.y===0&&(catCoverAt(p,track)>=0||p.eagle>=0&&shelterNear(p,track)&&birdAhead(p,track));
  const right=!edge&&!cover&&safeForBirds(p,track,pace)&&safeForBridge(p,track,pace);
  advance(p,step,{right,up:!cover&&availableShelter(p,track)===null,down:edge||entry||cover||sandReady(p,track)},track);
 }
 return p.finished;
}
function bot(p,paceFactor=.8){
 if(p.wheel>=0)return {right:true,...scriptedWheel(p,.005)};
 const pace=paceFactor*HAMSTERS[skinFor(p.fur)].pace;
 const protect=!p.hidden&&p.y===0&&(catCoverAt(p,TRACK)>=0||p.eagle>=0&&shelterNear(p,TRACK));
 const edge=p.ledge>=0&&p.x>=TRACK.ledges[p.ledge][1]-EDGE_DISTANCE;
 const route={right:p.climb<0&&!edge&&!protect&&safeForBirds(p,TRACK,pace)&&safeForBridge(p,TRACK,pace),
 up:p.climb>=0||TRACK.ledges.some(([a])=>p.x>=a-WALL_DISTANCE-3&&p.x<a)||TRACK.wheels?.some(a=>atGate(p.x,a)),
 down:protect||edge||sandReady(p,TRACK)||!p.hidden&&TRACK.tunnels.some(([a,b],i)=>i!==1&&between(p.x,a+6,Math.min(a+18,b-8))),pace:paceFactor};
 return route;
}
// Opponents have their own pace and reaction time. Player physics stay unchanged.
const BOT_LEVELS={easy:[.61,.50],normal:[.80,.22],hard:[.92,.08],extreme:[.99,0]};
function raceBot(p,difficulty,dt){
 const [pace,delay]=BOT_LEVELS[difficultyFor(difficulty)],input=bot(p,pace);
 const waiting=p.y===0&&p.climb<0&&p.drop<0&&p.ledge<0&&p.tunnel<0&&p.wheel<0&&p.bridge<0&&!p.hidden&&!p.effect&&(
  TRACK.ledges.some(([a])=>atGate(p.x,a))||TRACK.wheels?.some(a=>atGate(p.x,a)));
 if(delay&&!waiting&&p.botWait)delete p.botWait;
 if(delay&&input.up&&p.climb<0){
  if(waiting)p.botWait=Math.min(delay,(Number.isFinite(p.botWait)?p.botWait:0)+dt);
  input.up=waiting&&p.botWait>=delay;
 }
 return input;
}
// The dominant direction is latched briefly around diagonal boundaries.
function stickDirection(x,y,previous){
 if(Math.hypot(x,y)<(previous?.20:.29))return null;
 const h=x<0?'left':'right',v=y<0?'up':'down',ax=Math.abs(x),ay=Math.abs(y);
 if(previous===h&&ax>=ay*.82)return h;
 if(previous===v&&ay>=ax*.82)return v;
 return ax>=ay?h:v;
}
function prefersStick(preference,singleControl,coarse){
 return singleControl&&(preference==='stick'||preference==='auto'&&coarse);
}
const DUEL_POINT_SECONDS=.5;
function duelResult(p,level,difficulty,length,varied=true){
 const points=racePointGain(p,level,difficulty,length,varied);
 const time=p.finished!==null&&!p.caught?hundredths(p.finished):Infinity;
 const adjusted=Number.isFinite(time)?Math.max(1,time-Math.round(100*DUEL_POINT_SECONDS*points)):Infinity;
 const distance=Number.isFinite(p.failedAt)&&p.effect?p.failedAt:p.x;
 return {points,time,adjusted,distance};
}
function raceStandings(players,rules){
 const score=p=>rules?duelResult(p,...rules):{adjusted:p.finished!==null&&!p.caught?hundredths(p.finished):Infinity,points:0,distance:0};
 const results=new Map(players.map(p=>[p,score(p)]));
 const ranked=[...players].sort((a,b)=>{
  const one=results.get(a),two=results.get(b);
  if(one.adjusted!==two.adjusted)return one.adjusted-two.adjusted;
  return Number.isFinite(one.adjusted)?0:two.distance-one.distance||two.points-one.points;
 });
 const best=ranked.length?results.get(ranked[0]).adjusted:Infinity;
 return {ranked,leaders:Number.isFinite(best)?ranked.filter(p=>results.get(p).adjusted===best):[],...(rules?{results}:{})};
}
const validFigureId=value=>typeof value==='string'&&/^[a-z0-9][a-z0-9-]{0,59}$/.test(value)?value:'';
function sharedPlayerProfiles(list,own,legacy){
 const clean=name=>typeof name==='string'?name.replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,24).replace(/[\ud800-\udbff]$/,'').trim():'';
 const parsed=(id,p)=>({id,name:clean(p?.name),figure:validFigureId(p?.figure)});
 const names=new Map;
 if(clean(own?.name))names.set('__self__',parsed('__self__',own));
 if(list?.version===1&&Array.isArray(list.profiles)){
  for(const p of list.profiles)if(typeof p?.id==='string'&&/^[a-z0-9][a-z0-9-]{0,62}$/.test(p.id)&&!names.has(p.id)&&clean(p.name))names.set(p.id,parsed(p.id,p));
 }
 const order=[...(list?.version===1&&Array.isArray(list.order)?list.order:[]),...names.keys()],seen=new Set,out=[];
 const add=p=>{const key=profileKey(p.name);if(p.name&&!seen.has(key)){seen.add(key);out.push(p);}};
 for(const id of order)if(names.has(id))add(names.get(id));
 if(legacy?.version===1&&Array.isArray(legacy.players))legacy.players.slice(0,8).forEach((p,i)=>add(parsed('@seat'+i,p)));
 return out;
}
const sharedPlayerChoices=(...args)=>sharedPlayerProfiles(...args).map(p=>p.name);
if(typeof module!=='undefined')module.exports={TRACKS,racer,advance,bot,raceBot,stickDirection,prefersStick,raceStandings,duelResult,sharedPlayerChoices,sharedPlayerProfiles,validFigureId,respectDifficultyFloor,collectRacePoint,racePointGain,restoreRacePoints,validResume,restoreRacer,TARGETS,difficultyFor,targetTime,meetsTarget,migratePoints,emptyProgress,applyFinish,idealTime,courseTrack,LENGTHS,lengthFor,HAMSTERS,HAMSTER_UNLOCKS,unlockedHamsters,preserveOldRoster,skinFor,bridgePhase,raftPose,BRIDGE_PERIOD,BRIDGE_OPEN,WHEEL_TAP_GAP,birdFlight,DIVE_TIME,EAGLE_EXIT_TIME,CAT_POUNCE,CAT_LEAP,CAT_EXIT_TIME,PREDATOR_READ_TIME,SHELTER_REACH,SHELTER_PEEK,shelterAt,shelterDanger,availableShelter,WATER_RECOVERY_TIME,WATER_SPLASH_END,WATER_RING_DROP,WATER_GRIP,WATER_CLIMB_END,WATER_SOUND_CUES,catPose,predatorSetDownAt,SAND_PAUSE,SAND_ROLLS,FLAX_PAUSE,flaxPauseFor,obstaclePhase,setCourse(i,courseLength){TRACK=courseTrack(i,courseLength)}};
if(typeof document!=='undefined') {
const $=id=>document.getElementById(id);
const offlineDownloadUrl=new URL('download/hamsterrennen.html',document.baseURI);
if(document.currentScript?.src)offlineDownloadUrl.search=new URL(document.currentScript.src).search;
const words={
 cameraShort:['↺ Kamera','↺ Camera'],
 cameraGroup:['3D-Kamera','3D camera'],
 cameraPad:['Kamera nach links oder rechts schwenken','Pan camera left or right'],
 cameraReset:['3D-Kamera zurücksetzen','Reset 3D camera'],
 cameraHelp:['Wisch auf der freien 3D-Spielfläche nach links oder rechts oder zieh den Kamera-Stick. Am Rechner gehen auch J und L oder die linken und rechten Pfeiltasten am Kamera-Stick. „Kamera“ stellt die Frontansicht wieder her.','Swipe left or right on the open 3D playfield, or drag the camera stick. Use J and L, or the left and right arrow keys while focused on the camera stick. “Camera” restores the straight-on view.'],
 duelCount:['Spieler am Handy','Players on this device'],passDevice:['Handy weitergeben','Pass the device'],
 startNextRunner:['Nächsten Lauf starten','Start the next run'],attemptOf:['Lauf','Run'],of:['von','of'],
 replay:['Rennspur der anderen','Other players’ replays'],replayRunner:['Lauf auswählen','Choose a run'],
 replayHint:['Gleiche Rennzeit wie bei dir.','Same race time as yours.'],
 roundPoints:['Rennpunkte','Race points'],choosePerson:['Person auswählen','Choose a person'],guestName:['Gastnamen eingeben','Enter a guest name'],ownProfile:['Eigenes 4M3-Profil','Your 4M3 profile'],playerProfile:['4M3-Spielerprofil','4M3 player profile'],people:['Wer spielt?','Who is playing?'],changePerson:['Person wechseln','Change person'],alreadyPlaying:['Schon vergeben','Already selected'],startNamed:['startet','starts'],
 pointsDiscount:['Jeder Rennpunkt zieht 0,50 s von der Wertungszeit ab.','Each race point takes 0.50 s off your ranked time.'],
 topShort:['Oben','Top'],replayDetail:['Vergleichsfenster','Comparison window'],place:['Platz','Place'],scoredTime:['Wertungszeit','Ranked time'],rawTime:['Laufzeit','Run time'],courseProgress:['Strecke','Course'],
 out:['Ausgeschieden','Did not finish'],ranking:['Ergebnisse','Results'],
 player:['Spieler','Player'],runnerLabel:['Hamster','Hamster'],

 tokens:['Futterpunkte','Food points'],pointsShort:['Punkte','Points'],runPoints:['in diesem Lauf','this run'],pointGain:['Futterpunkte verdient','food points earned'],
 climbPoint:['Kiste geschafft','Crate cleared'],tunnelPoint:['Tunnel geschafft','Tunnel cleared'],wheelPoint:['Laufrad geschafft','Wheel cleared'],bridgePoint:['Floß geschafft','Raft crossed'],
 pointsGuide:['Pro Kiste, Tunnel, Laufrad oder Floß gibt es einmal +1 Punkt. Im Ziel bekommst du +2, für die erreichte Zielzeit zusätzlich +2. Am Rennende wandern die Punkte ins Mehrkammernhaus.','Earn +1 once for each crate, tunnel, wheel or raft crossed; +2 at the finish and +2 more for meeting the target time. Your points go to the multi-chamber house when the race ends.'],
 boardYou:['Du','You'],boardComputer:['Computergegner','Computer opponent'],boardTurn:['Läuft gerade','Racing now'],
 pointSpend:['Körnermischung und Gemüse ziehen Punkte vom Vorrat ab. Die Grundportion und Ausruhen sind kostenlos.','Seed mix and vegetables use your points. A basic ration and resting are free.'],
 foodSpent:['Punkte ausgegeben','points spent'],
 energy:['Kraft','Energy'],well:['Wohlfühlbereich im Spiel','Comfort range in the game'],
 under:['Zu leicht im Spiel','Too light in the game'],over:['Zu schwer im Spiel','Too heavy in the game'],
 needsFood:['Braucht eine Futterpause','Needs a feeding break'],tempo:['Lauftempo','Running speed'],
 basic:['Grundportion · kostenlos','Basic ration · free'],mix:['Körnermischung · 2 Punkte','Seed mix · 2 points'],
 greens:['Gemüse · 1 Punkt','Vegetables · 1 point'],rest:['Ausruhen · kostenlos','Rest · free'],
 careGate:['braucht erst Futter oder eine Pause. Danach kannst du weiterrennen.','needs food or a rest first. After that you can race again.'],
 afterCare:['Zum Mehrkammernhaus','To the multi-chamber house'],
 dietInfo:['Für echte Hamster: eine zur Art passende Futtermischung und täglich frisches Wasser. Geeignetes Frischfutter in kleinen Mengen anbieten. Zuckerhaltige Leckerli weglassen. Spielportionen sind keine Fütterungsanleitung.','For real hamsters, choose a food mix suited to their species and provide fresh water daily. Offer small amounts of suitable fresh food. Skip sugary treats. Game portions are not feeding instructions.'],
 dietSource:['Futtertipps der Pflegestelle Hamsternest Nordwest','Feeding guide from Hamsternest Nordwest foster care'],

 houseReady:['Bereit fürs Rennen','Ready to race'],houseFull:['Dein Hamster ist fit. Du kannst direkt starten.','Your hamster is in good shape. You can race now.'],houseNeedsRest:['Braucht eine Pause','Needs a rest'],
 houseFeed:['Eine Portion Futter gibt Kraft und hilft beim Zunehmen.','A ration restores energy and helps your hamster gain weight.'],
 houseRest:['Nach dem Rennen bringt Ausruhen Kraft zurück, ohne das Gewicht zu ändern.','Rest restores energy after a race without changing weight.'],
 houseHeavy:['Futter mit viel Gewichtszuwachs lieber auslassen. Ausruhen hilft bei wenig Kraft.','Skip food that adds weight. Rest helps when energy is low.'],
 houseScale:['Gewicht prüfen','Check weight'],houseBack:['Zurück zur Pflege','Back to care'],


 houseFine:['Das Spielgewicht passt. Extra Futter ist dafür nicht nötig.','Your hamster is in range. No extra food is needed for its weight.'],
 weightSlowLight:['Zu wenig Gewicht kostet Tempo. Mit wenig Kraft läuft dein Hamster noch langsamer. Eine Portion Futter hilft.','Low weight reduces speed. Low energy slows your hamster further. A portion of food helps.'],
 weightSlowHeavy:['Das zusätzliche Gewicht macht deinen Hamster langsamer. Lass Futter zum Zunehmen erst mal weg.','The extra weight slows your hamster down. Skip food that adds weight for now.'],
 weightRacePace:['Lauftempo im nächsten Rennen','Running speed in the next race'],
 weightRaceStop:['Für den Start braucht dein Hamster erst Futter.','Your hamster needs food before it can race.'],



 houseReturn:['Zurück zur Spielauswahl','Back to race setup'],houseReturnRace:['Zurück zum Rennen','Back to the race'],
 houseDockWeigh:['Erst wiegen','Weigh first'],houseDockFeed:['Erst füttern','Feed first'],houseDockRest:['Erst ausruhen','Rest first'],
 houseOverview:['Übersicht','Overview'],houseFeed:['Füttern','Feed'],houseCareNav:['Pflege','Care'],
 houseWeighNow:['Jetzt wiegen','Weigh now'],houseMeasured:['Gewicht gemessen','Weight measured'],
 houseReadyTitle:['Rennen startklar','Ready to race'],houseBlockedTitle:['Rennen noch gesperrt','Race not ready yet'],
 nextWeigh:['Als Nächstes: Wiegen','Next: Weigh'],nextFeed:['Als Nächstes: Füttern','Next: Feed'],
 nextRest:['Als Nächstes: Füttern öffnen und „Ausruhen“ wählen','Next: Open Feed and choose “Rest”'],
 houseSuggested:['Empfohlen','Recommended'],foodNoEffect:['Bringt gerade keine zusätzliche Kraft und kein passenderes Gewicht.','Would not improve energy or weight right now.'],
 foodInsufficient:['Dafür fehlen Futterpunkte.','Not enough food points.'],
 foodBasicEffect:['Gibt Kraft und hilft beim Zunehmen.','Restores energy and helps with weight gain.'],
 foodRecoveryEffect:['Hilft sofort beim Zunehmen. Du brauchst keine Punkte.','Helps with weight gain now. No points needed.'],
 foodMixEffect:['Gibt mehr Kraft und erhöht das Spielgewicht.','Restores more energy and raises in-game weight.'],
 foodGreensEffect:['Gibt Kraft, ohne das Spielgewicht zu erhöhen.','Restores energy without raising in-game weight.'],
 foodRestEffect:['Gibt sofort Kraft, ohne das Gewicht zu verändern.','Restores energy immediately without changing weight.'],
 foodGoal:['Alle Angaben gelten nur im Spiel.','These effects apply only in the game.'],
 foodWait:['Gratisportion in','Free ration in'],
 houseUseScale:['Tippe oben auf „Wiegen“, um das Gewicht zu prüfen.','Tap “Weigh” above to check the weight.'],
 houseLockedCare:['Dieser Hamster ist noch nicht freigeschaltet.','This hamster is not unlocked yet.'],
 houseMeasureTip:['Oben mit „Wiegen“ kannst du das aktuelle Spielgewicht jederzeit prüfen.','Use “Weigh” above to check the current in-game weight any time.'],
 weightLight:['Zu leicht','Too light'],weightFine:['Im grünen Bereich','In the green zone'],weightHeavy:['Zu schwer','Too heavy'],

 houseFed:['Futter gegeben.','Fed your hamster.'],houseRested:['Ausgeruht.','Your hamster rested.'],
 retireSeparate:['Ausruhen gibt Kraft fürs nächste Rennen. Ruhestand ist etwas anderes: Dann bleibt dein Hamster im Haus und läuft keine Rennen mehr. Das ist freiwillig.','Rest gives your hamster energy for another race. Retirement is different: your hamster stays at home and no longer races. It is optional.'],
 house:['Mehrkammernhaus','Hamster house'],weigh:['Wiegen','Weigh'],weight:['Spielgewicht','In-game weight'],
 difficultyFloor:['Mindeststufe für diesen Spielstand','Minimum difficulty for this save'],
 difficultyRaise:['Schwierigkeit für den nächsten Lauf','Difficulty for the next run'],
 difficultyLockHint:['Sobald du auf einer Stufe startest, geht es nur noch schwerer. Leichter geht erst nach einem Spiel-Reset.','Once you start on a difficulty, you can only raise it. To play on an easier difficulty, reset the game.'],
 reset:['Spiel zurücksetzen','Reset game'],
 resetPrompt:['Alle lokalen Hamsterrennen-Spielstände, Bestzeiten, Futterpunkte und Ruhestände werden gelöscht. Danach ist wieder nur die Wiesenrunde offen. Sprache, Ton und Steuerung bleiben erhalten.','All Hamster Race saves, best times, food points and retirements on this device are deleted. Only Meadow loop is unlocked again. Language, sound and controls are kept.'],
 resetConfirm:['Ja, Spiel zurücksetzen','Yes, reset game'],
 resetDone:['Spiel zurückgesetzt. Wähle die Schwierigkeit und starte auf der Wiesenrunde.','Game reset. Choose a difficulty and start on Meadow loop.'],
 resetFail:['Die Spieldaten konnten nicht zurückgesetzt werden.','The game data could not be reset.'],
 careBlocked:['Rennen pausiert','Race on hold'],careGo:['Weiterspielen','Continue playing'],
 careReady:['Du kannst jetzt weiterspielen.','You can continue playing now.'],
 careTooLight:['ist fürs Rennen zu leicht.','is too light to race.'],
 careTooTired:['hat zu wenig Kraft fürs Rennen.','does not have enough energy to race.'],



 recovery:['Kostenlose Notration geben','Give free reserve ration'],
 reserveFed:['Notration gegeben. Die Wartezeit der normalen Gratisportion bleibt unverändert.','Reserve ration given. The regular free ration keeps its existing cooldown.'],
 costBalance:['Futterpunkte verfügbar','Food points available'],

 weighBeforeFood:['Wiege deinen Hamster zuerst. Danach stehen hier Futter und Ausruhen zur Auswahl.','Weigh your hamster first. Food and rest will be available afterward.'],


 checkNeeded:['Gewicht prüfen, bevor es weitergeht','Check weight before the next race'],
 checkRuns:['hat seit dem letzten Wiegen drei Rennen gemacht.','has run three races since its last weigh-in.'],
 checkSuspect:['braucht vor dem Start eine Gewichtskontrolle.','needs a weight check before racing.'],
 checkRoutine:['Andy: Nach drei Läufen schauen wir wieder auf die Waage.','Andy: We check the scale again after three races.'],
 checkUntested:['Gewicht noch nicht geprüft','Weight not checked yet'],
 checkLast:['Zuletzt gewogen','Last measured'],




 chamberInfo:['Warum ein Mehrkammernhaus?','Why a multi-chamber house?'],
 chamberRooms:['Das Haus hat mehrere getrennte Kammern. So kann der Hamster in einer Kammer schlafen und in einer anderen seine Vorräte lagern.','The house has separate chambers, so the hamster can sleep in one and store its food in another.'],
 chamberSupport:['Stell das Haus und schwere Einrichtung auf stabile Stelzen oder Plattformen, die sich nicht unterbuddeln lassen. So kann der Hamster darunter graben, ohne dass etwas absackt.','Place the house and heavy equipment on sturdy supports or platforms that cannot be undermined. This lets your hamster dig underneath without anything sinking.'],
 chamberSource:['Einrichtungstipps der Pflegestelle Hamsterpfötchen Oldenburg','Setup tips from Hamsterpfötchen Oldenburg foster care'],
 speciesInfo:['Steckbrief und Haltung','Species and care'],scaleRanges:['Gewichtsbereiche und Quelle','Weight ranges and source'],
 weightRef:['Quelle','Source'],gameWeightBand:['Im Spiel grün','Green zone in the game'],weightCompareNote:['Vergleichswerte, kein Idealgewicht und keine Gesundheitsgrenzen.','Reference values, not an ideal weight or a health threshold.'],
 field:['Feldhamster','European hamster'],fieldWeight:['Gewicht laut Artenporträt NRW','Weight in the NRW species profile'],
 petWeight:['Mittlere Hälfte der Erwachsenengewichte in der Studie','Middle half of adult weights in the study'],
 speciesField:['Ähre ist ein Feldhamster: brauner Rücken, dunkler Bauch, helle Flecken. Feldhamster leben in Ackerlandschaften und graben verzweigte Baue. In Deutschland sind sie geschützt und keine Heimtiere.','Ähre is a European hamster, with a brown back, dark belly and light patches. European hamsters live on farmland and dig branching burrows. They are protected in Germany and are not pets.'],
 speciesRobo:['Der Roborowski-Zwerghamster ist besonders klein und flink. Ein Sandbad und mehrere sichere Verstecke sind wichtig.','The Roborovski dwarf hamster is especially small and fast. A sand bath and several safe hiding places are important.'],
 speciesDjung:['Der Dsungarische Zwerghamster ist klein, buddelt gern und ist vor allem in der Dämmerung und nachts aktiv. Tagsüber sollte er ungestört schlafen können.','The Djungarian dwarf hamster is small, likes to dig, and is most active at dusk and at night. Let it sleep undisturbed during the day.'],
 speciesGold:['Goldhamster brauchen ein eigenes Gehege. Wenn du neu planst, peile eine zusammenhängende Grundfläche von 1 m² an und plane mindestens 30 cm grabfähige Einstreu ein.','Syrian hamsters need an enclosure of their own. When planning a new setup, aim for 1 m² of uninterrupted floor space and at least 30 cm of bedding suitable for digging.'],
 speciesDwarfHome:['Plane ab 120 × 50 cm zusammenhängender Grundfläche (0,6 m²), gern größer, und mindestens 25 cm tiefer, grabfähiger Einstreu. Etagen zählen nicht zur Grundfläche. Jeder Hamster braucht sein eigenes Gehege.','Plan for at least 120 × 50 cm of uninterrupted floor space (0.6 m²), preferably more, and at least 25 cm of bedding suitable for digging. Shelves do not count toward the floor area. Each hamster needs its own enclosure.'],
 speciesInside:['Dazu gehören ein bodenloses Mehrkammernhaus, mehrere Verstecke, ein Sandbad und ein Laufrad mit geschlossener Lauffläche. Der Rücken soll beim Laufen gerade bleiben. Frag die Pflegestelle, was zu deinem Hamster passt.','Provide a bottomless multi-chamber house, several hiding places, a sand bath and a wheel with a solid running surface. The hamster should be able to run with a straight back. Ask the foster carers what suits your hamster.'],
 speciesSources:['Vermittlungsbedingungen: Lucy-Seelenhamster','Adoption requirements: Lucy-Seelenhamster'],fieldSource:['Mehr zum Feldhamster beim BfN','More about the European hamster from BfN'],
 andyWater:['Am Ufer anhalten und aufs Floß warten. Echte Hamster gehören nicht ins Wasser.','Stop at the bank and wait for the raft. Never put a real hamster in water.'],
 catWarning:['Katze! ↑ Versteck · ↓ Tunnel','Cat! ↑ Hideout · ↓ tunnel'],
 catWaiting:['Warten, bis die Katze abdreht …','Wait for the cat to turn away …'],
 catClear:['Katze weg · mit → weiter','Cat has turned away · → to continue'],
 catPouncing:['Die Katze springt!','The cat pounces!'],catCarries:['Die Katze bringt dich zurück zum Start.','The cat takes you back to the start.'],catCaught:['Von der Katze erwischt','Caught by the cat'],
 andyCat:['Bei der Katze nicht auf der Strecke bleiben: Drück ↑ am Versteck oder ↓ am Tunneleingang. Mit → schaut dein Hamster hinaus und läuft erst weiter, wenn die Katze weg ist.','Do not stay out on the track with the cat around. Press ↑ at a hideout or ↓ at a tunnel. With → your hamster peeks out and only moves on once the cat is gone.'],
 andyEagle:['Achte auf den Schatten. Drück ↑ direkt am Versteck, bevor der Adler zugreift. Echte Feldhamster können in ihren Bau flüchten.','Watch the shadow. Press ↑ at a hideout before the eagle grabs you. Real European hamsters can rush into their burrows.'],
 roborovski:['Roborowski-Zwerghamster','Roborovski dwarf hamster'],djungarian:['Dsungarischer Zwerghamster','Djungarian dwarf hamster'],syrian:['Goldhamster','Syrian hamster'],
 weightInfo:['Die Waage zeigt das Gewicht der Spielfigur. Der Vergleichswert ist die mittlere Hälfte der Erwachsenengewichte aus einer britischen Tierarztstudie, kein Idealgewicht.','The scale shows the character’s fictional weight. The comparison is the middle half of adult weights in a UK veterinary study, not an ideal weight.'],
 measured:['Studienbereich','Range in the study'],weightSource:['Tierarztstudie: Gewichte nach Hamsterart','Veterinary study: weights by species'],
 retire:['In den Ruhestand schicken','Retire'],retireConfirm:['Ruhestand bestätigen','Confirm retirement'],retired:['Im Ruhestand','Retired'],
 retireStory:['ist älter geworden und läuft keine Rennen mehr. Jetzt macht es sich im Mehrkammernhaus gemütlich.','has grown older and no longer races. Home is a cosy place to rest.'],
 retirementAfterRace:['Beende erst das laufende Rennen dieses Hamsters.','Finish this hamster’s current race first.'],retirementNeedsOther:['Ein anderer Hamster muss zum Rennen zur Verfügung stehen.','Keep another hamster available for racing.'],
 hamsterChoose:['Hamster auswählen','Choose a hamster'],
 hamsterLevel:['Frei nach Level','Unlocked after level'],
 hamsterFromStart:['Von Anfang an','Available from the start'],
 hamsterPortrait:['Spielporträts mit typischen Merkmalen','Game portraits with typical features'],
 hamsterFlocke:['Sandfarben, helle Augenbrauen','Sandy coat, light eyebrows'],
 hamsterPuenktchen:['Grau mit dunklem Rückenstrich','Grey with a dark dorsal stripe'],
 hamsterKiesel:['Goldbraun, helle Unterseite','Golden brown, light underside'],
 hamsterAehre:['Braun, weiß gefleckt, dunkler Bauch','Brown with white patches and a dark belly'],
 lock:['Gesperrt','Locked'],races:['Rennen beendet','Races finished'],older:['Erfahrener Rennhamster','Veteran racer'],
 andy:['Andy erklärt','Andy explains'],askAndy:['Andy fragen','Ask Andy'],andysBack:['Zurück','Back'],andysNext:['Weiter','Next'],andysSkip:['Überspringen','Skip'],
 examplePlay:['Beispiel abspielen','Play example'],exampleStop:['Beispiel stoppen','Stop example'],exampleAgain:['Beispiel erneut abspielen','Replay example'],
 andysDone:['Verstanden','Got it'],startIn:['Start in','Starting in'],go:['Los!','Go!'],

 course4:['Laufradgarten','Wheel garden'],course5:['Bachwiese','Brook meadow'],course6:['Abenteuerpfad','Adventure trail'],
 course7:['Heckenlabyrinth','Hedge maze'],course8:['Wasserrad','Water wheel'],course9:['Pilzwald','Mushroom forest'],
 course10:['Mondgarten','Moon garden'],course11:['Steg-Slalom','Footbridge slalom'],course12:['Hamster-Rallye','Hamster rally'],
 course13:['Katzenwinkel','Cat corner'],course14:['Kräutergarten','Herb garden'],course15:['Nacht der Pfoten','Night of paws'],course16:['Schmetterlingswiese','Butterfly meadow'],

 flaxReaching:['Streckt sich nach den Flachssamen …','Reaching for the flax seeds …'],
 flaxPulling:['Zieht den Flachshalm herunter …','Pulling the flax stalk down …'],
 butterflyWatch:['Schmetterlinge · Schaut verliebt hinterher …','Butterflies · Watching them flutter by …'],
 flaxNibbling:['Knabbert am Flachshalm …','Nibbling seeds from the flax stalk …'],flaxAte:['Flachssamen geknabbert','Ate flaxseed'],
 sandEnter:['Sandbad nötig · einmal ↓','Sand bath required · tap ↓ once'],sandRolling:['Wälzt sich im Sand …','Rolling in the sand …'],sandSpent:['In der Sandkuhle gewälzt','Rolled in the sand'],
 sandReal:['Sandbad für echte Hamster','Sand bath for pet hamsters'],
 sandWhy:['Ein Sandbad mit geeignetem, staubarmem Sand hilft bei der Fellpflege und braucht Platz zum Wälzen. Beispiele aus Hamster-Pflegestellen:','A roomy bath with suitable low-dust sand lets hamsters roll and groom. Examples from hamster foster carers:'],
 sandRobo:['Roborowski: etwa ein Drittel der Gehegegrundfläche für einen großen Sandbereich einplanen.','Roborovski: set aside about a third of the enclosure floor area for a large sand area.'],
 sandDjung:['Dsungarischer Zwerghamster: zum Beispiel 24 × 24 cm mit gut 8 cm Randhöhe, damit Sand beim Wälzen nicht gleich herausfliegt.','Djungarian dwarf hamster: for example, 24 × 24 cm with sides around 8 cm high to help keep the sand in.'],
 sandGold:['Goldhamster: zum Beispiel 30 cm Durchmesser mit Platz für eine tiefe Sandschicht.','Syrian hamster: for example, 30 cm across with room for a deep layer of sand.'],
 sandWild:['Feldhamster sind geschützte Wildtiere. Die Maße gelten für Heimhamster.','European hamsters are protected wild animals. The dimensions are for pet hamsters.'],
 sandSource:['Sandbad-Tipps: Lucy-Seelenhamster','Sand-bath guidance: Lucy-Seelenhamster'],
 wheelEnter:['↑ Ins Laufrad','↑ Enter the wheel'],wheelRun:['← und → abwechselnd tippen oder → halten','Alternate ← and → or hold →'],
 bridgeWait:['Floß fehlt · am Ufer warten','No raft · wait at the bank'],bridgeReady:['→ Jetzt aufs Floß','→ Board the raft now'],bridgeCross:['Auf dem Floß …','Crossing …'],
 splashing:['Platsch!','Splash!'],waterPaddle:['Strampelt im Wasser und ruft um Hilfe …','Paddling and calling for help …'],waterClimb:['Klettert zurück ans Ufer … mit Rettungsring','Climbing back onto the bank … with the life ring'],waterShake:['Schüttelt sich trocken …','Shaking dry …'],
 owlAhead:['Eule im Anflug · ↑ ins Versteck','Owl approaching · ↑ enter hideout'],
 owlDiving:['Die Eule fliegt herab · ↑ ins Versteck!','The owl is swooping down · press ↑ at a hideout!'],
 owlCarries:['Die Eule bringt dich zurück zum Start.','The owl takes you back to the start.'],
 carried:['Der Adler bringt dich zurück zum Start.','The eagle takes you back to the start.'],backAtStart:['Verschnauft am Start …','Catching my breath at the start …'],runnerOut:['Lauf beendet','Run ended'],
 fightOver:['Lauf vorbei','Run over'],diving:['Der Adler stürzt herab · ↑ ins Versteck!','The eagle is diving · press ↑ at a hideout!'],

 newTracksHelp:['Im Laufradgarten kommst du mit ↑ ins Laufrad. Tippe ← und → abwechselnd, bis es voll ist. Alternativ kannst du → halten; das dauert etwas länger. Auf der Bachwiese musst du vor dem Ufer anhalten, wenn der Steg fehlt. Geh erst mit → weiter, wenn der Steg angelegt hat. Ohne Steg fällt der Hamster ins Wasser. Auf dem Abenteuerpfad treffen beide Aufgaben auf Tunnel, Kisten und Greifvögel.','In the Wheel garden, press ↑ to enter the wheel. Alternate ← and → until it fills. You can also hold →; it takes a little longer. In Brook meadow, stop before the bank if the bridge is absent. Move with → only when it has docked. Without the bridge your hamster falls in. Adventure trail combines both challenges with tunnels, crates and birds of prey.'],


 length:['Streckenlänge','Course length'],short:['Kurz','Short'],regular:['Mittel','Medium'],long:['Lang','Long'],veryLong:['Sehr lang','Very long'],
 lengthHelp:['Kurz ist die ursprüngliche Strecke. Die längeren Varianten hängen neue Abschnitte an. Jede Länge hat eigene Ziel- und Bestzeiten.','Short is the original course. Longer variants add more sections. Each length has its own target and personal best times.'],
 stick:['Daumenstick','Thumbstick'],buttons:['Pfeiltasten','Arrow buttons'],touchControls:['Touch-Steuerung','Touch controls'],
 raceKeys:['← ↑ ↓ → oder WASD','← ↑ ↓ → or WASD'],
 cameraLeft:['Kamera links','Camera left'],cameraRight:['Kamera rechts','Camera right'],
 raceNativeFullscreen:['Browser-Vollbild wieder öffnen','Restore browser fullscreen'],
 stickHelp:['Finger im Kreis nach links oder rechts ziehen zum Laufen. Nach oben zum Klettern, ins Laufrad oder ins Versteck. Nach unten zum Absteigen oder Buddeln. Loslassen stoppt die Eingabe. Tastaturpfeile bleiben aktiv. Für die normale Ansicht tippe auf das Verkleinern-Symbol.','Drag left or right to run. Up climbs or enters the wheel or a hideout, down drops or digs. Release to stop input. Keyboard arrows still work. Use the shrink button to return to the standard view.'],
 sound:['Ton','Sound'],soundOn:['Ton an','Sound on'],soundOff:['Ton aus','Sound off'],
 difficulty:['Schwierigkeit','Difficulty'],easy:['Leicht','Easy'],normal:['Mittel','Medium'],hard:['Schwer','Hard'],extreme:['Extrem','Extreme'],
 ideal:['Idealzeit','Ideal time'],about:['ca.','about'],idealHelp:['Die Idealzeit ist eine simulierte Richtzeit ohne Reaktionspausen, mit sicheren Sprüngen und frühen Tunneleinstiegen. Sie ist keine Zeitvorgabe.','The ideal time is a simulated reference with no reaction delays, using safe hops and early tunnel entries. It is not a time limit.'],target:['Zielzeit','Target time'],best:['Bestzeit','Personal best'],goalHit:['Zielzeit geschafft','Target met'],goalMiss:['Zielzeit verpasst','Target missed'],
 nextCourse:['Nächste Strecke','Next course'],
 unlockTime:['Die nächste Strecke wird frei, wenn du die Zielzeit schaffst.','Meet the target time to unlock the next course.'],
 goalHelp:['Wähle Leicht, Mittel, Schwer oder Extrem. Die Schwierigkeit verändert die Zielzeit und, im Rennen gegen den Computer, sein Tempo und seine Reaktion an Kisten und Laufrädern. Dein Hamster bleibt unverändert. Erreichst du die Zielzeit, kannst du direkt zur nächsten Strecke. Freigeschaltete Strecken findest du auch später in der Auswahl.','Choose Easy, Medium, Hard or Extreme. Difficulty changes the target time and, in races against the computer, its speed and reaction at crates and wheels. Your hamster stays the same. Meet the target and you can go straight to the next course. Unlocked courses are also available from the setup screen.'],
 climbing:['Zieht sich hoch …','Climbing …'],descending:['Springt vorsichtig runter …','Hopping down …'],tumbling:['Purzelt …','Tumbling …'],hiddenSpot:['Sicher im Versteck · → zum Rausschauen','Safe in the hideout · → to peek'], shelterEnter:['↑ Ins Versteck','↑ Enter hideout'], shelterWaiting:['Vorsicht, noch nicht frei!','Careful, not clear yet!'], shelterClear:['Alles frei · → halten zum Weiterlaufen','All clear · hold → to run on'],name:['Spielername','Player name'],name2:['Name von Spieler 2','Player 2 name'],course:['Strecke','Course'],course1:['Wiesenrunde','Meadow loop'],course2:['Tunnelpfad','Burrow trail'],course3:['Wurzelwald','Root woods'],points:['Punkte','points'],unlock:['Nächste Strecke ab','Next course at'],allOpen:['Alle Strecken freigeschaltet.','All courses unlocked.'],different:['Bitte wähle für jeden Platz einen anderen Spielernamen.','Please choose a different player name for each seat.'],bird:['Adler im Anflug · ↑ am Versteck','Eagle approaching · press ↑ at a hideout'],
 runner2:['Hamster von Spieler 2','Player 2 hamster'],title:['Hamsterrennen','Hamster Race'],intro:['Flocke, Pünktchen, Kiesel und Ähre laufen freiwillig um die Wette. Ähre ist ein Feldhamster.','Flocke, Pünktchen, Kiesel and Ähre love to race. Ähre is a European hamster.'],mode:['Spielmodus','Game mode'],runner:['Dein Hamster','Your hamster'],solo:['Zeitrennen','Time trial'],cpu:['Gegen den Computer','Race the computer'],duo:['2 bis 8 am selben Gerät','2 to 8 on one device'],start:['Rennen starten','Start race'],end:['Beenden','Exit'],history:['Verlauf','History'],pause:['Pause','Pause'],resume:['Fortsetzen','Resume'],again:['Nochmal','Race again'],side:['2D · Seite','2D · Side'],top:['2D · Oben','2D · Top'],three:['3D','3D'],left:['Zurück','Back'],right:['Rennen','Run'],up:['Klettern','Climb'],down:['Runter','Down'],settings:['Einstellungen','Settings'],help:['Hilfe','Help'],download:['Offline herunterladen','Download offline'],full:['Vollbild','Fullscreen'],exitFull:['Vollbild beenden','Exit fullscreen'],share:['Teilen','Share'],close:['Schließen','Close'],cancel:['Abbrechen','Cancel'],confirm:['Rennen beenden? Der aktuelle Lauf wird verworfen.','Exit the race? This run will be discarded.'],copy:['Link kopieren','Copy link'],copied:['Link kopiert.','Link copied.'],theme:['Farbschema','Theme'],auto:['Wie dein Gerät','Device default'],light:['Hell','Light'],dark:['Dunkel','Dark'],downloadText:['Diese HTML-Datei enthält das Spiel samt Ansichten und lokalem Mehrspieler. Speichere sie und öffne sie im Browser, auch ohne Internet.','This HTML file includes the game, its views and local multiplayer. Save it and open it in a browser, even without internet.'],downloadNow:['Jetzt herunterladen','Download now'],downFail:['Download gerade nicht verfügbar.','Download unavailable right now.'],fullFail:['Vollbild wird hier nicht unterstützt.','Fullscreen is not supported here.'],helpText:['Halte → zum Rennen. Vor einer Holzkiste steht der Hamster von selbst: Tippe einmal ↑. Der Hamster springt an die Kiste und zieht sich hoch. Tippe an der Kante einmal ↓ für einen sicheren kleinen Sprung nach unten. Wer einfach weiterläuft, purzelt und verliert kurz Tempo. Über einem Tunneleingang bringt ↓ dich auf die schnellere Strecke unter der Erde. Im Wurzelwald warnt dich der Schatten des Adlers. Später kehren Adler um und auf manchen Strecken jagen mehrere. Drücke ↑ direkt am Versteck. Tippe → zum Rausschauen und halte → zum Weiterlaufen.','Hold → to run. At a crate the hamster stops: tap ↑ once to grab the crate and climb onto it. Tap ↓ once at the edge for a safe little hop down. Running off the edge causes a harmless tumble that slows you down. Press ↓ over a tunnel entrance to take the faster underground route. In Root woods, watch the eagle’s shadow. On later tracks eagles turn back and some tracks have several patrols. Press ↑ at a hideout. Tap → to peek, then hold → to continue.'],keys:['Handy: Benutze die Tasten unter der Strecke. Auf der Tastatur gehen Pfeiltasten oder WASD. Bei mehreren Spielern am selben Gerät lauft ihr nacheinander. Die Ansicht kannst du jederzeit wechseln.','Phone: use the buttons below the track. On a keyboard use arrows or WASD. On the same device, players take turns. Switch views at any time.'],soloKeys:['Pfeiltasten am Computer, sichtbare Steuerung am Handy.','Arrow keys on a computer, onscreen controls on a phone.'],duoKeys:['Ihr lauft nacheinander und gebt das Handy weiter. Alle verwenden dieselben Tasten. Im zweiten Feld seht ihr die früheren Läufe.','Take turns and pass the device. Everyone uses the same controls. The second panel shows earlier runs.'],empty:['Noch kein Rennen abgeschlossen.','No races completed yet.'],finished:['Im Ziel','Finished'],wins:['gewinnt!','wins!'],tie:['Gleichstand!','Tie!'],paused:['Pausiert','Paused'],run:['Auf der Strecke','Racing'],tunnel:['Im Tunnel!','In the tunnel!'],wall:['↑ Einmal tippen zum Klettern','↑ Tap once to climb'],edge:['↓ Einmal tippen zum Landen','↓ Tap once to land safely'],stumble:['Gepurzelt, kurz langsamer','Tumbled, briefly slowed'],ground:['Rennstrecke mit Hamstern, Hindernissen und Tunneln','Racecourse with hamsters, obstacles and tunnels'],view:['Ansicht','View'],downloadOffline:['Diese Datei ist bereits offline spielbar.','This file is already playable offline.']
};
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('rennen4m3:'+k))??f}catch{return f}};
const write=(k,v)=>{try{localStorage.setItem('rennen4m3:'+k,JSON.stringify(v))}catch{}};
let lang=['de','en'].includes(new URLSearchParams(location.search).get('lang'))?new URLSearchParams(location.search).get('lang'):read('lang','de');
const coarsePointer=matchMedia('(pointer:coarse)');
const wideRace=matchMedia('(orientation:landscape) and (max-height:540px) and (pointer:coarse)');
let touchPref=read('touch-control','auto'), stickPointer=null, stickAction=null, stickRunner=-1;
let raceFullscreenPending=false;
let view=read('view','side'), level=0, resultFocused=false, players=[], duel=null, replayIndex=0, lastReplayDraw=-1, inputs=Array.from({length:8},()=>new Set), taps=Array.from({length:8},()=>new Set), mode='solo', difficulty='normal', courseLength='short', countdown=0, goTimer=0, paused=false, elapsed=0, last=0, savedAt=0, listed=false, ui=[];
const keys={ArrowLeft:[0,'left'],ArrowRight:[0,'right'],ArrowUp:[0,'up'],ArrowDown:[0,'down'],KeyA:[1,'left'],KeyD:[1,'right'],KeyW:[1,'up'],KeyS:[1,'down']};
const names={left:'←',right:'→',up:'↑',down:'↓'};
const colors=['#bb591c','#606e97'];
const t=k=>words[k]?.[lang==='en'?1:0]||k;
const courseLabel=i=>(CourseOrder.rank(i)+1)+' · '+t('course'+(i+1));
const el=(tag,txt,cls)=>{let n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n};
const identity=profileKey;
function migrateDefaultProfiles(){
 if(read('hamster-names-2',false))return;
 for(const [oldName,newName] of Object.entries(legacyHamsters)){
  for(const key of ['name1','name2','hamster','hamster2'])if(read(key,'')===oldName)write(key,newName);
  const old=profileKey(oldName),next=profileKey(newName);
  const scores=new Map(read('scores',[]));
  if(scores.has(old)&&!scores.has(next)){scores.set(next,scores.get(old));scores.delete(old);write('scores',[...scores]);}
  const goals=read('goals',null);
  if(goals?.v===1&&Array.isArray(goals.profiles)){
   const records=new Map(goals.profiles);
   if(records.has(old)&&!records.has(next)){records.set(next,records.get(old));records.delete(old);write('goals',{...goals,profiles:[...records]});}
  }
 }
 write('hamster-names-2',true);
}
migrateDefaultProfiles();
function saveProgress(records){write('goals',{v:1,rosterVersion:2,profiles:[...records]});}
function loadProgress(){
 const stored=read('goals',null);
 if(stored?.v===1&&Array.isArray(stored.profiles)){
  const records=new Map(stored.profiles);
  const migrateRoster=stored.rosterVersion!==2;
  let changed=migrateRoster;
  for(const [owner,profile] of records){
   if(!profile)continue;
   const previous=migrateRoster?preserveOldRoster(profile):profile;
   // Old saves capped progression at Level 12, even when its target was met.
   const finishedRally=previous.unlocked===11&&Object.entries(previous.best||{}).some(([key,times])=>{
    const [length,difficulty]=key.includes(':')?key.split(':'):['short',key];
    return !!times&&meetsTarget(times[11],11,difficulty,length);
   });
   if(finishedRally){records.set(owner,{...previous,unlocked:12});changed=true;}
   else if(previous!==profile)records.set(owner,previous);
  }
  if(changed)saveProgress(records);
  return records;
 }
 // Preserve courses that were already unlocked under the previous points rule.
 const legacy=migratePoints(read('scores',[]));
 for(const [owner,profile] of legacy)legacy.set(owner,preserveOldRoster(profile));
 saveProgress(legacy);return legacy;
}
const progress=loadProgress();
let difficultyFloor=read('difficulty-floor',null);
if(!DIFFICULTY_ORDER.includes(difficultyFloor)){
 const oldLevels=[read('current',null)?.difficulty,...read('history',[]).map(r=>r?.difficulty)].filter(x=>DIFFICULTY_ORDER.includes(x));
 difficultyFloor=oldLevels.sort((a,b)=>DIFFICULTY_ORDER.indexOf(b)-DIFFICULTY_ORDER.indexOf(a))[0]??null;
 if(difficultyFloor)write('difficulty-floor',difficultyFloor);
}
function difficultyChoices(select){
 const chosen=respectDifficultyFloor(select.value,difficultyFloor);
 for(const opt of select.options)opt.disabled=respectDifficultyFloor(opt.value,difficultyFloor)!==opt.value;
 select.value=chosen;
}
function syncDifficultyFloor(){
 difficultyChoices($('difficulty'));
 $('difficulty-floor-note').textContent=(difficultyFloor?t('difficultyFloor')+': '+t(difficultyFloor)+'. ':'')+t('difficultyLockHint');
}
const houseStats=new Map(read('house',[]));
const nameId=i=>'name'+(i+1);
const skinId=i=>i?'hamster'+(i+1):'hamster';
const storageSlot=index=>index===0?'@local':'@local'+(index+1);
const setupCount=()=>Math.min(8,Math.max(2,Number($('duel-count').value)||2));
function localProfiles(){
 const local=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
 return sharedPlayerProfiles(local('4m3-local-player-profiles-v1'),local('4m3-player-profile-v1')??local('4m3-schlag-profile-v1'),local('4m3-local-players-v1'));
}
let personSlot=0,figureCatalog=null;
function figureFiles(){
 if(document.documentElement.dataset.offline==='true'||location.protocol==='file:')return Promise.resolve(null);
 return figureCatalog??=fetch('/spiele-assets/figuren/katalog.json',{credentials:'same-origin'})
  .then(r=>r.ok?r.json():null).catch(()=>null);
}
function profileBadge(name,figure,cpu=false){
 const badge=el('span',null,'profile-avatar');badge.setAttribute('aria-hidden','true');
 const letters=name.trim().split(/\s+/).slice(0,2).map(p=>Array.from(p)[0]||'').join('').toLocaleUpperCase();
 const fallback=el('i',cpu?'▣':letters||'•');badge.append(fallback);
 if(!cpu&&validFigureId(figure))figureFiles().then(catalog=>{
  const file=Object.hasOwn(catalog||{},figure)?catalog[figure]?.file:'';
  if(typeof file!=='string'||!/^[a-z0-9][a-z0-9-]*\.(svg|png|webp|jpg|jpeg)$/.test(file))return;
  const img=el('img');img.alt='';img.decoding='async';img.referrerPolicy='no-referrer';
  img.onload=()=>{fallback.hidden=true;img.hidden=false;};img.hidden=true;
  badge.append(img);img.src='/spiele-assets/figuren/'+file;
 });
 return badge;
}
function currentPerson(input,profiles=localProfiles()){
 if(input.dataset.guest==='true')return null;
 const chosen=input.dataset.person;
 return profiles.find(p=>p.id===chosen&&p.name===input.value)??profiles.find(p=>p.name===input.value)??null;
}
function namesInUse(index){
 if($('mode').value!=='duo')return new Set;
 return new Set(Array.from({length:setupCount()},(_,j)=>j===index?'':identity($(nameId(j))?.value||'')));
}
function setPerson(input,p){
 input.value=p?.name??'';
 if(p){input.dataset.person=p.id;delete input.dataset.guest;}
 else{delete input.dataset.person;input.dataset.guest='true';}
 write(input.id,input.value);
 write('person-'+input.id,p?.id??'guest');
 clearNameValidity();setupProgress();
}
function updatePersonChoices(){
 const profiles=localProfiles(),multi=$('mode').value==='duo';
 for(let i=0;i<setupCount();i++){
  const input=$(nameId(i));if(!input)continue;
  const label=input.parentElement;
  let section=label.parentElement,button=section.querySelector(':scope > .person-choice');
  if(!section.classList.contains('race-person-field')){
   section=el('div',null,'race-person-field');label.before(section);section.append(label);
   button=el('button',null,'person-choice');button.type='button';
   button.onclick=e=>{personSlot=i;openDialog('people',e);};
   section.append(button);
  }
  section.hidden=i>0&&!multi;
  const selected=currentPerson(input,profiles);
  button.hidden=!profiles.length;
  button.replaceChildren();
  if(selected)button.append(profileBadge(selected.name,selected.figure));
  button.append(el('strong',selected?.name??t('choosePerson')));
  if(selected)button.append(el('small',t('changePerson')));
  button.setAttribute('aria-label',(selected?selected.name+' · '+t('changePerson'):t('choosePerson'))+' · '+t('player')+' '+(i+1));
  input.hidden=!!selected;
 }
}
function restorePerson(input){
 const choice=read('person-'+input.id,null),profiles=localProfiles();
 if(choice==='guest')input.dataset.guest='true';
 else if(choice){
  const found=profiles.find(p=>p.id===choice);
  if(found){input.dataset.person=choice;input.value=found.name;}
 }
}
function defaultDuelNames(){
 const profiles=localProfiles(),multi=$('mode').value==='duo',n=multi?setupCount():1;
 const order=multi?profiles:[...profiles.filter(p=>p.id==='__self__')],used=new Set();
 for(let i=0;i<n;i++){const value=$(nameId(i))?.value;if(value)used.add(identity(value));}
 for(let i=0;i<n;i++){
  const field=$(nameId(i));
  if(!field||field.value||read(field.id,null)!==null||field.dataset.guest==='true')continue;
  const person=order.find(p=>!used.has(identity(p.name)));
  if(person){field.value=person.name;field.dataset.person=person.id;used.add(identity(person.name));}
 }
}
function manualName(input){
 delete input.dataset.person;input.dataset.guest='true';
 write(input.id,input.value);write('person-'+input.id,'guest');
 clearNameValidity();setupProgress();
}
function setupProfile(index){return identity(($(nameId(index))?.value||'').trim())||storageSlot(index);}
function setupGuests(){
 const wrap=$('extra-racers');wrap.replaceChildren();
 for(let i=2;i<setupCount();i++){
  const group=el('div',null,'extra-racer'), n=el('label',t('player')+' '+(i+1)), who=el('input');
  who.id=nameId(i);who.type='text';who.maxLength=24;who.autocomplete='off';who.value=read(who.id,'');restorePerson(who);n.append(who);
  const avatar=el('label',t('runnerLabel')),s=el('select');s.id=skinId(i);
  for(const name of Object.keys(HAMSTERS)){const option=el('option',name);option.value=name;s.append(option);}
  s.value=skinFor(read(s.id,i%2?'Pünktchen':'Flocke'));avatar.append(s);
  who.oninput=()=>manualName(who);
  s.onchange=()=>{write(s.id,s.value);setupProgress();};
  group.append(n,avatar);wrap.append(group);
 }
}
function clearNameValidity(){for(let i=0;i<8;i++)$(nameId(i))?.setCustomValidity('');}
const terminal=p=>!!p&&(p.caught||p.finished!==null);
const needsHandoff=()=>!!duel&&duel.turn<players.length-1&&terminal(players[duel.turn]);
function freshDuel(count){return {turn:0,traces:Array.from({length:count},RaceGhost.create)};}
function useDuel(saved,restart){
 if(mode!=='duo')return null;
 if(!saved||restart)return freshDuel(players.length);
 if(saved.duel)return {turn:saved.duel.turn,traces:saved.duel.traces.map(t=>RaceGhost.restore(t,TRACK.finish))};
 // Keep previously saved two-player parallel rounds playable.
 return null;
}

function runnerProfile(p,i){return p.owner||identity(p.name)||storageSlot(i);}
function profileData(owner){
 // Anonymous users in earlier versions progressed with the default figure name.
 // Import the known default into the new independent local slot on first use.
 if(!progress.has(owner)&&owner===storageSlot(0)){
  const old=Object.keys(HAMSTERS).map(name=>progress.get(identity(name))).filter(Boolean);
  if(old.length){
   const merged=emptyProgress();
   for(const e of old){
    merged.unlocked=CourseOrder.max(e.unlocked,merged.unlocked);
    if(e.priorHamsters?.length)merged.priorHamsters=[...new Set([...(merged.priorHamsters||[]),...e.priorHamsters])];
    for(const [key,values] of Object.entries(e.best))for(const [i,time] of values.entries())if(time!=null){
     if(!merged.best[key])merged.best[key]=[];
     const best=merged.best[key][i];if(best==null||time<best)merged.best[key][i]=time;
    }
   }
   progress.set(owner,merged);saveProgress(progress);
   const scores=new Map(read('scores',[]));
   if(!scores.has(owner)){const n=Math.max(0,...Object.keys(HAMSTERS).map(name=>scores.get(identity(name))||0));if(n){scores.set(owner,n);write('scores',[...scores]);}}
  }
 }
 return progress.get(owner)||emptyProgress();
}
function houseEntry(owner){
 const entry=houseStats.get(owner)||{};
 return {...entry,runs:entry.runs??{},retired:Array.isArray(entry.retired)?entry.retired:[],care:entry.care??{}};
}
function careText(owner,fur){
 const house=houseEntry(owner),p=RaceCare.pet(house,fur),check=RaceCare.weighStatus(house,fur),gate=RaceCare.gate(p);
 const note=check.due?'checkNeeded':gate.lowWeight?'nextFeed':gate.lowEnergy?'houseNeedsRest':!check.checked?'checkUntested':null;
 return t('energy')+': '+p.energy+' %'+(note?' · '+t(note):'');
}
function updateCareNote(){
 const who=setupProfile(0),fur=skinFor($('hamster').value);
 $('care-note').textContent=careText(who,fur);
}
function availableSkin(owner,name){return availableRoster(owner).includes(name);}
function availableRoster(owner){
 const profile=profileData(owner),retired=houseEntry(owner).retired;
 return unlockedHamsters(profile.unlocked,profile.priorHamsters).filter(name=>!retired.includes(name));
}
function preferredSkin(owner,desired){
 const roster=availableRoster(owner);return roster.includes(desired)?desired:roster[0]||'Flocke';
}
const galleries=new WeakMap;
const portraitNames={Flocke:'hamsterFlocke','Pünktchen':'hamsterPuenktchen',Kiesel:'hamsterKiesel','Ähre':'hamsterAehre'};
function hamsterGallery(menu,index){
 if(galleries.has(menu))return galleries.get(menu);
 const node=el(index?'details':'fieldset',null,'hamster-gallery'+(index?' hamster-gallery-guest':'')),header=el(index?'summary':'legend');
 const grid=el('div',null,'hamster-gallery-grid'),caption=el('small',null,'hamster-gallery-caption'),cards=new Map;
 node.append(header,grid,caption);
 for(const [name,doc] of Object.entries(HAMSTERS)){
  const card=el('label',null,'hamster-option'),radio=el('input'),picture=el('canvas'),title=el('strong',name),kind=el('span'),feature=el('small'),gate=el('span',null,'hamster-unlock');
  radio.type='radio';radio.name='hamster-choice-'+index;radio.value=name;
  radio.addEventListener('change',()=>{if(!radio.checked||radio.disabled)return;menu.value=name;menu.dispatchEvent(new Event('change',{bubbles:true}));});
  picture.width=200;picture.height=100;picture.setAttribute('aria-hidden','true');
  HamsterArt.portrait(picture.getContext('2d'),racer(name));
  card.append(radio,picture,title,kind,feature,gate);grid.append(card);cards.set(name,{doc,radio,kind,feature,gate});
 }
 const original=menu.closest('label');original.hidden=true;
 if(index)original.after(node);else original.closest('.choices').before(node);
 const gallery={node,header,caption,cards};galleries.set(menu,gallery);return gallery;
}
function fillHamsterGallery(menu,index,owner){
 const {node,header,caption,cards}=hamsterGallery(menu,index),retired=houseEntry(owner).retired;
 node.hidden=index>0&&$('mode').value!=='duo';
 header.textContent=index?t('runnerLabel')+' '+(index+1)+' · '+menu.value+' ('+t(HAMSTERS[menu.value].species)+')':t('hamsterChoose');
 caption.textContent=t('hamsterPortrait');
 for(const [name,{doc,radio,kind,feature,gate}] of cards){
  const level=HAMSTER_UNLOCKS[name],out=retired.includes(name);
  radio.checked=menu.value===name;radio.disabled=!availableSkin(owner,name);
  kind.textContent=t(doc.species);feature.textContent=t(portraitNames[name]);
  gate.textContent=out?t('retired'):radio.disabled?t('hamsterLevel')+' '+level:level?'':t('hamsterFromStart');
  gate.hidden=!gate.textContent;
 }
}
function updateRoster(){
 for(let i=0;i<setupCount();i++){
  const menu=$(skinId(i));if(!menu)continue;const owner=setupProfile(i),chosen=preferredSkin(owner,skinFor(menu.value));
  for(const opt of menu.options){
   const name=opt.value;opt.disabled=!availableSkin(owner,name);
   opt.textContent=name+(opt.disabled?' · '+t(houseEntry(owner).retired.includes(name)?'retired':'lock'):'');
  }
  menu.value=chosen;fillHamsterGallery(menu,i,owner);
 }
}

function setupProgress(){
 updatePersonChoices();updateRoster();
 const one=$('name1').value.trim()||$('hamster').value, owner=setupProfile(0), personal=profileData(owner),points=RaceCare.balance(houseEntry(owner));
 const limit=personal.unlocked;
 const existing=Number($('course').value);$('course').replaceChildren();
 for(const i of CourseOrder.ids){
  const locked=!CourseOrder.atMost(i,limit),o=el('option',courseLabel(i)+(locked?' 🔒':''));
  o.value=i;o.disabled=locked;$('course').append(o);
 }
 $('course').value=CourseOrder.atMost(existing,limit)?existing:0;
 $('progress-note').textContent=one+': '+points+' '+t('tokens')+'. '+(personal.unlocked===CourseOrder.last?t('allOpen'):t('unlockTime'));
 $('second-name').hidden=$('mode').value!=='duo';$('second-hamster').hidden=true;$('duel-count-label').hidden=$('mode').value!=='duo';$('extra-racers').hidden=$('mode').value!=='duo';updateSetupTarget();updateCareNote();
}
const fmt=v=>(hundredths(v)/100).toFixed(2).replace('.',lang==='de'?',':'.')+' s';
const fmtGoal=s=>String(s).replace('.',lang==='de'?',':'.')+' s';
const idealTimes=new Map;
function idealLabel(course,size,fur=$('hamster').value){
 const key=course+':'+size+':'+fur;
 if(!idealTimes.has(key))idealTimes.set(key,idealTime(course,size,fur));
 const ideal=idealTimes.get(key);
 return ideal==null?'':t('ideal')+': '+t('about')+' '+fmtGoal(Math.round(ideal*10)/10);
}
function updateSetupTarget(){
 const course=Number($('course').value), key=difficultyFor($('difficulty').value), size=lengthFor($('course-length').value);
 const best=profileData(setupProfile(0)).best[recordKey(key,size)]?.[course];
 $('setup-target').textContent=[t('target')+': '+fmtGoal(targetTime(course,key,size)),idealLabel(course,size),...(best!=null?[t('best')+': '+fmt(best)]:[])].filter(Boolean).join(' · ');
}
const raceSound=RaceSound.create(), reduceRaceMotion=matchMedia('(prefers-reduced-motion: reduce)');
let soundEnabled=read('sound',false)===true,confettiTimer,chimeNumber=0,pointNoticeUntil=[0,0];
raceSound.setEnabled(soundEnabled);
function updateSoundToggle(){
 const b=$('race-sound'),label=t(soundEnabled?'soundOn':'soundOff');
 b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(soundEnabled));b.title=label;
 b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6l-5 4H4"/>'+(
  soundEnabled?'<path d="M16 9a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10"/>':'<path d="m16 10 5 5m0-5-5 5"/>')+'</svg>';
}
function setRaceSound(on){
 soundEnabled=!!on;write('sound',soundEnabled);raceSound.setEnabled(soundEnabled);updateSoundToggle();
 if(soundEnabled){const resumed=raceSound.arm();if(resumed)resumed.then(()=>raceSound.play('step'));else raceSound.play('step');}
}
$('race-sound').onclick=()=>setRaceSound(!soundEnabled);
for(const event of ['pointerdown','keydown','click'])document.addEventListener(event,e=>{
 if(!soundEnabled||!e.isTrusted)return;
 if(e.type==='keydown'||e.target?.closest?.('button, #thumbstick'))raceSound.arm();
},true);
function celebrateRace(){
 if(reduceRaceMotion.matches)return;
 const box=$('race-confetti'),pieces=document.createDocumentFragment(),colors=['#f5bb34','#7e49b3','#30ad74','#277ac6','#e65655','#fff6cf'];
 for(let i=0;i<36;i++){
  const c=document.createElement('i'),a=i*2.399963,reach=18+(i*19%26);
  c.style.cssText=`--cx:${Math.cos(a)*reach}vw;--cy:${Math.sin(a)*reach*.8+13}vh;--r:${((i%2)?1:-1)*(150+i*9)}deg;--delay:${(i%6)*.024}s;--color:${colors[i%colors.length]}`;
  pieces.append(c);
 }
 box.replaceChildren(pieces);clearTimeout(confettiTimer);confettiTimer=setTimeout(()=>box.replaceChildren(),1280);
}
function advanceWithRaceSound(p,dt,input){
 if(p.cpu||terminal(p)){advance(p,dt,input);return;}
 const was=RaceSound.snapshot(p),obstacle={drop:p.drop,tunnel:p.tunnel,wheel:p.wheel,bridge:p.bridge};
 advance(p,dt,input);
 const earned=collectRacePoint(obstacle,p);
 if(earned){
  const lane=!duel&&p===players[1]?1:0,note=$(lane?'point-note-opponent':'point-note');
  note.textContent='+1 · '+t(earned);note.hidden=false;pointNoticeUntil[lane]=elapsed+1.25;raceSound.play('point');
 }
 const cues=RaceSound.transitions(was,p,WATER_SOUND_CUES,SAND_PAUSE,flaxPauseFor(TRACK));
 for(const cue of cues){raceSound.play(cue==='dive'&&TRACK.night?'owlDive':cue);if(cue==='finish')celebrateRace();}

}
function translate(){
 online?.updateEntry();
 updateSoundToggle();
 document.documentElement.lang=lang;$('language').value=lang;document.title=t('title')+' | RennenUndSpringen4M3';
 document.querySelectorAll('[data-t]').forEach(n=>n.textContent=t(n.dataset.t));
 for(const [id,k] of Object.entries({settings:'settings',download:'download',full:'full','exit-full':'exitFull',share:'share',close:'close',help:'help',scene:'ground',views:'view',language:lang==='en'?'Language':'Sprache'})){ $(id).setAttribute('aria-label',t(k));$(id).title=t(k); }
 $('setup-controls').textContent=t($('mode').value==='duo'?'duoKeys':'soloKeys');
 document.querySelectorAll('.extra-racer').forEach((group,i)=>{
  group.querySelector('input[type=text]').parentElement.firstChild.textContent=t('player')+' '+(i+3);
  group.lastElementChild.firstChild.textContent=t('runnerLabel');
 });
 updateReplayMenu(false);
 for(const b of document.querySelectorAll('[data-camera-turn]')){
  const left=b.dataset.cameraTurn==='left',key=left?'J':'L';
  setButtonHint(b,t(left?'cameraLeft':'cameraRight')+' ('+key+')');
 }
 for(const b of document.querySelectorAll('[data-drive]')){b.lastElementChild.textContent=t(b.dataset.drive);b.setAttribute('aria-label',`${players[Number(b.dataset.player)]?.name}: ${t(b.dataset.drive)}`);}
 viewButtons();
 $('camera-control').setAttribute('aria-label',t('cameraGroup'));setButtonHint($('camera-pad'),t('cameraPad'));setButtonHint($('camera-reset'),t('cameraReset'));setButtonHint($('compact-replay'),t('replayDetail'));
 syncDifficultyFloor();setupProgress();refresh();
}
const setupViews=$('views').cloneNode(true);
setupViews.id='setup-views';
$('setup-view-row').append(setupViews);
function viewButtons(){
 for(const group of document.querySelectorAll('[data-race-views]')){
  group.setAttribute('aria-label',t('view'));
  for(const button of group.querySelectorAll('[data-view]'))button.setAttribute('aria-pressed',String(button.dataset.view===view));
 }
 $('compact-view').value=view;setButtonHint($('compact-view'),t('view'));
 $('game').dataset.view=view;$('game').dataset.lanes=duel||mode==='cpu'?1:players.length;
 syncCameraControl();
}
function hasSingleControl(){return !!duel||players.length<=1||players.filter(p=>!p.cpu).length===1;}
function focusRace(){return !$('game').hidden&&players.length>0;}
function nativeRaceFullscreenAvailable(){return typeof document.documentElement.requestFullscreen==='function'&&document.fullscreenEnabled!==false;}
function useStick(){return prefersStick(touchPref,hasSingleControl(),coarsePointer.matches);}
function setButtonHint(button,hint){
 if(button.getAttribute('aria-label')===hint)return;
 button.setAttribute('aria-label',hint);button.title=hint;
}
function syncTouch(){
 const focused=focusRace(),game=$('game'),done=players.length>0&&players.every(terminal);
 syncCameraControl();
 if(game.hasAttribute('data-race-focus')!==focused)game.toggleAttribute('data-race-focus',focused);
 setButtonHint($('focus-toggle'),t('raceNativeFullscreen'));
 const restore=$('focus-toggle'),hideRestore=!focused||!!document.fullscreenElement||!nativeRaceFullscreenAvailable();
 if(hideRestore&&document.activeElement===restore){
  const next=done?$('finish-exit'):$('race-exit');if(!next.hidden)next.focus({preventScroll:true});
 }
 restore.hidden=hideRestore;
 setButtonHint($('race-exit'),t('end'));
 $('race-exit').hidden=!focused||done;
 game.toggleAttribute('data-race-result',done);
 $('race-keys').hidden=!focused||done||coarsePointer.matches||!hasSingleControl();
 const joystick=useStick(), toggle=$('touch-toggle'), name=t(joystick?'stick':'buttons'), hint=t('touchControls')+': '+name;
 if($('game').dataset.touch!==(joystick?'stick':'buttons'))$('game').dataset.touch=joystick?'stick':'buttons';
 toggle.hidden=done||(players.length>1&&!duel&&players.filter(p=>!p.cpu).length>1);
 if(toggle.getAttribute('aria-label')!==hint){toggle.setAttribute('aria-label',hint);toggle.title=hint;toggle.setAttribute('aria-pressed',String(joystick));$('thumbstick').setAttribute('aria-label',t('stick'));}
 const hidden=!joystick||!canControl()||terminal(players[duel?.turn??0]);
 if($('thumbstick').hidden!==hidden){if(hidden)resetStick();$('thumbstick').hidden=hidden;}
}
function selectTouch(pref){
 if(!['auto','stick','buttons'].includes(pref))return;
 clearInputs();touchPref=pref;write('touch-control',pref);syncTouch();
}
function resetStick(){
 const pad=$('thumbstick'),id=stickPointer;
 if(stickAction&&stickRunner>=0)inputs[stickRunner].delete(stickAction+':thumbstick');
 stickPointer=null;stickAction=null;stickRunner=-1;delete pad.dataset.direction;
 pad.style.removeProperty('--stick-x');pad.style.removeProperty('--stick-y');
 if(id!==null&&pad.hasPointerCapture(id))pad.releasePointerCapture(id);
}
function moveStick(e){
 if(stickPointer!==e.pointerId)return;
 if(!canControl()||terminal(players[stickRunner])){resetStick();return;}
 const pad=$('thumbstick'),r=pad.getBoundingClientRect(),radius=r.width*.5;
 if(!radius){resetStick();return;}
 const x=(e.clientX-r.left-radius)/radius,y=(e.clientY-r.top-r.height*.5)/radius;
 const len=Math.max(1,Math.hypot(x,y));
 pad.style.setProperty('--stick-x',x/len*radius*.58+'px');
 pad.style.setProperty('--stick-y',y/len*radius*.58+'px');
 const next=stickDirection(x,y,stickAction);
 if(next===stickAction)return;
 if(stickAction)inputs[stickRunner].delete(stickAction+':thumbstick');
 stickAction=next;
 if(next){pad.dataset.direction=next;press(stickRunner,next,'thumbstick');}
 else delete pad.dataset.direction;
}
// The left stick changes only the display. Pointer IDs and keys are entirely
// separate from movement, so two thumbs can act at the same time.
const cameraControl=$('camera-control'),cameraPad=$('camera-pad'),cameraCanvas=$('scene');
const cameraSavedKey='camera-yaw';
let cameraPointer=null,cameraX=0,savedCameraYaw=RaceDepth.cameraYaw(read(cameraSavedKey,0));
let cameraOrbit={yaw:savedCameraYaw},cameraSwipe=null;
const cameraKeys=new Set(),cameraButtons=new Map();
const cameraDirections={KeyJ:-1,KeyL:1,ArrowLeft:-1,ArrowRight:1};
function cameraAvailable(){return view==='3d'&&focusRace()&&!paused&&!players.every(terminal)&&!$('dialog').open&&!needsHandoff();}
function rememberCamera(){
 if(cameraOrbit.yaw===savedCameraYaw)return;
 savedCameraYaw=cameraOrbit.yaw;
 write(cameraSavedKey,savedCameraYaw);
}
function releaseCameraPointer(){
 const id=cameraPointer;cameraPointer=null;cameraX=0;
 if(id!==null&&cameraPad.hasPointerCapture?.(id))cameraPad.releasePointerCapture(id);
 cameraPad.style.removeProperty('--orbit-x');
 cameraPad.removeAttribute('data-held');
 rememberCamera();
}
function releaseCameraSwipe(){
 const touch=cameraSwipe;cameraSwipe=null;
 if(touch&&cameraCanvas.hasPointerCapture?.(touch.id))cameraCanvas.releasePointerCapture(touch.id);
 rememberCamera();
}
function releaseCameraButton(button){
 const held=cameraButtons.get(button);
 if(!held)return;
 cameraButtons.delete(button);
 if(button.hasPointerCapture?.(held.id))button.releasePointerCapture(held.id);
 button.removeAttribute('data-held');rememberCamera();
}
function releaseCameraInput(){
 releaseCameraPointer();releaseCameraSwipe();cameraKeys.clear();
 for(const button of cameraButtons.keys())releaseCameraButton(button);
}
function setCameraYaw(value){
 const yaw=RaceDepth.cameraYaw(value);
 if(yaw!==cameraOrbit.yaw){cameraOrbit={yaw};lastReplayDraw=-1;}
}
cameraCanvas.addEventListener('pointerdown',e=>{
 if(!cameraAvailable()||cameraSwipe||cameraPointer!==null||e.button!==0)return;
 cameraSwipe={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:cameraOrbit.yaw,dragged:false};
 cameraCanvas.setPointerCapture(e.pointerId);
});
cameraCanvas.addEventListener('pointermove',e=>{
 const swipe=cameraSwipe;
 if(swipe?.id!==e.pointerId||!cameraAvailable())return;
 const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
 if(!swipe.dragged){
  if(Math.abs(dy)>11&&Math.abs(dy)>Math.abs(dx)*1.25){releaseCameraSwipe();return;}
  if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(dy))return;
  swipe.dragged=true;
 }
 const width=clamp(cameraCanvas.getBoundingClientRect().width,250,650);
 setCameraYaw(swipe.yaw+dx*3.1/width);
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])cameraCanvas.addEventListener(event,e=>{if(cameraSwipe?.id===e.pointerId)releaseCameraSwipe();});

function syncCameraControl(){
 const show=cameraAvailable();
 if(!show&&(cameraPointer!==null||cameraSwipe||cameraKeys.size||cameraButtons.size))releaseCameraInput();
 cameraControl.hidden=!show;
}
function cameraMove(e){
 if(e.pointerId!==cameraPointer)return;
 const r=cameraPad.getBoundingClientRect(),radius=r.width*.5||1;
 const x=clamp((e.clientX-r.left-radius)/radius,-1,1);
 cameraX=Math.sign(x)*Math.max(0,Math.abs(x)-.15)/.85;
 cameraPad.style.setProperty('--orbit-x',(cameraX*radius*.46)+'px');
}
cameraPad.onpointerdown=e=>{
 if(!cameraAvailable()||cameraSwipe||cameraPointer!==null||e.button!==0)return;
 e.preventDefault();cameraPointer=e.pointerId;
 cameraPad.setAttribute('data-held','');cameraPad.setPointerCapture(e.pointerId);cameraMove(e);
};
cameraPad.onpointermove=cameraMove;
for(const type of ['pointerup','pointercancel','lostpointercapture'])cameraPad.addEventListener(type,e=>{if(e.pointerId===cameraPointer)releaseCameraPointer()});
function resetOrbit(){releaseCameraInput();cameraOrbit={yaw:0};rememberCamera();lastReplayDraw=-1;}
$('camera-reset').onclick=resetOrbit;
cameraPad.addEventListener('keydown',e=>{
 if(e.code==='Home'){e.preventDefault();resetOrbit();return;}
 if(!e.code.startsWith('Arrow')||!cameraAvailable())return;
 // When the camera pad is focused, arrow keys must never move the hamster.
 e.preventDefault();e.stopPropagation();
 if(cameraDirections[e.code])cameraKeys.add(e.code);
});
cameraPad.addEventListener('blur',()=>{for(const key of cameraKeys)if(key.startsWith('Arrow'))cameraKeys.delete(key);rememberCamera();});
document.addEventListener('keydown',e=>{
 if(!['KeyJ','KeyL'].includes(e.code)||e.altKey||e.ctrlKey||e.metaKey||!cameraAvailable()||e.target?.closest?.('input,textarea,select,[contenteditable=true]'))return;
 e.preventDefault();cameraKeys.add(e.code);
});
document.addEventListener('keyup',e=>{if(cameraKeys.delete(e.code))rememberCamera();});
function tickCamera(dt){
 if(!cameraAvailable()||cameraSwipe)return;
 let x=cameraX;
 for(const key of cameraKeys)x+=cameraDirections[key];
 const now=performance.now();
 for(const held of cameraButtons.values())if(now>=held.repeatAt)x+=held.dir;
 if(!x)return;
 setCameraYaw(cameraOrbit.yaw+clamp(x,-1,1)*1.28*dt);
}
const thumbstick=$('thumbstick');
thumbstick.onpointerdown=e=>{
 if(stickPointer!==null||e.button!==0||!useStick()||!canControl())return;
 const index=duel?.turn??0;
 if(!players[index]||players[index].cpu||terminal(players[index]))return;
 e.preventDefault();stickPointer=e.pointerId;stickRunner=index;
 thumbstick.setPointerCapture(e.pointerId);moveStick(e);
};
thumbstick.onpointermove=moveStick;
for(const event of ['pointerup','pointercancel','lostpointercapture'])thumbstick.addEventListener(event,e=>{if(e.pointerId===stickPointer)resetStick()});
$('touch-toggle').onclick=()=>selectTouch(useStick()?'buttons':'stick');
coarsePointer.addEventListener('change',()=>{resetStick();syncTouch()});
const landscapeTouch=matchMedia('(orientation:landscape)');
let wasLandscape=landscapeTouch.matches;
function checkThumbstickOrientation(){
 if(wasLandscape===landscapeTouch.matches)return;
 wasLandscape=landscapeTouch.matches;resetStick();releaseCameraInput();syncTouch();
}
landscapeTouch.addEventListener('change',checkThumbstickOrientation);
wideRace.addEventListener('change',()=>{resetStick();syncTouch()});
addEventListener('resize',checkThumbstickOrientation);
function exitRaceFullscreen(){
 if(document.fullscreenElement)document.exitFullscreen?.()?.catch(()=>{});
}
function attemptRaceFullscreen(){
 // A real tap can restore native fullscreen; CSS never depends on its result.
 if(!focusRace()||raceFullscreenPending||document.fullscreenElement||!nativeRaceFullscreenAvailable()||
    (navigator.userActivation&&!navigator.userActivation.isActive))return;
 raceFullscreenPending=true;
 try{
  document.documentElement.requestFullscreen({navigationUI:'hide'}).then(()=>{
   if(!focusRace())exitRaceFullscreen();
  },()=>{}).finally(()=>{raceFullscreenPending=false;});
 }catch{raceFullscreenPending=false;}
}
$('focus-toggle').onclick=attemptRaceFullscreen;
$('race-exit').onclick=e=>openDialog('end',e);
function clearInputs(){resetStick();releaseCameraInput();for(const s of [...inputs,...taps])s.clear();document.querySelectorAll('[data-held]').forEach(b=>b.removeAttribute('data-held'));}
function canControl(){return players.length>0&&!paused&&!needsHandoff()&&!players.every(terminal)&&!$('dialog').open;}
function running(){return canControl()&&countdown<=0;}
function save(){if(mode==='online'){if(players[0])online?.save(players[0],elapsed);return;}if(players.length&&!players.every(terminal))write('current',{v:1,players,mode,elapsed,level,difficulty,courseLength,...(TRACK.variedCourses?{variedCourses:true}:{}),...(TRACK.spacedShelters?{spacedShelters:true}:{}),...(countdown>0?{countdown}:{}),...(duel?{duel}:{})});}
function start(resume,restart=false){
 if(mode!=='online'&&online?.roomOpen()){online.open('room');return;}
 if(!resume&&$('mode').value==='online'&&online){online.open('entry');return;}
 $('race-confetti').replaceChildren();$('point-note').hidden=true;$('point-note-opponent').hidden=true;pointNoticeUntil=[0,0];chimeNumber=0;
 const requestedMode=resume?.mode||$('mode').value;
 const named=[], n=requestedMode==='duo'?setupCount():1;
 const previousTrack=TRACK;
 const varied=resume?resume.variedCourses===true:true;
 const spaced=!resume||restart||resume.spacedShelters===true;
 if(resume)TRACK=courseTrack(resume.level,resume.courseLength,varied,spaced)||previousTrack;
 if(!resume){
  const used=new Set;
  for(let i=0;i<n;i++){
   const field=$(nameId(i)),owner=setupProfile(i),fur=preferredSkin(owner,skinFor($(skinId(i)).value)),typed=field.value.trim(),person=currentPerson(field);
   let name=typed||(requestedMode==='duo'?t('player')+' '+(i+1):fur);
   if(typed&&used.has(identity(name))){if(field.hidden){personSlot=i;openDialog('people');$('person-conflict').hidden=false;}else{field.setCustomValidity(t('different'));field.reportValidity();}return;}
   if(!typed)while(used.has(identity(name)))name=name.length>17?fur+' · '+(i+1):name+' · '+(i+1);
   used.add(identity(name));named.push({...racer(name,false,fur),owner,figure:person?.figure||''});
  }
  if(requestedMode==='cpu'){const other=availableRoster(named[0].owner).find(name=>name!==named[0].fur)||named[0].fur;named.push(racer(other,true));}
 }
 const candidate=resume?.players.map(restoreRacer)||named;
 if(!resume||restart){
  for(const [i,p] of candidate.entries()){
   if(p.cpu)continue;
   const owner=runnerProfile(p,i),entry=houseEntry(owner),state=RaceCare.pet(entry,p.fur);
   if(RaceCare.blocked(state)||RaceCare.weighStatus(entry,p.fur).due){TRACK=previousTrack;openHouse(owner,p.fur,'',undefined,{name:p.name,run:()=>start(resume,restart)});return;}
   p.raceFit=RaceCare.pace(state);
  }
 }
 clearInputs();mode=requestedMode;
 difficulty=resume&&!restart?difficultyFor(resume.difficulty):respectDifficultyFloor(resume?.difficulty??$('difficulty').value,difficultyFloor);
 const min=respectDifficultyFloor(difficulty,difficultyFloor);
 if(min!==difficultyFloor){difficultyFloor=min;write('difficulty-floor',min);}
 $('difficulty').value=respectDifficultyFloor($('difficulty').value,difficultyFloor);
 write('difficulty',$('difficulty').value);
 $('reset-note').hidden=true;
 courseLength=lengthFor(resume?resume.courseLength:$('course-length').value);
 level=resume?.level??Number($('course').value);
 if(!TRACKS[level]||(!resume&&!CourseOrder.atMost(level,profileData(setupProfile(0)).unlocked)))level=0;
 TRACK=courseTrack(level,courseLength,varied,spaced);
 players=candidate;elapsed=resume?.elapsed||0;duel=useDuel(resume,restart);
 replayIndex=0;lastReplayDraw=-1;racePlace=0;
 if(duel&&!duel.traces[duel.turn].frames.length)RaceGhost.sample(duel.traces[duel.turn],players[duel.turn],elapsed,true);

 countdown=!resume||restart?3:(resume.countdown||0);goTimer=0;
 listed=false;resultFocused=false;paused=false;savedAt=elapsed;$('setup').hidden=true;$('game').hidden=false;$('part-actions').hidden=false;
 if(!restart)window.scrollTo(0,0);
 buildRunners();translate();save();$('pause').focus({preventScroll:true});render();
 attemptRaceFullscreen();
 if((!resume||restart)&&!read(guideSeenKey(level),false))openGuide(level,true);
}
function makeCameraButton(dir){
 const left=dir<0,key=left?'J':'L',label=left?'cameraLeft':'cameraRight';
 const button=el('button',(left?'↶ ':'↷ ')+key,'camera-turn');
 button.type='button';button.dataset.cameraTurn=left?'left':'right';
 button.setAttribute('aria-keyshortcuts',key);
 const caption=el('span',t(label));caption.dataset.t=label;button.append(caption);
 const nudge=()=>{setCameraYaw(cameraOrbit.yaw+dir*.15);rememberCamera();};
 button.addEventListener('pointerdown',e=>{
  if(e.button!==0||!cameraAvailable()||cameraButtons.has(button))return;
  e.preventDefault();button.setPointerCapture(e.pointerId);
  cameraButtons.set(button,{id:e.pointerId,dir,repeatAt:performance.now()+220});
  button.setAttribute('data-held','');nudge();
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,e=>{
  if(cameraButtons.get(button)?.id===e.pointerId)releaseCameraButton(button);
 });
 // Keyboard and assistive-technology clicks activate the same step. A
 // pointer click has already moved the camera on pointerdown.
 button.addEventListener('click',e=>{if(e.detail===0&&cameraAvailable())nudge();});
 return button;
}
function buildRunners(){
ui=[];$('runners').replaceChildren();players.forEach((p,index)=>{
  if(duel&&index!==duel.turn)return;
  const box=el('div',null,'runner-card');box.style.setProperty('--player',colors[index]);
  const header=el('p');header.append(el('strong',p.name+(p.cpu?' · CPU':'')));
  const stat=el('small',null,'runner-status'), label=el('span',null,'runner-state'), value=el('span',null,'runner-value');
  stat.append(label,value);box.append(header,stat);
  if(!p.cpu){const controls=el('div',null,'runner-control');
   for(const action of ['left','up','down','right']){
    const b=el('button',names[action]);b.type='button';b.dataset.drive=action;b.dataset.player=index;b.append(el('span'));
    b.addEventListener('pointerdown',e=>{if(!canControl())return;e.preventDefault();b.setPointerCapture(e.pointerId);press(index,action,e.pointerId);b.dataset.held='';});
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>{inputs[index].delete(action+':'+e.pointerId);delete b.dataset.held;});
    for(const ev of ['keydown','keyup'])b.addEventListener(ev,e=>{if(!['Space','Enter'].includes(e.code))return;e.preventDefault();if(ev==='keydown'&&canControl()){if(!e.repeat)press(index,action,'button');}else inputs[index].delete(action+':button');b.toggleAttribute('data-held',ev==='keydown'&&canControl());});
    b.addEventListener('blur',()=>{inputs[index].delete(action+':button');if(![...inputs[index]].some(s=>s.startsWith(action+':')))delete b.dataset.held;});
    controls.append(b);
   }
   if(index===(duel?.turn??0))controls.append(makeCameraButton(-1),makeCameraButton(1));
   box.append(controls);
  } $('runners').append(box);ui[index]={label,value};
 });
}
function updateBoardPlayers(done,handoff){
 $('board-players').hidden=done||handoff;
 const second=!duel&&players[1];$('board-opponent').hidden=!second;
 const lanes=[[players[duel?.turn??0],duel?.turn??0,$('board-you-name'),$('race-points'),$('point-note')]];
 if(second)lanes.push([second,1,$('board-opponent-name'),$('race-points-opponent'),$('point-note-opponent')]);
 lanes.forEach(([p,index,title,badge,note],lane)=>{
  const role=p.cpu?t('boardComputer'):mode==='cpu'?t('boardYou'):duel?t('boardTurn'):lane||second&&!second.cpu?t('player')+' '+(lane+1):t('boardYou');
  const label=(duel&&racePlace?t('place')+' '+racePlace+' · ':role+' · ')+p.name+((p.onlineLook||p.fur)!==p.name?' ('+(p.onlineLook||p.fur)+')':'');
  const badgeKey=label+'|'+(p.cpu?'computer':p.figure||'');
  if(title.dataset.label!==badgeKey){title.dataset.label=badgeKey;title.replaceChildren(profileBadge(p.name,p.figure,p.cpu),document.createTextNode(label));}
  badge.hidden=p.cpu;
  if(!p.cpu){
   const balance=RaceCare.balance(houseEntry(runnerProfile(p,index))),earned=p.rewards?.length||0;
   const txt=duel?t('roundPoints')+': '+earned:t('pointsShort')+': '+balance+(earned?' +'+earned:'');
   if(badge.textContent!==txt)badge.textContent=txt;
   const hint=t('tokens')+': '+balance+(earned?' +'+earned+' '+t('runPoints'):'');
   if(badge.getAttribute('aria-label')!==hint)badge.setAttribute('aria-label',hint);
  }
  if(done||handoff||elapsed>=pointNoticeUntil[lane])note.hidden=true;
 });
}
function refresh(){
 if(!players.length)return;
 syncTouch();
 $('clock').textContent=fmt(elapsed);
 const target=t('target')+': '+fmtGoal(targetTime(level,difficulty,courseLength,TRACK.variedCourses===true,!TRACK.legacyFlax));
 if($('race-target').textContent!==target)$('race-target').textContent=target;
 $('race-target').classList.toggle('missed',hundredths(elapsed)>hundredths(targetTime(level,difficulty,courseLength,TRACK.variedCourses===true,!TRACK.legacyFlax)));
 $('progress').value=players[duel?.turn??0].x/TRACK.finish;
 players.forEach((p,i)=>{
  const crossing=TRACK.bridges?.findIndex(([a])=>between(p.x,a-120,a-WALL_DISTANCE+.05))??-1;
  const failureText=failureKey(p);
  const k=p.caught?failureText:p.hidden?(p.shelterPeekUntil>p.elapsed?(shelterDanger(p,TRACK)?'shelterWaiting':'shelterClear'):'hiddenSpot'):p.effect==='water'?(p.effectTime<WATER_SPLASH_END?'splashing':p.effectTime<WATER_GRIP?'waterPaddle':p.effectTime<WATER_CLIMB_END?'waterClimb':'waterShake'):p.effect==='eagle'||p.effect==='cat'?p.effectTime>=predatorSetDownAt(p.effect)?'backAtStart':p.effect==='eagle'?(TRACK.night?'owlCarries':'carried'):'catCarries':p.cat>=0?(p.elapsed-p.catAt>=CAT_POUNCE-CAT_LEAP?'catPouncing':'catWarning'):p.catCover>=0?(p.elapsed<p.catHideUntil?'catWaiting':'catClear'):p.eagle>=0?(TRACK.night?'owlDiving':'diving'):p.wheel>=0?'wheelRun':p.bridge>=0?'bridgeCross':p.butterflyUntil!=null?'butterflyWatch':p.flaxUntil!=null?(obstaclePhase(p,'flaxUntil',flaxPauseFor(TRACK))<.22?'flaxReaching':obstaclePhase(p,'flaxUntil',flaxPauseFor(TRACK))<.36?'flaxPulling':'flaxNibbling'):p.sandUntil!=null?'sandRolling':TRACK.wheels?.some(a=>atGate(p.x,a))?'wheelEnter':crossing>=0?(raftPose(p.elapsed,crossing,...TRACK.bridges[crossing]).left?'bridgeReady':'bridgeWait'):p.finished!==null?'finished':p.tunnel>=0?'tunnel':!p.sandBathed&&Math.abs(p.x-TRACK.sand)<=SAND_REACH?'sandEnter':availableShelter(p,TRACK)!==null?'shelterEnter':p.slow?'stumble':birdAhead(p)?(TRACK.night?'owlAhead':'bird'):p.climb>=0?'climbing':p.drop>=0?(p.safe?'descending':'tumbling'):p.ledge<0&&TRACK.ledges.some(([a])=>Math.abs(p.x-(a-WALL_DISTANCE))<.06)?'wall':p.ledge>=0&&p.x>=TRACK.ledges[p.ledge][1]-EDGE_DISTANCE?'edge':'run';
  if(ui[i]){
   const {label,value}=ui[i], state=t(k);
   const reading=k==='waterShake'?Math.max(1,Math.ceil(WATER_RECOVERY_TIME-p.effectTime))+'\u00a0s':p.finished!==null?fmt(p.finished):(p.wheel>=0?Math.floor(p.wheelCharge*100):Math.floor(p.x/TRACK.finish*100))+'\u00a0%';
   if(label.textContent!==state){label.textContent=state;label.title=state;}
   if(value.textContent!==reading)value.textContent=reading;
  }
 });
 if(mode==='online'){
  const p=players[0],done=terminal(p);
  $('race-target').hidden=false;$('pause').hidden=true;$('continue').hidden=true;
  $('finish-care').hidden=true;$('next-course').hidden=true;$('again').hidden=true;
  $('andy-after').hidden=true;$('pass-device').hidden=true;$('duel-turn').hidden=true;
  $('finish-exit').hidden=true;$('duel-rank').hidden=true;$('board-opponent').hidden=true;
  $('overlay').hidden=!done&&countdown<=0;
  $('overlay').classList.toggle('start-count',!done&&countdown>0);
  $('count-go').hidden=goTimer<=0;
  if(!done){
   const label=countdown>0?(online.round()>1?courseLabel(level)+' · ':'')+t('startIn')+' '+Math.ceil(countdown):'';
   if($('overlay-text').textContent!==label)$('overlay-text').textContent=label;
   $('finish-detail').textContent='';
  }
  updateBoardPlayers(done,false);
  $('race-points').textContent=t('roundPoints')+': '+racePointGain(p,level,difficulty,courseLength,TRACK.variedCourses===true,!TRACK.legacyFlax);
  online.paint(p,TRACK);
  return;
 }
 $('race-target').hidden=false;$('online-race-status').hidden=true;
 const handoff=needsHandoff();
 $('pass-device').hidden=!handoff;
 $('duel-turn').hidden=!duel;
 if(duel){
  const title=t('attemptOf')+' '+(duel.turn+1)+' '+t('of')+' '+players.length+' · '+players[duel.turn].name;
  if($('duel-turn').textContent!==title)$('duel-turn').textContent=title;
 }
 const done=players.every(terminal);
 if(done)$('replay-detail').hidden=true;
 const rules=duel?[level,difficulty,courseLength,TRACK.variedCourses===true]:null,{leaders}=done?raceStandings(players,rules):{leaders:[]},winner=leaders[0];
 $('finish-care').hidden=!done;
 $('overlay').hidden=!done&&!handoff&&!paused&&countdown<=0;$('continue').hidden=done||handoff||!paused;$('again').hidden=!done;$('finish-exit').hidden=!done;$('next-course').hidden=true;
 $('again').textContent=t('again');$('next-course').textContent=t('nextCourse');
 $('finish-exit').textContent=t('end');
 $('overlay').classList.toggle('start-count',!done&&!paused&&countdown>0);
 const startText=(duel?players[duel.turn].name+' · ':'')+t('startIn')+' '+Math.ceil(countdown);
 const go=$('count-go');go.hidden=goTimer<=0;
 $('pause').hidden=done;$('pause').disabled=done||handoff;
 const runner=players[duel?.turn??0];
 const advice=(done||handoff)&&runner.caught&&!runner.cpu?t(runner.failure==='water'?'andyWater':runner.failure==='cat'?'andyCat':'andyEagle'):'';
 $('andy-after').hidden=!advice;if($('andy-after-tip').textContent!==advice)$('andy-after-tip').textContent=advice;
 updateBoardPlayers(done,handoff);
 setButtonHint($('pause'),t(paused?'resume':'pause'));
 $('pause').classList.toggle('is-paused',paused);
 const overlayText=handoff?t('passDevice')+' · '+players[duel.turn+1].name:done?(!winner?t(players.length===1?failureKey(players[0]):'fightOver'):players.length===1?t('finished')+' · '+fmt(winner.finished):leaders.length>1?t('tie')+' · '+leaders.map(p=>p.name).join(' / '):winner.name+' '+t('wins')):paused?t('paused'):countdown>0?startText:'';
 if(handoff)$('pass-device').textContent=players[duel.turn+1].name+' '+t('startNamed');
 if($('overlay-text').textContent!==overlayText)$('overlay-text').textContent=overlayText;
 const humans=players.filter(p=>!p.cpu), finishDetail=$('finish-detail');
 if(handoff&&duel.completedTurn!==duel.turn){
  duel.completedTurn=duel.turn;
  RaceGhost.sample(duel.traces[duel.turn],players[duel.turn],elapsed,true);save();
  $('pass-device').focus({preventScroll:true});
 }
 $('duel-rank').hidden=!duel||!done;
 if(!duel||!done)$('duel-rank-list').replaceChildren();
 if(duel&&done)showRank();
 if(done&&!listed){
  listed=true;write('current',null);
  const scores=new Map(read('scores',[]));
  for(const p of humans){
   const k=runnerProfile(p,players.indexOf(p)),finished=p.finished!==null&&!p.caught;
   const gain=racePointGain(p,level,difficulty,courseLength,TRACK.variedCourses===true,!TRACK.legacyFlax);
   if(gain)scores.set(k,(scores.get(k)||0)+gain);
   if(finished){
    progress.set(k,applyFinish(profileData(k),p.finished,level,difficulty,courseLength,TRACK.variedCourses===true));
   }
   const entry=houseEntry(k);
   const house=RaceCare.raceResult(entry,p.fur,{courseLength,ratio:clamp(p.x/TRACK.finish,0,1),gain,ateFlax:p.flaxEaten===true,tookSandBath:p.sandBathed===true});
   if(finished)house.runs={...house.runs,[p.fur]:(house.runs[p.fur]||0)+1};
   houseStats.set(k,house);
  }
  saveProgress(progress);write('scores',[...scores]);write('house',[...houseStats]);setupProgress();
  const h=read('history',[]);write('history',[{mode,level,difficulty,courseLength,players:players.map(({name,finished,caught,failure})=>({name,finished,caught,failure}))},...h].slice(0,20));clearInputs();
 }
 if(done){
  $('next-course').hidden=!humans.some(p=>CourseOrder.atMost(CourseOrder.next(level),profileData(runnerProfile(p,players.indexOf(p))).unlocked));
  const result=humans.map(p=>{
   const note=p.caught?t(failureKey(p)):meetsTarget(p.finished,level,difficulty,courseLength,TRACK.variedCourses===true)?t('goalHit'):t('goalMiss');
   const extra=(p.flaxEaten?' · '+t('flaxAte'):'')+(p.sandBathed?' · '+t('sandSpent'):'');
   return humans.length===1?note+extra:p.name+': '+(p.finished!==null?fmt(p.finished)+' · ':'')+note+extra;
  });
  finishDetail.textContent=duel?t('pointsDiscount'):target+' · '+result.join(' / ');
  const p=runner,entry=houseEntry(runnerProfile(p,players.indexOf(p)));
  const gain=racePointGain(p,level,difficulty,courseLength,TRACK.variedCourses===true,!TRACK.legacyFlax);
  $('finish-tokens').textContent='+'+gain+' '+t('pointGain')+' · '+t('tokens')+': '+RaceCare.balance(entry);
 }else if(handoff){const p=players[duel.turn];finishDetail.textContent=p.name+' · '+(p.finished===null?t(failureKey(p))+' · '+percentReached(duelResult(p,level,difficulty,courseLength,TRACK.variedCourses===true).distance):fmt(p.finished))+' · +'+racePointGain(p,level,difficulty,courseLength,TRACK.variedCourses===true,!TRACK.legacyFlax)+' '+t('pointsShort');}else finishDetail.textContent='';
 if(done&&!resultFocused){
  resultFocused=true;($('next-course').hidden?$('again'):$('next-course')).focus({preventScroll:true});
 }

}
function percentReached(x){return Math.floor(clamp((x??0)/TRACK.finish,0,1)*100)+' %';}
function showRank(){
 const list=$('duel-rank-list');
 const {ranked:sorted,results}=raceStandings(players,[level,difficulty,courseLength,TRACK.variedCourses===true]);
 let place=0,previous=-1;
 list.replaceChildren(...sorted.map((p,i)=>{
  const r=results.get(p);
  if(!Number.isFinite(r.adjusted)||r.adjusted!==previous)place=i+1;
  previous=r.adjusted;
  const detail=Number.isFinite(r.time)
   ?t('scoredTime')+' '+fmt(r.adjusted/100)+' · '+t('rawTime')+' '+fmt(r.time/100)+' − '+fmt((r.time-r.adjusted)/100)
   :t(failureKey(p))+' · '+percentReached(r.distance);
  const li=el('li');li.value=place;li.append(el('strong',p.name),el('small',detail+' · +'+r.points+' '+t('pointsShort')));
  const care=[p.flaxEaten?t('flaxAte'):'',p.sandBathed?t('sandSpent'):''].filter(Boolean).join(' · ');
  if(care)li.append(el('small',care));
  return li;
 }));
}
const landscapeCompare=matchMedia('(orientation: landscape)'), roomyRace=matchMedia('(orientation: landscape) and (min-width: 1050px) and (min-height: 580px) and (pointer: fine)');
let compareNodes=[],cachedGhosts=[],showDetail=false,racePlace=0;
$('replay-detail').onclick=()=>{showDetail=!showDetail;updateReplayMenu(false);render();};
const compactReplay=matchMedia('(orientation:portrait) and (max-width:285px), (orientation:portrait) and (max-width:420px) and (max-height:520px)');
const replayButton=$('compact-replay');
function replayCanvasVisible(){return !compactReplay.matches||replayButton.getAttribute('aria-expanded')==='true';}
replayButton.onclick=()=>{
 replayButton.setAttribute('aria-expanded',String(!replayCanvasVisible()));lastReplayDraw=-1;render();
};
compactReplay.addEventListener('change',()=>{lastReplayDraw=-1;if(players.length)render();});
function updateReplayMenu(reset=true){
 const pane=$('duel-spectator'),select=$('replay-select'),compare=$('race-compare');
 const has=!!duel&&duel.turn>0;
 const detail=$('replay-detail');
 pane.hidden=!has||(landscapeCompare.matches&&!(roomyRace.matches&&showDetail));
 compare.hidden=!has;
 detail.hidden=!has||!roomyRace.matches;
 detail.setAttribute('aria-expanded',String(!pane.hidden));
 if(!has)racePlace=0;
 if(!has){compare.replaceChildren();compareNodes=[];cachedGhosts=[];return;}
 const ids=Array.from({length:duel.turn},(_,i)=>i);
 if(reset||!ids.includes(replayIndex))replayIndex=ids[ids.length-1];
 select.replaceChildren(...ids.map(i=>{
  const p=players[i],r=duelResult(p,level,difficulty,courseLength,TRACK.variedCourses===true);
  const o=el('option',p.name+(p.finished===null?' · '+t('out')+' '+percentReached(r.distance):' · '+fmt(p.finished)));o.value=i;return o;
 }));
 select.value=replayIndex;lastReplayDraw=-1;
 compareNodes=ids.map(i=>{
  const node=el('span'),name=el('strong',players[i].name),metric=el('small');
  node.append(name,metric);return {node,name,metric};
 });
 compare.replaceChildren(...compareNodes.map(x=>x.node));
}
for(const media of [landscapeCompare,roomyRace])media.addEventListener('change',()=>{if(mode!=='online')updateReplayMenu(false);if(players.length)render();});
function handOver(){
 if(!needsHandoff())return;
 pointNoticeUntil=[0,0];racePlace=0;
 clearInputs();duel.turn++;elapsed=0;last=0;savedAt=0;countdown=3;goTimer=0;paused=false;chimeNumber=0;
 RaceGhost.sample(duel.traces[duel.turn],players[duel.turn],0,true);
 updateReplayMenu();buildRunners();translate();save();$('pause').focus({preventScroll:true});render();attemptRaceFullscreen();
}
$('pass-device').onclick=handOver;
$('replay-select').onchange=()=>{
 const next=Number($('replay-select').value);
 if(duel&&next>=0&&next<duel.turn){replayIndex=next;lastReplayDraw=-1;render();}
};
function togglePause(){if(!players.length||needsHandoff()||players.every(terminal))return;paused=!paused;clearInputs();save();refresh();if(!paused)attemptRaceFullscreen();}
function press(index,action,source){
 inputs[index].add(action+':'+source);
 taps[index].add(action);
}
function inputFor(i){
 const a=Object.fromEntries([...inputs[i]].map(k=>[k.split(':')[0],true]));
 for(const k of taps[i]){
  if(k==='up'||k==='down')a[k]=true;else a[k==='left'?'pulseLeft':'pulseRight']=true;
 }
 taps[i].clear();
 return a;
}
function frame(now){
 if(stickPointer!==null)checkThumbstickOrientation();
 const dt=last?Math.min(.035,(now-last)/1000):0;last=now;
 tickCamera(dt);
 if(mode==='online'&&players[0]){
  const p=players[0],startAt=online.clock(),nowMs=Date.now();
  const prior=countdown;
  countdown=Math.max(0,(startAt-nowMs)/1000);
  if(countdown>0){
   const n=Math.ceil(countdown);if(n!==chimeNumber&&n<=3){chimeNumber=n;raceSound.play('count');}
  }else if(prior>0){taps.forEach(a=>a.clear());goTimer=.6;raceSound.play('go');}
  else goTimer=Math.max(0,goTimer-dt);
  if(countdown<=0&&!terminal(p)){
   const target=Math.min(1200,Math.max(elapsed,(nowMs-startAt)/1000));
   // Room time does not pause on a slow frame or when a tab loses focus.
   // Time missed while suspended is simulated with neutral controls.
   const neutral=document.hidden||$('dialog').open;
   let budget=180;
   while(elapsed+.07<target&&budget-->0&&!terminal(p)){
    const step=Math.min(.05,target-elapsed);elapsed+=step;advance(p,step,{});
   }
   if(!terminal(p)&&elapsed<target&&target-elapsed<=.071){
    const step=Math.min(.04,target-elapsed);elapsed+=step;
    advanceWithRaceSound(p,step,neutral?{}:inputFor(0));
   }
   if(elapsed>=1200&&!terminal(p)){p.caught=true;p.failedAt=p.x;}
   if(elapsed-savedAt>.6||terminal(p)){save();savedAt=elapsed;}
  }
  if(countdown<=0)online.report(p,elapsed,TRACK,racePointGain(p,level,difficulty,courseLength,TRACK.variedCourses===true,!TRACK.legacyFlax));
  refresh();render();requestAnimationFrame(frame);return;
 }
 if(canControl()&&countdown>0){
  const count=Math.ceil(countdown);if(chimeNumber!==count){chimeNumber=count;raceSound.play('count');}countdown=Math.max(0,countdown-dt);if(countdown===0){raceSound.play('go');chimeNumber=0;}if(countdown===0){goTimer=.6;taps.forEach(s=>s.clear());}
  refresh();
 }else if(running()){
  goTimer=Math.max(0,goTimer-dt);
  elapsed+=dt;
  players.forEach((p,i)=>{if(duel&&i!==duel.turn)return;const a=p.cpu?raceBot(p,difficulty,dt):inputFor(i);advanceWithRaceSound(p,dt,a)});
  if(duel)RaceGhost.sample(duel.traces[duel.turn],players[duel.turn],elapsed);

  if(elapsed-savedAt>.9){save();savedAt=elapsed;}refresh();
 }
 if(players.length&&sceneChanged())render();requestAnimationFrame(frame);
}
// While paused, finished, waiting for a hand-over or behind a dialog the
// picture does not move. Skip repainting the same frame sixty times a second.
let lastScene='';
function sceneChanged(){
 const box=$('scene').getBoundingClientRect(),replay=$('replay-scene').getBoundingClientRect();
 const key=JSON.stringify([view,level,TRACK.finish,elapsed,countdown>0,cameraOrbit.yaw,lang,replayIndex,showDetail,duel?.turn,box.width,box.height,replay.width,replay.height,landscapeCompare.matches,reduceRaceMotion.matches,players]);
 if(key===lastScene)return false;
 lastScene=key;return true;
}
function keyFor(code){
 const k=keys[code];if(!k)return null;
 return duel?[duel.turn,k[1]]:hasSingleControl()?[0,k[1]]:k;
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&focusRace()&&!document.fullscreenElement&&!$('dialog').open){e.preventDefault();openDialog('end');return;}const k=keyFor(e.code);if(!k||!canControl()||e.altKey||e.ctrlKey||e.metaKey||!players[k[0]]||players[k[0]].cpu)return;e.preventDefault();if(!e.repeat)press(k[0],k[1],e.code)});
document.addEventListener('keyup',e=>{const k=keyFor(e.code);if(k)inputs[k[0]].delete(k[1]+':'+e.code)});
function away(){clearInputs();if(mode==='online'){save();return;}if(canControl()){paused=true;refresh();}save();}
addEventListener('blur',away);addEventListener('pagehide',()=>{rememberCamera();save()});document.addEventListener('visibilitychange',()=>{if(document.hidden)away()});
$('difficulty').onchange=()=>{write('difficulty',difficultyFor($('difficulty').value));updateSetupTarget();};
$('course').onchange=updateSetupTarget;
$('course-length').onchange=()=>{write('course-length',lengthFor($('course-length').value));updateSetupTarget();};
$('duel-count').onchange=()=>{write('duel-count',setupCount());setupGuests();defaultDuelNames();translate();};
$('mode').onchange=()=>{if($('mode').value!=='online')write('mode',$('mode').value);setupGuests();defaultDuelNames();translate()};$('hamster').onchange=()=>{write('hamster',$('hamster').value);setupProgress();};$('hamster2').onchange=()=>{write('hamster2',$('hamster2').value);setupProgress();};
for(const id of ['name1','name2'])$(id).oninput=()=>manualName($(id));
$('setup-form').onsubmit=e=>{e.preventDefault();start()};$('resume').onclick=()=>{const x=validResume(read('current',null));if(x)start(x);else $('resume').hidden=true};
$('pause').onclick=togglePause;$('continue').onclick=togglePause;
function raceAgain(course){start({mode,level:course,difficulty:$('difficulty').value,courseLength,players:players.map(p=>({...racer(p.name,p.cpu,p.fur),owner:p.owner,figure:p.figure})),elapsed:0},true);}
$('again').onclick=()=>mode==='online'?online.repeat():raceAgain(level);
$('finish-exit').onclick=()=>mode==='online'?online.exit():leaveRace();
function resetGame(){
 const prefix='rennen4m3:',keep=new Set(['lang','theme','sound','touch-control','view',cameraSavedKey]);
 try{
  const keys=Array.from({length:localStorage.length},(_,i)=>localStorage.key(i));
  for(const key of keys)if(key?.startsWith(prefix)&&!keep.has(key.slice(prefix.length)))localStorage.removeItem(key);
 }catch{
  const error=$('reset-error');error.textContent=t('resetFail');return;
 }
 progress.clear();houseStats.clear();difficultyFloor=null;countdown=0;elapsed=0;paused=false;
 $('mode').value='solo';$('duel-count').value='2';$('difficulty').value='normal';$('course-length').value='short';
 for(const id of ['name1','name2']){const field=$(id);field.value='';delete field.dataset.person;delete field.dataset.guest;}$('hamster').value='Flocke';$('hamster2').value='Pünktchen';
 setupGuests();leaveRace();$('course').value='0';translate();
 const note=$('reset-note');note.textContent=t('resetDone');note.hidden=false;
}
function leaveRace(){
 // Leaving the finished race is explicit; restarting or advancing keeps the current view.
 const wasOnline=mode==='online';
 clearInputs();
 players=[];duel=null;mode='solo';
 if(!wasOnline)write('current',null);
 $('game').hidden=true;$('part-actions').hidden=true;$('setup').hidden=false;
 $('resume').hidden=!validResume(read('current',null));
 $('race-compare').hidden=true;$('duel-spectator').hidden=true;
 $('online-race-status').hidden=true;syncTouch();exitRaceFullscreen();
 if($('dialog').open)$('dialog').close();
 setupProgress();$('setup-form').querySelector('button').focus();
}
$('next-course').onclick=()=>{
 if(mode==='online'){online.chooseCourse();return;}
 const next=CourseOrder.next(level);
 if(!$('next-course').hidden&&players.some((p,i)=>!p.cpu&&CourseOrder.atMost(next,profileData(runnerProfile(p,i)).unlocked))){
  $('course').value=next;raceAgain(next);
 }
};
function setRaceView(next){
 if(!['side','top','3d'].includes(next))return;
 view=next;write('view',view);viewButtons();lastReplayDraw=-1;if(players.length)render();
}
document.querySelectorAll('[data-race-views] button[data-view]').forEach(b=>{b.type='button';b.onclick=()=>setRaceView(b.dataset.view);});
$('compact-view').onchange=e=>setRaceView(e.target.value);
$('language').onchange=()=>{const open=$('dialog').open, title=dialogKey;lang=$('language').value;write('lang',lang);translate();if(open)renderDialog(title)};
let dialogKey='', rationTicker=0, trigger, guide=null, houseSelected='Flocke', houseScreen='overview', retirementConfirm=false, houseOwner=null, houseNotice='',houseRetry=null;
function guideSeenKey(course){
 const track=TRACKS[course];
 return (track?.cats?.length?'andy-seen-cat-':track?.flax?'andy-seen-flax-':track?.sand?'andy-seen-sand-':track?.birds?.length||track?.bridges?.length?'andy-seen-patrol-':'andy-seen-')+course;
}
const guideSound=RaceSound.create();
let disposeExample=()=>{};
function addGuideExample(parent,key){
 const clip=RaceDemo.make(key,skinFor(players[duel?.turn??0]?.fur??$('hamster').value),{racer,advance,birdFlight,EAGLE_EXIT_TIME,CAT_EXIT_TIME});
 if(!clip)return;
 const camera=view,caption=RaceDemo.captions[key][lang==='en'?1:0];
 const figure=el('figure',null,'andy-example'),canvas=el('canvas'),foot=el('figcaption');
 const action=el('button',t('examplePlay')),audio=el('button'),controls=el('div',null,'andy-example-controls');
 action.type=audio.type='button';canvas.dataset.camera=camera;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',caption);
 const updateAudio=()=>{audio.textContent=t(soundEnabled?'soundOn':'soundOff');audio.setAttribute('aria-pressed',String(soundEnabled));};
 updateAudio();controls.append(action,audio);
 foot.append(el('span',t(camera==='3d'?'three':camera)),controls);
 figure.append(canvas,foot);parent.append(figure);
 const draw=RaceRenderer.create(canvas,{birdFlight,birdThreat,DIVE_TIME,EAGLE_SHADOW,EAGLE_RETREAT,raftPose,catPose,predatorSetDownAt,WATER_RING_DROP,WATER_GRIP,WATER_CLIMB_END,obstaclePhase,flaxPauseFor,SAND_PAUSE,SAND_ROLLS,BUTTERFLY_PAUSE,language:()=>lang});
 let index=0,request=0,started=null,played=false;
 const paint=()=>{const f=clip.frames[index];draw(camera,clip.track,clip.level,[f.p],f.time);};
 const stop=()=>{cancelAnimationFrame(request);guideSound.setEnabled(false);request=0;started=null;action.textContent=t(played?'exampleAgain':'examplePlay');};
 const tick=(now)=>{
  if(!figure.isConnected||!$('dialog').open){stop();return;}
  started??=now;
  const next=Math.min(clip.frames.length-1,Math.floor((now-started)*clip.fps/1000));
  for(let i=Math.max(index+1,next-5);i<=next;i++){
   for(const cue of RaceSound.transitions(clip.frames[i-1].p,clip.frames[i].p,WATER_SOUND_CUES,SAND_PAUSE,FLAX_PAUSE))guideSound.play(cue==='dive'&&clip.track.night?'owlDive':cue);
  }
  index=next;paint();
  if(index<clip.frames.length-1)request=requestAnimationFrame(tick);else stop();
 };
 action.onclick=()=>{
  if(request){stop();return;}
  index=0;played=true;guideSound.setEnabled(soundEnabled);guideSound.arm();
  action.textContent=t('exampleStop');request=requestAnimationFrame(tick);
 };
 audio.onclick=()=>{
  setRaceSound(!soundEnabled);updateAudio();
  guideSound.setEnabled(!!request&&soundEnabled);if(request)guideSound.arm();
 };
 const observer=new ResizeObserver(paint);observer.observe(canvas);
 disposeExample=()=>{stop();observer.disconnect();};
}
function sandInfo(){
 const details=el('details',null,'house-extra');
 details.append(el('summary',t('sandReal')),el('p',t('sandWhy')));
 const list=el('ul');
 for(const key of ['sandRobo','sandDjung','sandGold','sandWild'])list.append(el('li',t(key)));
 const link=el('a',t('sandSource'));
 link.href='https://www.lucy-seelenhamster.de/Vermittlung/';
 link.target='_blank';link.rel='noopener noreferrer';
 details.append(list,link);
 return details;
}
function openGuide(course,automatic=false){
 guide={course,step:0,automatic};
 if($('dialog').open)renderDialog('andy');else openDialog('andy');
}
function releaseGuide(){
 if(guide?.automatic)write(guideSeenKey(guide.course),true);
 guide=null;$('dialog').close();
}
const WEIGHT_STATES=['light','fine','heavy'];
const WEIGHT_LABELS=['weightLight','weightFine','weightHeavy'];
function drawScale(picture,fur,weighed,state,current){
 const c=picture.getContext('2d');c.clearRect(0,0,picture.width,picture.height);
 c.fillStyle='#ddeddb';c.fillRect(0,0,picture.width,picture.height);
 c.fillStyle='#6b9679';c.fillRect(29,74,182,38);
 c.fillStyle='#acc9a7';c.fillRect(20,68,200,12);
 c.fillStyle=current?['#8d2633','#225644','#7b490c'][RaceCare.weightBand(state)]:'#243b31';c.fillRect(90,83,60,21);
 c.font='15px system-ui';c.textAlign='center';c.fillStyle='#d5fff3';
 c.fillText(weighed?localNumber(RaceCare.weightGrams(state,HAMSTERS[fur].grams))+' g':'—',120,99);
 HamsterArt.draw(c,{x:118,y:68,groundY:68,scale:fur==='Ähre'?1.17:fur==='Kiesel'?1.09:.86,p:racer(fur),reduced:true});
 c.textAlign='left';
}

function openDialog(k,e){if(k==='end'&&mode==='online'){online.open('close');return;}if(k==='end'&&players.length&&players.every(terminal)){leaveRace();return;}trigger=e?.currentTarget||document.activeElement;clearInputs();save();renderDialog(k);$('dialog').showModal();$('close').focus();}
$('dialog').addEventListener('close',()=>{
 if($('dialog').open)return;
 disposeExample();disposeExample=()=>{};
 clearInterval(rationTicker);rationTicker=0;houseRetry=null;
 if(dialogKey==='andy'&&guide?.automatic){write(guideSeenKey(guide.course),true);guide=null;}
 if(trigger?.isConnected&&!trigger.closest('[hidden]'))trigger.focus();
});
function localNumber(n){return String(n).replace('.',lang==='de'?',':'.');}
function openHouse(owner,fur,notice='',event,retry=null){
 houseOwner=owner;houseSelected=skinFor(fur);houseScreen='overview';houseNotice=notice;houseRetry=retry;
 retirementConfirm=false;openDialog('house',event);
 $('modal').scrollTop=0;
 if(retry)$('care-reason')?.focus({preventScroll:true});
}
function renderDialog(k){
 disposeExample();disposeExample=()=>{};
 clearInterval(rationTicker);rationTicker=0;
 const m=$('modal'),openPanels=new Set(k==='house'&&dialogKey==='house'&&$('dialog').open?[...m.querySelectorAll('details[open]')].map(e=>e.id):[]);
 const inHouse=k==='house',headActions=$('house-head-actions'),dock=$('house-dock');
 dialogKey=k;$('dialog').toggleAttribute('data-house',inHouse);$('dialog-head').classList.toggle('bar',inHouse);
 headActions.hidden=dock.hidden=!inHouse;
 if(headActions.hasChildNodes())headActions.replaceChildren();
 if(dock.hasChildNodes())dock.replaceChildren();
 m.replaceChildren();
 if(k==='online'){online?.build(m,$('modal-title'));return;}
 $('modal-title').textContent=t(k);
 const p=s=>m.append(el('p',s));const button=(key,fn,primary=false)=>{const b=el('button',t(key),primary?'primary':null);b.onclick=fn;m.append(b);return b;}
 if(k==='people'){
  const input=$(nameId(personSlot)),profiles=localProfiles(),active=currentPerson(input,profiles),used=namesInUse(personSlot);
  const conflict=el('p',t('different'));conflict.id='person-conflict';conflict.hidden=true;m.append(conflict);
  const list=el('div',null,'person-list');
  for(const profile of profiles){
   const b=el('button',null,'person-row'),label=el('span');
   const blocked=used.has(identity(profile.name));
   b.type='button';b.disabled=blocked;b.setAttribute('aria-pressed',String(active?.id===profile.id));
   label.append(el('strong',profile.name),el('small',blocked?t('alreadyPlaying'):profile.id==='__self__'?t('ownProfile'):t('playerProfile')));
   b.append(profileBadge(profile.name,profile.figure),label);
   b.onclick=()=>{setPerson(input,profile);$('dialog').close();};
   list.append(b);
  }
  m.append(list);
  button('guestName',()=>{
   const value=active?'':input.value;
   setPerson(input,null);input.value=value;manualName(input);
   trigger=input;$('dialog').close();input.focus();
  });
  return;
 }
 if(k==='andy'&&guide){
  const steps=COURSE_GUIDES[guide.course]||['run','goal'];
  const heading=el('h3',courseLabel(guide.course));m.append(heading);
  const panel=el('div',null,'andy-guide'),pic=el('img');pic.alt='Andy';pic.width=76;pic.height=76;pic.src=ANDY_PORTRAIT;
  const bubble=el('div',null,'andy-bubble');
  const step=steps[guide.step];
  bubble.append(el('strong','Andy'),el('p',ANDY_GUIDE[step][lang==='en'?1:0]));
  panel.append(pic,bubble);m.append(panel);addGuideExample(m,step);if(step==='sand')m.append(sandInfo());m.append(el('small',(guide.step+1)+' / '+steps.length));
  const last=guide.step+1===steps.length,actions=el('div',null,'andy-actions');
  const move=(delta)=>{
   guide.step+=delta;renderDialog('andy');
   $('modal').querySelector(delta<0&&guide.step>0?'.andy-back':'.andy-advance').focus();
  };
  if(guide.step>0){
   const back=button('andysBack',()=>move(-1));back.classList.add('andy-back');actions.append(back);
  }
  const next=button(last?'andysDone':'andysNext',()=>{if(last)releaseGuide();else move(1);},true);
  next.classList.add('andy-advance');actions.append(next,button('andysSkip',releaseGuide));m.append(actions);
 }
 if(k==='house'){
  const owner=houseOwner??setupProfile(0),h=houseEntry(owner);
  const fur=houseSelected,doc=HAMSTERS[fur],state=RaceCare.pet(h,fur),retired=h.retired.includes(fur),available=availableSkin(owner,fur);
  const check=RaceCare.weighStatus(h,fur),measuredWeight={weight:check.lastWeight},currentMeasurement=check.fresh&&check.lastWeight===state.weight,weightIndex=RaceCare.weightBand(measuredWeight);
  const targetRange=RaceCare.comfortRange(doc.grams).map(localNumber).join('–')+' g';
  const weightNotice=()=>{
   const notice=el('div',null,'weight-notice');
   notice.dataset.weight=WEIGHT_STATES[weightIndex];
   const symbol=el('span',weightIndex===0?'↓':weightIndex===2?'↑':'✓','weight-symbol');symbol.setAttribute('aria-hidden','true');
   const label=el('strong');label.append(symbol,t(WEIGHT_LABELS[weightIndex]));
   notice.append(label,el('p',t(weightIndex===0?'weightSlowLight':weightIndex===2?'weightSlowHeavy':'houseFine')));
   const {lowWeight,lowEnergy}=RaceCare.gate(state);
   if(lowWeight)notice.append(el('small',t('weightRaceStop')));
   else if(!lowEnergy)notice.append(el('small',t('weightRacePace')+': '+Math.round(RaceCare.pace(state)*100)+' %'));
   return notice;
  };
  const wild=doc.species==='field',source=(key,href)=>{const a=el('a',t(key));a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a;};
  const profileSource='https://ffh-arten.naturschutzinformationen.nrw.de/ffh-arten/de/arten/gruppe/saeugetiere/kurzbeschreibung/152014';
  const studySource='https://onlinelibrary.wiley.com/doi/full/10.1111/jsap.13527';
  const realWeight=()=>el('p',t(wild?'fieldWeight':'petWeight')+': '+doc.range.map(localNumber).join('–')+' g. '+t('weightCompareNote'));
  const {lowWeight,lowEnergy}=RaceCare.gate(state);
  const due=check.due,blocked=due||lowWeight||lowEnergy;
  const next=due?'scale':lowWeight||lowEnergy?'feed':null;
  const nav=el('nav',null,'house-nav');nav.setAttribute('aria-label',t('houseCareNav'));headActions.append(nav);
  const openPane=(screen,focusId)=>{
   houseScreen=screen;renderDialog('house');m.scrollTop=0;$(focusId)?.focus({preventScroll:true});
  };
  function navButton(id,key,screen,go){
   const b=el('button',t(key),blocked&&screen===next&&!(houseRetry&&due&&houseScreen==='overview')?'primary':null);
   b.type='button';b.id=id;
   if(houseScreen===screen)b.setAttribute('aria-current','page');
   b.onclick=go;nav.append(b);
  }
  const measure=()=>{
   if(available||retired){
    houseStats.set(owner,RaceCare.weigh(houseEntry(owner),fur));write('house',[...houseStats]);setupProgress();
   }
   openPane('scale',available||retired?'house-reading-result':'house-scale-open');
  };
  navButton('house-overview','houseOverview','overview',()=>openPane('overview','house-overview'));
  navButton('house-scale-open','weigh','scale',measure);
  navButton('house-feed-open','houseFeed','feed',()=>openPane('feed','house-feed-open'));

  if(houseRetry){
   const gate=el('section',null,'care-gate');gate.id='care-reason';gate.tabIndex=-1;m.append(gate);
   const detail=el('div');detail.setAttribute('role','status');
   detail.append(el('strong',t(blocked?'houseBlockedTitle':'houseReadyTitle')+' · '+houseRetry.name));
   if(due)detail.append(el('p',houseRetry.name+' '+t(check.races>=RaceCare.CHECK_AFTER_RACES?'checkRuns':'checkSuspect')));
   else if(lowWeight)detail.append(el('p',houseRetry.name+' '+t('careTooLight')));
   else if(lowEnergy)detail.append(el('p',houseRetry.name+' '+t('careTooTired')));
   if(blocked)detail.append(el('small',t(due?'nextWeigh':lowWeight?'nextFeed':'nextRest')));
   else detail.append(el('p',t('careReady')));
   gate.append(detail);
   if(due&&houseScreen==='overview'){
    const weighNow=el('button',t('houseWeighNow'),'primary care-weigh-now');
    weighNow.type='button';weighNow.id='care-weigh-now';weighNow.onclick=measure;gate.append(weighNow);
   }
  }
  const go=el('button',t(houseRetry?'careGo':focusRace()?'houseReturnRace':'houseReturn'),'primary');
  go.type='button';go.id=houseRetry?'care-continue':'care-return';
  const dockNote=el('small',houseRetry&&blocked?t(due?'houseDockWeigh':lowWeight?'houseDockFeed':'houseDockRest'):'','house-dock-note');
  go.disabled=!!houseRetry&&blocked;
  if(houseRetry)go.setAttribute('aria-describedby','care-reason');
  go.onclick=()=>{const retry=houseRetry;houseRetry=null;$('dialog').close();retry?.run();};
  dock.append(dockNote,go);


  if(houseScreen==='scale'){
   if(!available&&!retired){p(t('houseLockedCare'));return;}
   const page=el('div',null,'house-scale-screen');m.append(page);
   const reading=el('div',null,'house-reading'),instructions=el('section',null,'house-instructions');page.append(reading,instructions);
   reading.append(el('h3',fur+' · '+t(doc.species)));
   const picture=el('canvas');picture.width=240;picture.height=115;picture.className='house-scale';picture.setAttribute('aria-hidden','true');
   reading.append(picture,el('small',t('gameWeightBand')+': '+targetRange));drawScale(picture,fur,check.checked,measuredWeight,currentMeasurement);
   const result=el('div');result.id='house-reading-result';result.tabIndex=-1;result.setAttribute('role','status');
   if(currentMeasurement)result.append(el('h3',t('houseMeasured')));
   if(check.checked)result.append(el('p',t(currentMeasurement?'weight':'checkLast')+': '+localNumber(RaceCare.weightGrams(measuredWeight,doc.grams))+' g','scale-result'));
   result.append(currentMeasurement?weightNotice():el('p',t('houseUseScale')));
   instructions.append(result,el('small',t('houseMeasureTip')));
   const comparison=el('details',null,'house-extra');comparison.append(el('summary',t('scaleRanges')),realWeight(),source('weightRef',wild?profileSource:studySource));m.append(comparison);
   return;
  }

  if(houseScreen==='feed'){
   const heading=el('h3',fur+' · '+t('houseFeed'));
   if(retired){m.append(heading);p(fur+' '+t('retireStory'));return;}
   if(!available){m.append(heading);p(t('houseLockedCare'));return;}
   if(houseNotice){const message=el('p',houseNotice);message.setAttribute('role','status');m.append(message);}
   const points=RaceCare.balance(h),meta=el('div',null,'house-food-meta');
   meta.append(heading,el('small',t('costBalance')+': '+points,'house-points'));m.append(meta);
   if(houseRetry&&due){p(t('weighBeforeFood'));return;}
   const menu=el('div',null,'house-food-menu'),options={};m.append(menu);
   const names={recovery:['recovery','foodRecoveryEffect'],basic:['basic','foodBasicEffect'],mix:['mix','foodMixEffect'],greens:['greens','foodGreensEffect'],rest:['rest','foodRestEffect']};
   for(const kind of ['recovery','basic','mix','greens','rest']){
    const row=el('section',null,'house-food'),left=el('div'),b=el('button',t(names[kind][0])),availability=el('small');
    b.type='button';b.dataset.feed=kind;left.append(b,el('small',t(names[kind][1])),availability);
    row.append(left);menu.append(row);options[kind]={row,b,availability};
    b.onclick=()=>{
     const updated=RaceCare.feed(houseEntry(owner),fur,kind);if(!updated)return;
     houseStats.set(owner,updated);write('house',[...houseStats]);houseNotice=t(kind==='rest'?'houseRested':kind==='recovery'?'reserveFed':'houseFed');
     const cost=RaceCare.MENU[kind].cost;if(cost)houseNotice+=' −'+cost+' '+t('foodSpent')+'.';
     setupProgress();renderDialog('house');
     const go=$('care-continue');(go&&!go.disabled?go:m.querySelector('[data-feed].primary:not(:disabled)')||$('house-feed-open')).focus({preventScroll:true});
    };
   }
   const refreshMenu=()=>{
    const now=Date.now(),wait=RaceCare.rationWait(h,fur,now),sec=Math.ceil(wait/1000);
    const enabled=Object.fromEntries(Object.keys(options).map(kind=>[kind,!!RaceCare.feed(h,fur,kind,now)]));
    const rec=lowWeight?(enabled.recovery?'recovery':enabled.basic?'basic':enabled.mix?'mix':null):
     lowEnergy&&enabled.rest?'rest':currentMeasurement&&weightIndex===0?(enabled.basic?'basic':enabled.mix?'mix':null):null;
    for(const [kind,{row,b,availability}] of Object.entries(options)){
     const cost=RaceCare.MENU[kind].cost;
     b.disabled=!enabled[kind];row.hidden=kind==='recovery'&&!enabled.recovery;
     b.classList.toggle('primary',kind===rec);
     const title=t(names[kind][0])+(kind===rec?' · '+t('houseSuggested'):'');if(b.textContent!==title)b.textContent=title;
     availability.textContent=enabled[kind]?'':kind==='basic'&&wait?t('foodWait')+' '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'):
      cost>points?t('foodInsufficient'):t('foodNoEffect');
     if(kind==='basic')availability.id='ration-status';
    }
    if(!wait){clearInterval(rationTicker);rationTicker=0;}
   };
   refreshMenu();if(RaceCare.rationWait(h,fur)>0)rationTicker=setInterval(refreshMenu,1000);
   m.append(el('small',t('foodGoal')));
   return;
  }
  const label=el('label',t('runnerLabel')),s=el('select');
  for(const name of Object.keys(HAMSTERS)){const o=el('option',name);o.value=name;s.append(o);}
  s.value=houseSelected;s.onchange=()=>{houseSelected=s.value;retirementConfirm=false;houseNotice='';renderDialog('house');$('modal').querySelector('select').focus()};
  label.append(s);if(!houseRetry)m.append(label);
  const heading=el('h3',fur+' · '+t(doc.species));m.append(heading);
  const card=el('div',null,'house-status');m.append(card);
  const title=el('strong',t(retired?'retired':!available?'lock':check.due?'checkNeeded':currentMeasurement&&weightIndex===0?'needsFood':state.energy<40?'houseNeedsRest':'houseReady'));
  card.append(title,el('small',t('tokens')+': '+RaceCare.balance(h),'house-points'));
  if(houseNotice){const notice=el('p',houseNotice);notice.setAttribute('role','status');card.append(notice);}
  if(retired)card.append(el('p',fur+' '+t('retireStory')));
  else if(!available)card.append(el('p',t('hamsterLevel')+' '+courseLabel(CourseOrder.ids[CourseOrder.rank(HAMSTER_UNLOCKS[fur])-1])));
  else{
   const strength=el('label',t('energy')+' · '+state.energy+' %','house-meter'),meter=el('meter');
   meter.min=0;meter.max=100;meter.low=40;meter.high=72;meter.optimum=100;meter.value=state.energy;strength.append(meter);card.append(strength);
   if(currentMeasurement){
    card.append(el('p',t('weight')+': '+localNumber(RaceCare.weightGrams(measuredWeight,doc.grams))+' g','scale-result'),weightNotice());
   }else{
    card.append(el('p',check.checked?t('checkLast')+': '+localNumber(RaceCare.weightGrams({weight:check.lastWeight},doc.grams))+' g':t('checkUntested')));
   }
   if(!houseRetry&&blocked)card.append(el('p',t(due?'nextWeigh':lowWeight?'nextFeed':'nextRest')));
   card.append(el('small',t('checkRoutine')));

  }
  const panel=(id,key)=>{
   const details=el('details',null,'house-extra');details.id=id;details.open=openPanels.has(id);
   details.append(el('summary',t(key)));m.append(details);return details;
  };
  const chambers=panel('house-chambers','chamberInfo');
  chambers.append(el('p',t('chamberRooms')),el('p',t('chamberSupport')),source('chamberSource','https://www.hamsterpfoetchen-oldenburg.de/vermittlungsbedingungen'));
  m.append(sandInfo());
  const species=panel('house-species','speciesInfo');
  species.append(el('p',t({field:'speciesField',syrian:'speciesGold',roborovski:'speciesRobo',djungarian:'speciesDjung'}[doc.species])));
  if(wild)species.append(source('fieldSource','https://www.bfn.de/artenportraits/cricetus-cricetus'));
  else{
   if(doc.species!=='syrian')species.append(el('p',t('speciesDwarfHome')));
   species.append(el('p',t('speciesInside')),source('speciesSources','https://www.lucy-seelenhamster.de/Vermittlung/'));
   species.append(el('p',t('dietInfo')),source('dietSource','https://www.hamsternestnordwest-auffangstation.de/hamster-ernaehrung/'));
  }
  if((h.runs[fur]||0)>=6&&!retired){
   const details=panel('house-retirement','retire');
   const activeRace=validResume(read('current',null))?.players.some((r,i)=>!r.cpu&&runnerProfile(r,i)===owner&&skinFor(r.fur)===fur);
   details.append(el('p',t('retireSeparate')));
   if(activeRace||availableRoster(owner).length<=1)details.append(el('p',t(activeRace?'retirementAfterRace':'retirementNeedsOther')));
   else{
    const retire=el('button',t(retirementConfirm?'retireConfirm':'retire'));
    retire.onclick=()=>{
     if(retirementConfirm){houseStats.set(owner,{...h,retired:[...h.retired,fur]});write('house',[...houseStats]);setupProgress();}
     retirementConfirm=!retirementConfirm;renderDialog('house');(m.querySelector('#house-retirement button')||$('house-scale-open')).focus();
    };
    details.append(retire);
    if(retirementConfirm){
     const cancel=el('button',t('cancel'));cancel.onclick=()=>{retirementConfirm=false;renderDialog('house');m.querySelector('#house-retirement button').focus()};details.append(cancel);
    }
   }
  }
 }
 if(k==='help'){p(t('stickHelp'));p(t('cameraHelp'));
  button('askAndy',()=>openGuide(players.length?level:Number($('course').value)));
  p(t('helpText'));p(t('keys'));p(t('newTracksHelp'));p(t('goalHelp'));p(t('pointsGuide'));p(t('lengthHelp'));p(t('idealHelp'));
  const list=el('ul');
  const size=players.length?courseLength:lengthFor($('course-length').value);
  CourseOrder.ids.forEach(i=>{const label=idealLabel(i,size,players[0]?.fur||$('hamster').value);if(label)list.append(el('li',courseLabel(i)+' · '+t(size)+' · '+label));});
  m.append(list);
 }
 if(k==='settings'){
  const levelLabel=el('label',t('difficultyRaise')),levelSelect=el('select');levelSelect.id='next-difficulty';
  for(const value of DIFFICULTY_ORDER){const opt=el('option',t(value));opt.value=value;levelSelect.append(opt);}
  levelSelect.value=$('difficulty').value;difficultyChoices(levelSelect);
  levelSelect.onchange=()=>{$('difficulty').value=respectDifficultyFloor(levelSelect.value,difficultyFloor);write('difficulty',$('difficulty').value);updateSetupTarget();};
  levelLabel.append(levelSelect);m.append(levelLabel,el('small',t('difficultyLockHint')));
  const audioLabel=el('label'),audioCheck=el('input');audioCheck.type='checkbox';audioCheck.id='sound-setting';audioCheck.checked=soundEnabled;
  audioCheck.onchange=()=>setRaceSound(audioCheck.checked);audioLabel.append(audioCheck,document.createTextNode(' '+t('sound')));m.append(audioLabel);
  const controlLabel=el('label',t('touchControls')),control=el('select');control.id='touch-control';
  for(const [value,key] of [['auto','auto'],['stick','stick'],['buttons','buttons']]){const opt=el('option',t(key));opt.value=value;control.append(opt);}
  control.value=touchPref;control.onchange=()=>selectTouch(control.value);controlLabel.append(control);m.append(controlLabel);

  const l=el('label',t('theme')), s=el('select');for(const v of ['auto','light','dark']){const o=el('option',t(v));o.value=v;s.append(o);}s.value=read('theme','auto');s.onchange=()=>setTheme(s.value);l.append(s);m.append(l,el('hr'));
  const reset=button('reset',()=>{renderDialog('reset');$('close').focus();});reset.id='open-reset';reset.classList.add('danger');
 }
 if(k==='reset'){
  p(t('resetPrompt'));
  button('cancel',()=>{renderDialog('settings');$('open-reset').focus();});
  const confirm=button('resetConfirm',resetGame);confirm.id='confirm-reset';confirm.classList.add('danger');
  const error=el('p');error.id='reset-error';error.setAttribute('role','alert');m.append(error);
 }
 if(k==='end'){p(t('confirm'));button('end',leaveRace,true);}
 if(k==='history'){const h=read('history',[]);if(!h.length)p(t('empty'));else for(const r of h)p(courseLabel(r.level||0)+' · '+t(r.mode)+(r.difficulty?' · '+t(r.difficulty):'')+(r.courseLength?' · '+t(r.courseLength):'')+': '+r.players.map(x=>migrateName(x.name)+' '+(x.caught?t(failureKey(x)):fmt(x.finished))).join(' · '));}
 if(k==='download'){p(t('downloadText'));const b=button('downloadNow',()=>download(b),true);}
 if(k==='share'){
  const url=location.protocol==='file:'?new URL('https://4m3projects.github.io/rennen-und-springen/hamsterrennen.html'):new URL('./hamsterrennen.html',location.href);url.searchParams.set('lang',lang);
  const a=el('input');a.type='text';a.readOnly=true;a.setAttribute('aria-label',t('share'));a.value=url.href;m.append(a);
  button('copy',async()=>{try{await navigator.clipboard.writeText(a.value);p(t('copied'));}catch{a.focus();a.select();if(document.execCommand('copy'))p(t('copied'));}});
  if(navigator.share){const b=button('share',()=>navigator.share({title:t('title'),url:a.value}).catch(()=>{}));b.style.marginInlineStart='6px';}
 }
 if(k==='full')p(t('fullFail'));
}
$('house').onclick=e=>openHouse(setupProfile(0),$('hamster').value,'',e);
$('after-care').onclick=e=>{const i=duel?.turn??players.findIndex(p=>!p.cpu);if(i>=0)openHouse(runnerProfile(players[i],i),players[i].fur,'',e);};
for(const k of ['help','end','history','settings','share','download'])$(k).onclick=e=>openDialog(k,e);
function setTheme(v){write('theme',v);if(v==='auto')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=v;}
async function download(b){
 b.disabled=true;
 try{
  const response=await fetch(offlineDownloadUrl,{cache:'no-cache'});if(!response.ok)throw Error();
  const url=URL.createObjectURL(await response.blob()),a=el('a');a.href=url;a.download='hamsterrennen.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
 }catch{$('modal').append(el('p',t('downFail')))}finally{b.disabled=false;}
}
$('full').onclick=async ()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{openDialog('full')}};
$('exit-full').onclick=()=>document.exitFullscreen().catch(()=>{});
document.addEventListener('fullscreenchange',()=>{
 $('exit-full').hidden=!document.fullscreenElement;$('full').setAttribute('aria-pressed',String(!!document.fullscreenElement));
 syncTouch();lastReplayDraw=-1;
});
if(document.documentElement.dataset.offline==='true'||location.protocol==='file:')$('download').hidden=true;
const drawRace=RaceRenderer.create($('scene'),{birdFlight,birdThreat,DIVE_TIME,EAGLE_SHADOW,EAGLE_RETREAT,raftPose,catPose,predatorSetDownAt,WATER_RING_DROP,WATER_GRIP,WATER_CLIMB_END,obstaclePhase,flaxPauseFor,SAND_PAUSE,SAND_ROLLS,BUTTERFLY_PAUSE,language:()=>lang});
const drawReplay=RaceRenderer.create($('replay-scene'),{birdFlight,birdThreat,DIVE_TIME,EAGLE_SHADOW,EAGLE_RETREAT,raftPose,catPose,predatorSetDownAt,WATER_RING_DROP,WATER_GRIP,WATER_CLIMB_END,obstaclePhase,flaxPauseFor,SAND_PAUSE,SAND_ROLLS,BUTTERFLY_PAUSE,language:()=>lang});
function render(){
 if(duel&&duel.turn>0&&Math.abs(elapsed-lastReplayDraw)>=.03){
  cachedGhosts=players.slice(0,duel.turn).map((p,i)=>{
   const replay=RaceGhost.compare(duel.traces[i],elapsed,p);
   return replay?{...replay,bib:i+1,name:p.name}:null;
  });
  const selected=cachedGhosts[replayIndex];
  const active=players[duel.turn];
  const places=RaceGhost.places([...cachedGhosts.flatMap((g,i)=>g?[{i,x:g.x,out:g.ghostOut}]:[]),{i:duel.turn,x:active.x,out:active.caught}]);
  racePlace=places.get(duel.turn);
  updateBoardPlayers(players.every(terminal),needsHandoff());
  if(selected&&!$('duel-spectator').hidden){
   const who=players[replayIndex];
   if(replayCanvasVisible())drawReplay(view,TRACK,level,[selected],selected.elapsed,[],cameraOrbit);
   $('replay-status').textContent=(selected.ghostOut?t(failureKey(who)):t('place')+' '+places.get(replayIndex))+' · '+percentReached(selected.x);
  }
  cachedGhosts.forEach((g,i)=>{
   const parts=compareNodes[i];if(!parts||!g)return;
   g.place=places.get(i);
   const label=(g.ghostOut?'×':g.place)+'. '+players[i].name;
   if(parts.name.textContent!==label)parts.name.textContent=label;
   const msg=(g.ghostOut?t('out')+' · ':'')+percentReached(g.x);
   if(parts.metric.textContent!==msg)parts.metric.textContent=msg;
  });
  lastReplayDraw=elapsed;
 }
 if(mode==='online'){
  const one=players[0],ghosts=online.ghosts(TRACK,elapsed,one.x);
  drawRace(view,TRACK,level,[{...one,fur:one.onlineLook||one.fur}],elapsed,ghosts,cameraOrbit);
  const picker=$('replay-select'), prior=picker.value;
  const opts=ghosts.map(g=>String(g.bib)).sort().join(',');
  if(opts!==picker.dataset.onlineSeats){
   picker.dataset.onlineSeats=opts;
   picker.replaceChildren(...ghosts.map(g=>{const o=el('option',g.name);o.value=String(g.bib);return o;}));
   if(ghosts.some(g=>String(g.bib)===prior))picker.value=prior;
  }
  const remote=ghosts.find(g=>String(g.bib)===picker.value)||ghosts[0],show=!landscapeCompare.matches&&remote&&!terminal(one);
  $('duel-spectator').hidden=!show;
  if(show){if(replayCanvasVisible())drawReplay(view,TRACK,level,[remote],elapsed,[],cameraOrbit);$('replay-status').textContent=remote.name+' · '+percentReached(remote.x);}
  picker.hidden=ghosts.length<=1;
  return;
 }
 $('replay-select').hidden=false;delete $('replay-select').dataset.onlineSeats;
  if(mode==='cpu'&&players[1]){
  const cpu=players[1],out=cpu.caught;
  const opponent=out?{...cpu,x:cpu.effect?cpu.failedAt:cpu.x,y:cpu.failedY??0,
   moving:false,hidden:false,tunnel:-1,climb:-1,drop:-1,ledge:-1,wheel:-1,bridge:-1,effect:null,ghostOut:true,bib:1}:
   {...cpu,bib:1};
  drawRace(view,TRACK,level,[players[0]],elapsed,[opponent],cameraOrbit);
 }else drawRace(view,TRACK,level,duel?[players[duel.turn]]:players,elapsed,duel&&landscapeCompare.matches?cachedGhosts.filter(Boolean):[],cameraOrbit);
}
const raceRelease=document.currentScript?new URL(document.currentScript.src,location.href).searchParams.get('v'):null;
const online=typeof HamsterOnlineUI==='undefined'?null:HamsterOnlineUI.create({
 get:$,element:el,lang:()=>lang,release:raceRelease,trackCount:TRACKS.length,config:()=>({level:Number($('course').value)||0,length:lengthFor($('course-length').value),difficulty:difficultyFor($('difficulty').value)}),
 defaultCount:setupCount,selected:()=>{const f=$('name1'),profile=currentPerson(f);return {name:f.value.trim()||profile?.name||'',figure:profile?.figure||''};},
 courseLabel,courseLimit:()=>profileData(setupProfile(0)).unlocked,describe:c=>courseLabel(c.level)+' · '+t(c.length)+' · '+t(c.difficulty),
 catalog:figureFiles,figureFile:file=>typeof file==='string'&&/^[a-z0-9][a-z0-9-]*\.(svg|png|webp|jpg|jpeg)$/.test(file),badge:profileBadge,
 dialog:()=>{if($('dialog').open){renderDialog('online');$('close').focus();}else openDialog('online');},
 dialogOpen:()=>$('dialog').open,closeDialog:()=>{if($('dialog').open)$('dialog').close();},
 active:()=>mode==='online'&&players.length>0,format:fmt,
 start(room,person,look,snapshot){
  mode='online';duel=null;level=room.config.level;difficulty=room.config.difficulty;courseLength=room.config.length;TRACK=courseTrack(level,courseLength,room.variedCourses===true,room.spacedShelters===true);
  if(level===4&&!room.meadowEdition)TRACK={...TRACK,butterflyMeadow:1511};
  if(!room.birdEdition)TRACK={...TRACK,legacyBirds:true};
  if(!room.longFlax)TRACK={...TRACK,legacyFlax:true};
  const p=snapshot?.p&&Number.isFinite(snapshot.p.x)&&snapshot.p.x>=0&&snapshot.p.x<=TRACK.finish&&Number.isFinite(snapshot.p.elapsed)?restoreRacer(snapshot.p):racer(person.name,false,'Flocke');
  p.fur='Flocke';p.raceFit=1;p.name=person.name;p.figure=person.figure;p.onlineLook=look;
  if(room.localResult){
   p.x=room.localResult.x??0;p.finished=room.localResult.outcome==='finished'?room.localResult.elapsedMs/1000:null;p.caught=p.finished===null;p.failedAt=p.x;
  }
  clearInputs();$('again').disabled=$('next-course').disabled=false;players=[p];elapsed=Number.isFinite(snapshot?.elapsed)?clamp(snapshot.elapsed,0,1200):p.elapsed;savedAt=elapsed;
  countdown=Math.max(0,(room.startAt-Date.now())/1000);paused=false;goTimer=0;chimeNumber=0;
  pointNoticeUntil=[0,0];$('race-confetti').replaceChildren();$('point-note').hidden=true;
  $('setup').hidden=true;$('game').hidden=false;$('part-actions').hidden=false;
  buildRunners();translate();render();
 },
 withdraw(){const p=players[0];if(p&&!terminal(p)){p.caught=true;p.failedAt=p.x;save();}if(p)online.report(p,elapsed,TRACK,racePointGain(p,level,difficulty,courseLength,TRACK.variedCourses===true,!TRACK.legacyFlax));},
 exit:()=>{if(mode==='online'&&players.length)leaveRace();},
});
$('andy-after-portrait').src=ANDY_PORTRAIT;
$('mode').value=read('mode','solo');$('duel-count').value=String(read('duel-count',2));setupGuests();$('difficulty').value=difficultyFor(read('difficulty','normal'));$('course-length').value=lengthFor(read('course-length','short'));$('hamster').value=skinFor(read('hamster','Flocke'));$('hamster2').value=skinFor(read('hamster2','Pünktchen'));
for(const id of ['name1','name2']){$(id).value=read(id,'');restorePerson($(id));}
defaultDuelNames();
$('resume').hidden=!validResume(read('current',null));setTheme(read('theme','auto'));translate();requestAnimationFrame(frame);
}
