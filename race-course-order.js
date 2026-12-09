/* Saved course IDs never change when a track is inserted into the menu. */
const HamsterCourseOrder=(()=>{
 const ids=Object.freeze([0,1,2,3,4,15,5,6,7,8,9,10,11,12,13,14]);
 const rank=id=>ids.indexOf(id);
 const valid=id=>rank(id)>=0;
 const atMost=(id,limit)=>valid(id)&&rank(id)<=rank(limit);
 const next=id=>valid(id)?ids[rank(id)+1]:undefined;
 const min=(...values)=>values.reduce((a,b)=>rank(a)<=rank(b)?a:b);
 const max=(a,b)=>rank(a)>=rank(b)?a:b;
 return Object.freeze({ids,rank,valid,atMost,next,min,max,last:ids.at(-1),meadow:15});
})();
if(typeof module!=='undefined')module.exports=HamsterCourseOrder;
