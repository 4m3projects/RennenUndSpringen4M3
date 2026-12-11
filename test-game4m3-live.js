'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {setImmediate:flush}=require('node:timers/promises');
const {create}=require('./game4m3-live.js');
const s={gameId:'1200000042',token:'a'.repeat(64),playerId:1,seats:2};
const good=live=>({playerId:1,stored:true,live});
function res(body,status=200,retry=null){
 return {ok:status<300,status,headers:{get:k=>k==='Retry-After'?retry:null},json:async()=>body};
}
test('lazy capability, exact live protocol, valid receiver bounds, cadence and one outstanding request',async()=>{
 let t=1000,release,count=0;
 const calls=[],received=[];
 const live=create({now:()=>t,fetchFn:async(url,options)=>{
  calls.push([url,options]);
  if(!options.method)return res({live:true});
  if(count++===0)return new Promise(r=>{release=r;});
  return res(good([]));
 }});
 assert.deepEqual(calls,[]);
 assert.equal(live.step(s,{enabled:false}),false);
 live.step(s,{write:()=>'[\"motion\"]',receive:p=>received.push(p)});
 await flush();
 assert.deepEqual(calls.map(x=>x[1].method),[undefined,'POST']);
 assert.deepEqual(JSON.parse(calls[1][1].body),{action:'live',gameId:s.gameId,data:'["motion"]'});
 assert.equal(calls[1][1].headers['X-Game4M3-Token'],s.token);
 t=1250;
 assert.equal(live.step(s),false,'never overlap requests');
 release(res(good([{from:2,data:'[1]',age:120}])));await flush();
 assert.deepEqual(received,[{from:2,data:'[1]',age:120}]);
 assert.equal(live.step(s),true);await flush();
 assert.deepEqual(JSON.parse(calls.at(-1)[1].body),{action:'live',gameId:s.gameId},'read-only supported');
 t=1499;assert.equal(live.step(s),false);
 t=1500;assert.equal(live.step(s),true);await flush();
 assert.equal(calls.filter(x=>!x[1].method).length,1);
});
test('larger roster cadence, HTTP Retry-After, background abort, and permanent 501 fallback',async()=>{
 let t=0,running=null,next=503;
 const calls=[],statuses=[],received=[];
 const live=create({now:()=>t,onAvailable:b=>statuses.push(b),fetchFn:async(_,o)=>{
  calls.push(o);if(!o.method)return res({live:true});
  if(next){const n=next;next=0;return res({},n,'2');}
  return new Promise((resolve,reject)=>{
   running=resolve;o.signal.addEventListener('abort',()=>reject(Error('aborted')));
  });
 }});
 const room={...s,seats:7}, callbacks={write:()=>'[]',receive:r=>received.push(r)};
 live.step(room,callbacks);await flush(), t=500;
 assert.equal(live.step(room,callbacks),false,'Retry-After gates even the 500ms roster');
 t=2000;assert.equal(live.step(room,callbacks),true);await flush();
 live.step(room,{enabled:false});await flush();
 running(res(good([{from:2,data:'xyz',age:0}])));await flush();
 assert.deepEqual(received,[],'no stale in-flight response after background');
 t=2499;assert.equal(live.step(room,callbacks),false);
 t=2500;next=501;assert.equal(live.step(room,callbacks),true);await flush();
 t=100000;assert.equal(live.step(room,callbacks),false,'unsupported stays on baseline in same room');
 assert.deepEqual(statuses,[true,false]);
});
test('legacy API never gets live POST and may be rediscovered after cooldown',async()=>{
 let t=0;
 const calls=[],state=[],live=create({now:()=>t,onAvailable:b=>state.push(b),fetchFn:async(_,o)=>{calls.push(o);return res(t>=60000?o.method?good([]):{live:true}:{ok:true});}});
 live.step(s);await flush();assert.deepEqual(state,[false]);
 t=59999;assert.equal(live.step(s),false);assert.equal(calls.length,1);
 t=60000;assert.equal(live.step(s),true);await flush();
 assert.deepEqual(state,[false,true]);assert.equal(calls.filter(v=>v.method==='POST').length,1);
});
test('the cadence starts at real POST dispatch, not at capability lookup or encryption start',async()=>{
 let t=1000;const runs=[];
 const live=create({now:()=>t,fetchFn:async(_,o)=>o.method?(runs.push(t),res(good([]))):res({live:true})});
 live.step(s,{write:()=>{t=1300;return '[]';}});await flush();
 t=1549;assert.equal(live.step(s),false);
 t=1550;assert.equal(live.step(s),true);await flush();
 assert.deepEqual(runs,[1300,1550]);
});
