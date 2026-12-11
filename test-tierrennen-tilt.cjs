const vm=require('node:vm'),test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),R=require('./tier-rules.js');
function client({mobile=true,permission='granted'}={}){
 const listeners=new Map(),add=(k,f)=>listeners.set(k,[...(listeners.get(k)||[]),f]),remove=(k,f)=>listeners.set(k,(listeners.get(k)||[]).filter(x=>x!==f));let tasks=[];
 const item=(id)=>({id,hidden:false,textContent:'',value:'',title:'',dataset:{},children:[],style:{},classList:{toggle(){},remove(){}},setAttribute(k,v){this[k]=v},addEventListener(){},replaceChildren(){this.children=[]},focus(){}});
 const els=new Proxy({},{get:(t,id)=>t[id]??(t[id]=item(id))});els.stick.firstElementChild=item('knob');els.animal.options=['fox','hare','dog','cat','wildcat','deer','boar'].map(value=>({value}));
 const doc={createElement:item,documentElement:{dataset:{}},getElementById:id=>els[id],querySelectorAll:()=>[],querySelector:()=>item('arrow'),addEventListener(){}};
 const saved=new Map(),win={TierRace:R,DeviceOrientationEvent:{requestPermission:async()=>permission},addEventListener:add,removeEventListener:remove};
 let source=fs.readFileSync(require('node:path').join(__dirname,'tier-app.js'),'utf8');
 vm.runInNewContext(source,{window:win,document:doc,TierScene:{create:()=>Object.assign(()=>{},{preview(){}})},location:{protocol:'https:',search:''},URLSearchParams,localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},screen:{orientation:{angle:0,addEventListener(){}}},matchMedia:()=>({matches:mobile}),TierRace:R,requestAnimationFrame:()=>0,setTimeout:(f,n)=>{let item={f,n};tasks.push(item);return item},clearTimeout:(item)=>tasks=tasks.filter(x=>x!==item)});
 return {els,saved,signal:(beta,gamma)=>[...(listeners.get('deviceorientation')||[])].forEach(f=>f({beta,gamma})),timeout:()=>{const old=tasks;tasks=[];old.filter(x=>x.n===1250).forEach(x=>x.f());}};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('phone defaults to tilt; quick button switches both ways without leaving race',async()=>{
 const {els,signal,saved}=client();els.start.onclick();await flush();a.equal(els.steerMode.textContent,'Steuerkreuz');a.equal(els.touchSteering.hidden,false);
 signal(45,5);await flush();a.equal(els.touchSteering.hidden,true);a.equal(els.steerMode['aria-pressed'],'true');a.equal(els.gas.hidden,false);a.equal(els.brake.hidden,false);
 els.steerMode.onclick();a.equal(els.touchSteering.hidden,false);a.equal(els.gas.hidden,true);a.equal(els.brake.hidden,true);a.equal(els.steerMode.textContent,'Kippen');a.equal(saved.get('rennen4m3:tierrennen:tilt'),'false');
 els.steerMode.onclick();await flush();a.equal(els.touchSteering.hidden,true);a.equal(els.steerMode['aria-pressed'],'true');a.equal(els.gas.hidden,false);a.equal(els.brake.hidden,false);
});
test('permission denied or no samples keeps touch controls available',async()=>{
 let c=client({permission:'denied'});c.els.start.onclick();await flush();a.equal(c.els.touchSteering.hidden,false);a.equal(c.els.steerMode.textContent,'Kippen');
 c=client();c.els.start.onclick();await flush();c.timeout();await flush();a.equal(c.els.touchSteering.hidden,false);a.equal(c.els.steerMode.textContent,'Kippen');
});
test('desktop keeps controls and does not show mobile toggle by default',()=>{
 const {els}=client({mobile:false});els.start.onclick();a.equal(els.touchSteering.hidden,false);a.equal(els.steerSwitch.hidden,true);
});
