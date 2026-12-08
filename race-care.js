/* Fictional race-care mechanics, not feeding recommendations for real animals. */
const RaceCare=(()=>{
'use strict';
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
const clampInt=(v,fallback,lo,hi)=>Number.isFinite(v)?clamp(Math.round(v),lo,hi):fallback;
const MENU=Object.freeze({
 basic:{cost:0,weight:1,energy:32},
 recovery:{cost:0,weight:1,energy:32},
 mix:{cost:2,weight:2,energy:48},
 greens:{cost:1,weight:0,energy:22},
 rest:{cost:0,weight:0,energy:26}
});
const FREE_RATION_MS=5*60*1000;
const DRAIN=Object.freeze({short:13,regular:17,long:22,veryLong:26});
function pet(entry,fur){
 const p=entry?.care?.[fur];
 return {weight:clampInt(p?.weight,0,-8,8),energy:clampInt(p?.energy,100,0,100)};
}
const balance=entry=>clampInt(entry?.tokens,3,0,9999);
const COMFORT_MIN=-2,COMFORT_MAX=2;
function gate(p){return {lowWeight:p.weight<=-7,lowEnergy:p.energy<15};}
const blocked=p=>{const {lowWeight,lowEnergy}=gate(p);return lowWeight||lowEnergy;};
const weightBand=p=>p.weight<COMFORT_MIN?0:p.weight>COMFORT_MAX?2:1;
const comfortRange=base=>[COMFORT_MIN,COMFORT_MAX].map(weight=>weightGrams({weight},base));
function pace(p){
 const weightPenalty=p.weight>COMFORT_MAX?(p.weight-COMFORT_MAX)*.036:p.weight<COMFORT_MIN?(COMFORT_MIN-p.weight)*.045:0;
 const energyPenalty=Math.max(0,40-p.energy)*.004;
 return clamp(1-weightPenalty-energyPenalty,.78,1);
}
function weightGrams(p,base){return Math.round(base*(1+p.weight*.028)*10)/10;}
function rationWait(entry,fur,now=Date.now()){
 const last=entry?.freeRationAt?.[fur],age=now-last;
 return Number.isFinite(last)&&age>=0?Math.max(0,FREE_RATION_MS-age):0;
}
function feed(entry,fur,kind,now=Date.now()){
 const item=MENU[kind];if(!item||!Object.hasOwn(MENU,kind))return null;
 const old=pet(entry,fur),tokens=balance(entry),wait=rationWait(entry,fur,now);
 const checked=weighStatus(entry,fur);
 const measuredUnderweight=gate(old).lowWeight&&checked.fresh&&checked.lastWeight===old.weight;
 if(tokens<item.cost||(kind==='basic'&&wait>0))return null;
 // Only a freshly weighed, blocked hamster without affordable weight food
 // can receive a reserve portion during the usual cooldown.
 if(kind==='recovery'&&(!measuredUnderweight||wait<=0||tokens>=MENU.mix.cost))return null;
 let energy=clamp(old.energy+item.energy,0,100),weight=clamp(old.weight+item.weight,-8,8);
 if(kind==='basic'||kind==='recovery'){
  energy=Math.max(old.energy,Math.min(energy,72));
  weight=Math.max(old.weight,Math.min(weight,0));
  if(measuredUnderweight)weight=Math.max(weight,-6);
 }
 if(kind==='rest')energy=Math.max(old.energy,Math.min(energy,72));
 if(weight===old.weight&&energy===old.energy)return null;
 return {...entry,tokens:tokens-item.cost,care:{...entry?.care,[fur]:{weight,energy}},
  ...(kind==='basic'?{freeRationAt:{...entry?.freeRationAt,[fur]:now}}:{})};
}
function quickFood(entry,fur,measuredBand){
 const p=pet(entry,fur),needsWeight=measuredBand===0||gate(p).lowWeight;
 if((needsWeight||p.energy<40)&&measuredBand!==2&&feed(entry,fur,'mix'))return 'mix';
 // Vegetables restore energy without adding weight; they cannot fix underweight.
 if(p.energy<40&&feed(entry,fur,'greens'))return 'greens';
 return null;
}
const CHECK_AFTER_RACES=3;
function weighStatus(entry,fur){
 const record=entry?.weighing?.[fur],races=clampInt(record?.races,0,0,CHECK_AFTER_RACES);
 const checked=Number.isFinite(record?.lastWeight),fresh=checked&&races===0;
 return {races,fresh,checked,lastWeight:checked?clampInt(record.lastWeight,0,-8,8):null,
  due:races>=CHECK_AFTER_RACES||gate(pet(entry,fur)).lowWeight&&!fresh};
}
function weigh(entry,fur){
 return {...entry,weighing:{...entry?.weighing,[fur]:{races:0,lastWeight:pet(entry,fur).weight}}};
}
function raceResult(entry,fur,{courseLength,ratio,gain,ateFlax=false,tookSandBath=false}){
 const old=pet(entry,fur),base=DRAIN[courseLength]||DRAIN.short;
 const spent=Math.round(base*(.3+.7*clamp(ratio,0,1)));
 const record=weighStatus(entry,fur),weighing={...entry?.weighing,[fur]:{races:Math.min(CHECK_AFTER_RACES,record.races+1),lastWeight:record.lastWeight}};
 const used=ratio>.7&&(courseLength==='long'||courseLength==='veryLong')?2:1;
 return {...entry,weighing,tokens:Math.min(9999,balance(entry)+Math.max(0,gain||0)),
  care:{...entry?.care,[fur]:{weight:clamp(old.weight-used+(ateFlax?2:0),-8,8),energy:clamp(old.energy-spent+(ateFlax?8:0)+(tookSandBath?7:0),0,100)}}};
}
return {MENU,pet,balance,gate,blocked,pace,weightGrams,weightBand,comfortRange,feed,quickFood,raceResult,rationWait,FREE_RATION_MS,weighStatus,weigh,CHECK_AFTER_RACES};
})();
if(typeof module!=='undefined')module.exports=RaceCare;
