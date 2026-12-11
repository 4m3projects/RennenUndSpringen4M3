/* Tutorial clips use isolated copies of the real rules, never the active race. */
const RaceDemo = (() => {
 'use strict';
 const fps=60, dt=1/fps;
 const captions={
  run:['Hoch auf die Kiste, an der Kante sicher runter.','Climb onto the crate and hop down safely at the far edge.'],
  tunnel:['Am Eingang abtauchen und weiter vorne wieder auftauchen.','Ducking into the entrance brings you out farther along the track.'],
  bird:['Der Schatten kommt näher. Ohne Versteck bringt der Adler den Hamster zurück zum Start.','The shadow approaches. Without shelter, the eagle can take the hamster back to the start.'],
  shelter:['↑ Verstecken · → kurz rausschauen · → halten zum Weiterlaufen','↑ Hide · tap → to peek · hold → to run on'],
  owl:['Die Eule bringt den Hamster sicher zur Startlinie zurück.','The owl takes the hamster safely back to the starting line.'],
  returningBird:['Auch auf dem Rückflug kann dich der Adler zum Start zurückbringen.','The eagle can take an exposed hamster back to the start even on its return pass.'],
  butterflies:['Der Hamster bleibt stehen und schaut den Faltern nach. Der Tunnel führt darunter durch.','The hamster stops to admire the butterflies. The tunnel goes underneath.'],
  wheel:['Ins Laufrad steigen und den Ring durch Laufen füllen.','Enter the wheel and run to fill its ring.'],
  bridge:['Am Ufer warten und bei grünem Pfeil aufs Floß steigen.','Wait on the bank, then board the raft on the green arrow.'],
  flax:['Der Hamster richtet sich auf und zieht den Flachshalm zum Knabbern herunter.','The hamster stands up and pulls the flax stalk down to nibble the seeds.'],
  sand:['Der Hamster rollt sich zweimal in der Sandkuhle und läuft dann weiter.','The hamster rolls twice in the sand hollow and then continues.'],
  cat:['Mit ↑ ins Versteck. Der Hamster schaut mit → raus und läuft erst weiter, wenn die Katze abdreht.','Press ↑ to hide. The hamster peeks with → and only runs on after the cat turns away.'],
  catReturn:['Die Katze setzt den Hamster sicher am Start ab.','The cat puts the hamster safely down at the start.'],
  waterRecovery:['Platsch! Der Rettungsring hilft. Am Ufer schüttelt sich der Hamster trocken. Das kostet zehn Sekunden.','Splash! The life ring helps. On the bank, the hamster shakes dry. That costs ten seconds.'],
  goal:['Über die Ziellinie laufen.','Run across the finish line.']
 };
 function make(key,fur,{racer,advance,birdFlight,EAGLE_EXIT_TIME,CAT_EXIT_TIME}){
  if(!Object.hasOwn(captions,key))return null;
  const track={finish:520,speed:122,ledges:[],tunnels:[],birds:[],hides:[],wheels:[],bridges:[]};
  const p=racer(fur), frames=[];
  let seconds=3,level=0,input=()=>({right:true});
  p.x=165;
  if(key==='run'){
   track.ledges=[[225,313,55]];
   input=()=>({right:true,up:true,down:p.ledge===0&&p.x>=299});
  }
  if(key==='tunnel'){
   level=1;track.tunnels=[[215,385]];
   input=()=>({right:true,down:p.x>=214&&p.x<=229});
  }
  if(key==='bird'||key==='returningBird'||key==='owl'){
   const returning=key!=='bird';
   if(key==='owl')track.night=true;
   level=track.night?14:returning?8:2;seconds=EAGLE_EXIT_TIME+2.85;
   const zone=[190,365,returning?'return':undefined];
   track.birds=[zone];track.hides=[179,352];p.x=265;
   // Begin a little before the shadow reaches the hamster, in the chosen direction.
   for(let i=0;i<1200;i++){
    const at=i/120,flight=birdFlight(at,0,...zone);
    if(flight.visible&&flight.direction===(returning?-1:1)&&Math.abs(flight.x-p.x-(returning?47:-47))<2){p.elapsed=at;break;}
   }
   input=()=>({});
  }
  if(key==='shelter'){
   level=2;seconds=3.6;p.x=229;track.hides=[230,333];track.birds=[[210,420]];
   input=i=>i===0?{up:true}:i===30?{pulseRight:true}:i>=108?{right:true}:{};
  }
  if(key==='butterflies'){level=15;seconds=4.2;track.tunnels=[[198,390]];track.butterflyMeadow=265;}
  if(key==='wheel'){
   level=3;seconds=3.5;track.wheels=[226];
   input=i=>({right:true,up:true,pulseLeft:i%18===0,pulseRight:i%18===9});
  }
  if(key==='bridge'){
   level=4;seconds=4.2;track.bridges=[[229,397]];p.x=211;p.elapsed=2.82;
   input=i=>({right:i>=52});
  }
  if(key==='waterRecovery'){
   level=4;seconds=10.6;track.bridges=[[229,397]];p.x=211;p.elapsed=2.82;
   input=i=>({right:i<8});
  }
  if(key==='flax'){level=6;track.tunnels=[[215,385]];track.flax=294;seconds=5.6;}
  if(key==='sand'){level=7;seconds=4.1;track.sand=255;input=()=>({right:true,down:p.x>=230&&p.x<=255});}
  if(key==='cat'){level=12;seconds=3.3;track.cats=[[195,362,232]];track.hides=[232];
   input=()=>({right:!(p.cat>=0&&Math.abs(p.x-232)<13),up:p.cat>=0&&Math.abs(p.x-232)<13});
  }
  if(key==='catReturn'){
   level=12;seconds=CAT_EXIT_TIME+1.65;track.cats=[[195,362,232]];track.hides=[232];p.x=230;
   input=()=>({});
  }
  if(key==='goal'){track.finish=310;}
  for(let i=0;i<=Math.ceil(seconds*fps);i++){
   const time=p.elapsed;
   frames.push({time,p:{...p}});
   advance(p,dt,input(i),track);
  }
  return {track,level,frames,fps};
 }
 return {captions,make};
})();
if(typeof module!=='undefined')module.exports=RaceDemo;
