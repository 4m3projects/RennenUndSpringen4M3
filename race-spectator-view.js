(() => {
 'use strict';
 const game='hamster',S=globalThis.Game4M3Spectator,$=id=>document.getElementById(id);
 const lang=new URLSearchParams(location.search).get('lang')==='en'?'en':'de',t=(de,en)=>lang==='en'?en:de;
 const status=$('watch-status'),join=$('watch-join'),stop=$('watch-stop'),rows=$('watch-rows');
 const colors=['#ffc16e','#7cdef3','#a3e68d','#efb1df','#dca6f1','#f4e67e','#f59c9c','#cebba9'];
 const int=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
 const ns='http://www.w3.org/2000/svg';
 function el(tag,txt){const el=document.createElement(tag);if(txt!=null)el.textContent=txt;return el;}
 function shape(tag,attrs,owner){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));owner.append(n);return n;}
 document.documentElement.lang=lang;
 $('watch-title').textContent=document.title=t('Hamsterrennen · Zuschauen','Hamster Race · Spectate');
 $('watch-home').textContent=t('Zum Spiel','Open game');$('watch-home').href='./hamsterrennen.html?lang='+lang;
 $('watch-intro').textContent=t('Du schaust leicht verzögert zu und belegst keinen Spielerplatz. Sobald du bestätigst, stellt dein Browser eine Verbindung zu Game4M3 her.','Watch with a slight delay without occupying a player seat. After you confirm, your browser will connect to Game4M3.');
 $('watch-privacy').textContent=t('Datenschutzhinweis zu Game4M3','Game4M3 privacy notice');
 if(lang==='en')$('watch-privacy').href='https://4m3projects.github.io/en/projects/games/game4m3-privacy/';
 join.textContent=t('Jetzt zuschauen','Watch now');stop.textContent=t('Zuschauen beenden','Stop watching');
 function valid(s,info){
  return s?.v===1&&(s.round===undefined||int(s.round,1,Number.MAX_SAFE_INTEGER)&&HamsterCourseOrder.valid(s.level))&&int(s.finish,1,10000)&&Array.isArray(s.runners)&&s.runners.length===info.players&&
    s.runners.every(a=>Array.isArray(a)&&a.length===4&&int(a[0],0,10000)&&
    (a[1]===null?a[2]===null&&a[3]===null:
     ['out','finished'].includes(a[1])&&int(a[2],0,1200000)&&(a[3]===null||int(a[3],0,255))));
 }
 function render(s){
  const summary=s.runners.map(([x,state,ms,points],i)=>({x,state,ms,points,i,
   adjusted:state==='finished'?Math.round(Math.max(10,ms-(points||0)*500)/10):Infinity}));
  const terminal=summary.every(r=>r.state!==null);
  if(terminal)summary.sort((a,b)=>a.adjusted-b.adjusted||b.x-a.x||(b.points||0)-(a.points||0)||a.i-b.i);
  const items=[];
  let last=-1,place=0;
  for(const [index,r] of summary.entries()){
   if(!Number.isFinite(r.adjusted)||r.adjusted!==last)place=index+1;
   last=r.adjusted;
   const node=el('li');node.className='watch-row'+(r.state==='out'?' watch-row-out':'');
   const name=el('strong',(terminal?place+'. ':'')+'#'+(r.i+1));
   name.setAttribute('aria-label',(terminal?place+'. ':'' )+t('Startnummer ','Bib ')+(r.i+1));
   const svg=shape('svg',{viewBox:'0 0 300 36','aria-hidden':'true',preserveAspectRatio:'none'},node);
   const ratio=r.state==='finished'?1:Math.min(1,r.x/s.finish),mx=16+268*ratio;
   shape('path',{d:'M16 19h268',stroke:'#697783','stroke-width':6,'stroke-linecap':'round'},svg);
   shape('path',{d:'M16 19h'+(mx-16),stroke:colors[r.i],'stroke-width':6,'stroke-linecap':'round'},svg);
   shape('circle',{cx:mx,cy:19,r:8,fill:colors[r.i],stroke:'#273642','stroke-width':2},svg);
   const caption=r.state==='finished'?t('Ziel · ','Finished · ')+new Intl.NumberFormat(lang,{minimumFractionDigits:2,maximumFractionDigits:2}).format(r.adjusted/100)+' s':
    Math.round(ratio*100)+' %'+(r.state==='out'?' · '+t('Aus','Out'):'');
   node.prepend(name);node.append(el('small',caption));items.push(node);
  }
  rows.replaceChildren(...items);rows.hidden=false;
  const label=terminal?t('Endstand','Final results'):t('Zwischenstand · leicht verzögert','Positions · slight delay');
  status.textContent=s.round===undefined?label:label+' · '+t('Runde','Round')+' '+s.round+' · Level '+(HamsterCourseOrder.rank(s.level)+1);
 }
 const invite=S?.parseInvite(game,location.hash);
 if(location.hash)history.replaceState(null,'',location.pathname+location.search);
 if(!invite){status.textContent=t('Öffne einen gültigen Zuschauerlink.','Open a valid spectator link.');return;}
 let viewer,watching=false,timer,abort,lag=0;
 function pause(){clearTimeout(timer);abort?.abort();}
 function schedule(delay){clearTimeout(timer);if(watching&&!document.hidden)timer=setTimeout(tick,delay);}
 async function tick(){
  if(!watching||document.hidden||abort)return;
  const c=abort=new AbortController();
  try{
   const r=await viewer.read({signal:c.signal});
   if(!watching||c.signal.aborted)return;
   lag=0;
   if(r.updated)render(r.snapshot);
   if(rows.hidden)status.textContent=r.ready?t('Warte auf den ersten Rennstand.','Waiting for the first race update.'):t('Warte auf den Start des Rennens.','Waiting for the race to start.');
  }catch(e){
   if(!watching||c.signal.aborted)return;
   if(e.status===404){watching=false;stop.hidden=true;status.textContent=t('Das Rennen ist nicht mehr verfügbar.','This race is no longer available.');}
   else{lag=Math.min(30000,Math.max(5000,lag*2,(e.retryAfter||0)*1000));if(rows.hidden)status.textContent=t('Verbindung unterbrochen. Versuche es erneut …','Connection interrupted. Retrying…');}
  }finally{abort=null;schedule(lag||4500);}
 }
 join.hidden=false;
 join.onclick=()=>{viewer=S.viewer({game,...invite,validate:valid});watching=true;join.hidden=true;stop.hidden=false;status.textContent=t('Verbinde …','Connecting…');schedule(0);};
 stop.onclick=()=>{watching=false;pause();stop.hidden=true;join.hidden=false;rows.hidden=true;status.textContent=t('Zuschauen beendet.','Stopped watching.');join.focus();};
 document.addEventListener('visibilitychange',()=>document.hidden?pause():schedule(0));
 window.addEventListener('pagehide',pause);
})();
