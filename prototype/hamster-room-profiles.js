/* Hamsterrennen profile adapter. The game supplies already loaded
 * shared 4M3 helpers and a validated figure catalog. This module never fetches.
 * Room profiles are display data, never race rules, identities, or passwords.
 */
((root,factory)=>{
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.HamsterRoomProfiles=api;
})(globalThis,()=>{
 'use strict';
 const VERSION=2, RULES_VERSION=12, FLAX_RULES_VERSION=11, HOST_RULES_VERSION=10, VARIED_RULES_VERSION=9, BIRD_RULES_VERSION=8, MEADOW_RULES_VERSION=7, PREVIOUS_RULES_VERSION=6, PREFIX='H4P1', SCOPE='Game4M3:Hamsterrennen:profile:1';
 const LENGTHS=['short','regular','long','veryLong'], DIFFICULTIES=['easy','normal','hard','extreme'];
 const figureId=/^[a-z0-9-]{1,60}$/;
 const seatOk=(seat,count=8)=>Number.isInteger(seat)&&seat>=1&&seat<=count;
 const countOk=count=>Number.isInteger(count)&&count>=2&&count<=8;
 function safeName(value){
  if(typeof value!=='string')return '';
  const normalized=value.slice(0,256).normalize('NFC')
   .replace(/[\p{Cc}\p{Cs}\u202A-\u202E\u2066-\u2069]/gu,'').trim();
  let label='';
  for(const char of normalized){if(label.length+char.length>26)break;label+=char;}
  return label.trimEnd();
 }
 function create({profiles,invites,figureIds,levelCount=16}={}){
  if(typeof profiles?.create!=='function'||typeof invites?.create!=='function'||
     !figureIds?.[Symbol.iterator]||!Number.isInteger(levelCount)||levelCount<1)throw Error('missing_profile_helpers');
  const allowed=new Set([...figureIds].filter(s=>typeof s==='string'&&figureId.test(s)));
  const cipher=profiles.create(SCOPE,PREFIX);
  // Only game/lobby rules go in the invitation. Selected names and pictures
  // are sent later as ciphertext; the URL contains the separate room key.
  const meadowRules=parsed=>[MEADOW_RULES_VERSION,BIRD_RULES_VERSION,VARIED_RULES_VERSION,HOST_RULES_VERSION,FLAX_RULES_VERSION,RULES_VERSION].includes(parsed?.rules?.[0]);
  const sharperBirds=parsed=>[BIRD_RULES_VERSION,VARIED_RULES_VERSION,HOST_RULES_VERSION,FLAX_RULES_VERSION,RULES_VERSION].includes(parsed?.rules?.[0]);
  const variedCourses=parsed=>[VARIED_RULES_VERSION,HOST_RULES_VERSION,FLAX_RULES_VERSION,RULES_VERSION].includes(parsed?.rules?.[0]);
  const hostChooses=parsed=>[HOST_RULES_VERSION,FLAX_RULES_VERSION,RULES_VERSION].includes(parsed?.rules?.[0]);
  const longFlax=parsed=>[FLAX_RULES_VERSION,RULES_VERSION].includes(parsed?.rules?.[0]);
  const spacedShelters=parsed=>parsed?.rules?.[0]===RULES_VERSION;
  const rules=value=>Array.isArray(value)&&value.length===5&&[RULES_VERSION,FLAX_RULES_VERSION,HOST_RULES_VERSION,VARIED_RULES_VERSION,BIRD_RULES_VERSION,MEADOW_RULES_VERSION,PREVIOUS_RULES_VERSION].includes(value[0])&&
   Number.isInteger(value[1])&&value[1]>=0&&value[1]<(value[0]!==PREVIOUS_RULES_VERSION?levelCount:Math.min(levelCount,15))&&LENGTHS.includes(value[2])&&
   DIFFICULTIES.includes(value[3])&&countOk(value[4])?[...value]:null;
  const invite=invites.create({prefix:'hamster-online',rules});
  const project=value=>({
   name:safeName(value?.name),
   figure:typeof value?.figure==='string'&&allowed.has(value.figure)?value.figure:''
  });
  const party=(roomKey,seatCount,own)=>{
   if(!cipher.roomKeyOk(roomKey)||!countOk(seatCount))throw Error('invalid_profile_room');
   return {version:VERSION,roomKey,seatCount,own:project(own),sent:false,peers:{}};
  };
  const host=(seatCount,own)=>party(cipher.newRoomKey(),seatCount,own);
  function restoreLobby(value,localSeat){
   if(value?.version!==VERSION||!countOk(value.seatCount)||!seatOk(localSeat,value.seatCount)||
      !cipher.roomKeyOk(value.roomKey)||!value.own||typeof value.own!=='object')return null;
   const lobby=party(value.roomKey,value.seatCount,value.own);
   lobby.sent=value.sent===true;
   for(let seat=1;seat<=lobby.seatCount;seat++){
    if(seat!==localSeat&&Object.hasOwn(value.peers??{},seat)&&value.peers[seat]&&typeof value.peers[seat]==='object')
     lobby.peers[seat]=project(value.peers[seat]);
   }
   return lobby;
  }
  function guest(parsed,own){
   const value=rules(parsed?.rules);
   if(!value||!invites.gameIdOk(parsed.gameId)||!invites.joinKeyOk(parsed.joinKey))throw Error('invalid_profile_invite');
   return party(parsed.roomKey,value[4],own);
  }
  function link(session,lobby,config,url,meadowEdition=true,birdEdition=true,variedEdition=true,hostEdition=true,longFlaxEdition=true,spacedEdition=true){
   if(session?.playerId!==1||lobby?.version!==VERSION)throw Error('invalid_profile_host');
   return invite.link(session,lobby.roomKey,[!meadowEdition?PREVIOUS_RULES_VERSION:birdEdition?(variedEdition?(hostEdition?(longFlaxEdition?(spacedEdition?RULES_VERSION:FLAX_RULES_VERSION):HOST_RULES_VERSION):VARIED_RULES_VERSION):BIRD_RULES_VERSION):MEADOW_RULES_VERSION,config?.level,config?.length,config?.difficulty,lobby.seatCount],url);
  }
  const eligible=(s,l)=>invites.gameIdOk(s?.gameId)&&l?.version===VERSION&&
   countOk(l.seatCount)&&seatOk(s.playerId,l.seatCount)&&cipher.roomKeyOk(l.roomKey);
  const looksLike=data=>typeof data==='string'&&data.startsWith(PREFIX+':');

  // Serialize with the existing controller. The real relay client's queue()
  // persists the ciphertext and next room snapshot atomically before a send.
  // Never regenerate ciphertext on retry: sendPending() repeats saved bytes.
  async function queueProfile(client){
   const session=client.getSession(),l=session?.gameState?.profileLobby;
   if(!eligible(session,l)||!session.ready||session.pending||l.sent)return false;
   const own=project(l.own);
   const payload=await cipher.sealProfile(l.roomKey,session.gameId,session.playerId,own);
   const latest=client.getSession(),current=latest?.gameState?.profileLobby;
   if(!eligible(latest,current)||!latest.ready||latest.pending||current.sent||
      latest.gameId!==session.gameId||latest.playerId!==session.playerId||current.roomKey!==l.roomKey||
      current.own?.name!==own.name||current.own?.figure!==own.figure)return false;
   client.queue(payload,{...latest.gameState,profileLobby:{...current,own,sent:true}});
   return true;
  }
  // Returns the amended room state or the unchanged state. Call only with a
  // message from the real relay SDK; its authenticated from seat is required.
  // Caller performs exactly one ordered accept(message.id, state) before ack.
  // A malformed profile packet does not affect race state or block other seats.
  async function receiveProfile(session,message,gameState=session?.gameState){
   const l=gameState?.profileLobby;
   if(!looksLike(message?.data)||!eligible(session,l)||!seatOk(message.from,l.seatCount)||
      message.from===session.playerId||Object.hasOwn(l.peers??{},message.from))return gameState;
   const p=await cipher.openProfile(l.roomKey,session.gameId,message.from,message.data);
   if(!p)return gameState;
   return {...gameState,profileLobby:{...l,peers:{...l.peers,[message.from]:project(p)}}};
  }
  function playerDisplay(session,seat){
   const l=session?.gameState?.profileLobby;
   if(!eligible(session,l)||!seatOk(seat,l.seatCount))return project(null);
   return project(seat===session.playerId?l.own:l.peers?.[seat]);
  }
  return Object.freeze({host,guest,link,meadowRules,sharperBirds,variedCourses,hostChooses,longFlax,spacedShelters,parseInvite:invite.parse,scanInvite:invite.scan,
   project,restoreLobby,looksLike,queueProfile,receiveProfile,playerDisplay});
 }
 return Object.freeze({create});
});
