/* ===== KVPV SRC =====
 * Lập đội và mời clone khi hoạt động cần tổ đội. KVPV_TEAM_COORDINATOR.
 * Các tab tool đang mở bầu actor mạnh nhất. Hành động phòng gốc chờ đúng roster.
 * Liên lạc qua BroadcastChannel và quan sát native-host có giới hạn giữa các profile. Không mời công khai và không phát lệnh ra ngoài nhóm đã cấu hình.
 * Có session thuyền riêng, boatSession, khi sự kiện thuyền cần đội.
 */
import {getKVPV_BOSS_TEAM as __getKVPV0,getKVPV_DAILY as __getKVPV1,getKVPV_DAILY_CLOCK as __getKVPV2,getKVPV_ENTRY_POLICY as __getKVPV3,getKVPV_HITRUN1 as __getKVPV4,getKVPV_RED_DOT as __getKVPV5,getKVPV_TEAM_COORDINATOR as __getKVPV6,getKVPV_V1 as __getKVPV7} from '../api.mjs';
export function call_KVPV_TEAM_COORDINATOR_sync(...args){const target=globalThis["KVPV_TEAM_COORDINATOR"];const fn=globalThis["KVPV_TEAM_COORDINATOR"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_TEAM_COORDINATOR.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TEAM_COORDINATOR_stop(...args){const target=globalThis["KVPV_TEAM_COORDINATOR"];const fn=globalThis["KVPV_TEAM_COORDINATOR"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_TEAM_COORDINATOR.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TEAM_COORDINATOR_receive(...args){const target=globalThis["KVPV_TEAM_COORDINATOR"];const fn=globalThis["KVPV_TEAM_COORDINATOR"]?.["receive"];if(typeof fn!=='function')throw Error("KVPV_TEAM_COORDINATOR.receive is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TEAM_COORDINATOR_startExpGroup(...args){const target=globalThis["KVPV_TEAM_COORDINATOR"];const fn=globalThis["KVPV_TEAM_COORDINATOR"]?.["startExpGroup"];if(typeof fn!=='function')throw Error("KVPV_TEAM_COORDINATOR.startExpGroup is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TEAM_COORDINATOR_status(...args){const target=globalThis["KVPV_TEAM_COORDINATOR"];const fn=globalThis["KVPV_TEAM_COORDINATOR"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_TEAM_COORDINATOR.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TEAM_COORDINATOR__handoff(...args){const target=globalThis["KVPV_TEAM_COORDINATOR"];const fn=globalThis["KVPV_TEAM_COORDINATOR"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_TEAM_COORDINATOR._handoff is not available");return Reflect.apply(fn,target,args);}
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
let __esmLocal0;
let __esmLocal1;
let __esmLocal2;
let __esmLocal3;
let __esmLocal4;
let __esmLocal5;
let __esmLocal6;
let __esmLocal7;
let __esmLocal8;
let __esmLocal9;
let __esmLocal10;
let __esmLocal11;
let __esmLocal12;
let __esmLocal13;
let __esmLocal14;
let __esmLocal15;
let __esmLocal16;
let __esmLocal17;
let __esmLocal18;
let __esmLocal19;
let __esmLocal20;
let __esmLocal21;
let __esmLocal22;
let __esmLocal23;
let __esmLocal24;
let __esmLocal25;
let __esmLocal26;
let __esmLocal27;
let __esmLocal28;
let __esmLocal29;
let __esmLocal30;
let __esmLocal31;
let __esmLocal32;
let __esmLocal33;
let __esmLocal34;
let __esmLocal35;
let __esmLocal36;
let __esmLocal37;
let __esmLocal38;
let __esmLocal39;
let __esmLocal40;
let __esmLocal41;
let __esmLocal42;
let __esmLocal43;
let __esmLocal44;
let __esmLocal45;
let __esmLocal46;
let __esmLocal47;
let __esmLocal48;
let __esmLocal49;
let __esmLocal50;
let __esmLocal51;
let __esmLocal52;
let __esmLocal53;
let __esmLocal54;
let __esmLocal55;
let __esmLocal56;
let __esmLocal57;
let __esmLocal58;
let __esmLocal59;
let __esmLocal60;
let __esmLocal61;
let __esmLocal62;
let __esmLocal63;
let __esmLocal64;
let __esmLocal65;
let __esmLocal66;
let __esmLocal67;
let __esmLocal68;
let __esmLocal69;
let __esmLocal70;
let __esmLocal71;
let __esmLocal72;
let __esmLocal73;
let __esmLocal74;
let __esmLocal75;
let __esmLocal76;
let __esmLocal77;
let __esmLocal78;
let __esmLocal79;
let __esmLocal80;
let __esmLocal81;
export {__esmLocal0 as local_anonymous_5_1_0};
export {__esmLocal1 as local_user_1};
export {__esmLocal2 as local_party_2};
export {__esmLocal3 as local_rpc_3};
export {__esmLocal4 as local_owned_4};
export {__esmLocal5 as local_day_5};
export {__esmLocal6 as local_model_6};
export {__esmLocal7 as local_model_7};
export {__esmLocal8 as local_expMain_8};
export {__esmLocal9 as local_expClone_9};
export {__esmLocal10 as local_boat_10};
export {__esmLocal11 as local_quota_11};
export {__esmLocal12 as local_idleReason_12};
export {__esmLocal13 as local_idle_13};
export {__esmLocal14 as local_sessionSafe_14};
export {__esmLocal15 as local_members_15};
export {__esmLocal16 as local_anonymous_41_80_16};
export {__esmLocal17 as local_anonymous_41_110_17};
export {__esmLocal18 as local_roomMapMatches_18};
export {__esmLocal19 as local_peers_19};
export {__esmLocal20 as local_anonymous_45_54_20};
export {__esmLocal21 as local_anonymous_45_85_21};
export {__esmLocal22 as local_send_22};
export {__esmLocal23 as local_sendRetry_23};
export {__esmLocal24 as local_requestExpGroup_24};
export {__esmLocal25 as local_anonymous_55_142_25};
export {__esmLocal26 as local_anonymous_58_51_26};
export {__esmLocal27 as local_anonymous_58_65_27};
export {__esmLocal28 as local_anonymous_59_25_28};
export {__esmLocal29 as local_anonymous_60_36_29};
export {__esmLocal30 as local_anonymous_61_20_30};
export {__esmLocal31 as local_announce_31};
export {__esmLocal32 as local_anonymous_71_19_32};
export {__esmLocal33 as local_dragonBoatTick_33};
export {__esmLocal34 as local_anonymous_74_94_34};
export {__esmLocal35 as local_anonymous_77_18_35};
export {__esmLocal36 as local_anonymous_77_32_36};
export {__esmLocal37 as local_anonymous_78_16_37};
export {__esmLocal38 as local_anonymous_87_17_38};
export {__esmLocal39 as local_anonymous_87_31_39};
export {__esmLocal40 as local_anonymous_87_63_40};
export {__esmLocal41 as local_anonymous_87_96_41};
export {__esmLocal42 as local_anonymous_92_114_42};
export {__esmLocal43 as local_anonymous_97_55_43};
export {__esmLocal44 as local_exact_44};
export {__esmLocal45 as local_anonymous_109_278_45};
export {__esmLocal46 as local_anonymous_109_341_46};
export {__esmLocal47 as local_anonymous_109_378_47};
export {__esmLocal48 as local_anonymous_109_392_48};
export {__esmLocal49 as local_attach_49};
export {__esmLocal50 as local_fn_50};
export {__esmLocal51 as local_anonymous_131_49_51};
export {__esmLocal52 as local_tick_52};
export {__esmLocal53 as local_anonymous_152_48_53};
export {__esmLocal54 as local_anonymous_163_74_54};
export {__esmLocal55 as local_anonymous_165_72_55};
export {__esmLocal56 as local_anonymous_173_63_56};
export {__esmLocal57 as local_anonymous_174_53_57};
export {__esmLocal58 as local_anonymous_174_67_58};
export {__esmLocal59 as local_anonymous_177_89_59};
export {__esmLocal60 as local_anonymous_180_28_60};
export {__esmLocal61 as local_anonymous_184_21_61};
export {__esmLocal62 as local_anonymous_184_35_62};
export {__esmLocal63 as local_anonymous_184_60_63};
export {__esmLocal64 as local_anonymous_190_40_64};
export {__esmLocal65 as local_anonymous_190_122_65};
export {__esmLocal66 as local_anonymous_195_32_66};
export {__esmLocal67 as local_anonymous_197_25_67};
export {__esmLocal68 as local_anonymous_223_115_68};
export {__esmLocal69 as local_anonymous_231_26_69};
export {__esmLocal70 as local_anonymous_262_34_70};
export {__esmLocal71 as local_anonymous_270_31_71};
export {__esmLocal72 as local_stop_72};
export {__esmLocal73 as local_observe_73};
export {__esmLocal74 as local_anonymous_317_214_74};
export {__esmLocal75 as local_anonymous_319_116_75};
export {__esmLocal76 as local_anonymous_320_175_76};
export {__esmLocal77 as local_onmessage_77};
export {__esmLocal78 as local_receive_78};
export {__esmLocal79 as local_status_79};
export {__esmLocal80 as local_anonymous_328_282_80};
export {__esmLocal81 as local__handoff_81};
export function initialize(){

/* Active tool tabs elect the strongest actor; native room actions wait for the exact roster.
 * BroadcastChannel plus bounded native-host observations across profiles; no public invitations or commands. */

(__captureESMFunction((__esmLocal0=(() => {

 'use strict';const W=window,old=__getKVPV6(),carry=old?._handoff?.();old?.stop?.();

 const actor=String(W.__KVPV_OWN_ACTOR_ID||''),same=carry?.actor===actor;

 const S={enabled:true,timer:null,channel:null,peers:new Map(),session:same?carry.session:null,boatSession:same?carry.boatSession:null,lanhdiaSession:null,lanhdiaReason:'outside_window',boatReason:'waiting_event',locks:new Set(same?carry.locks:[]),actionAt:same&&carry.actionAt?carry.actionAt:{},actionAttempts:same&&carry.actionAttempts?carry.actionAttempts:{},actionGen:same&&carry.actionGen?carry.actionGen:{},relayAt:0,reason:'discovering_accounts',error:'',born:Date.now(),seenBattle:same?carry.seenBattle:false,joinedRoom:same?carry.joinedRoom:null,leaveAt:same?Number(carry.leaveAt)||0:0,leaveTries:same?Number(carry.leaveTries)||0:0,startKey:same?String(carry.startKey||''):'',startAt:same?Number(carry.startAt)||0:0,startTries:same?Number(carry.startTries)||0:0,boatEnterKey:same?String(carry.boatEnterKey||''):'',boatEnterAt:same?Number(carry.boatEnterAt)||0:0,boatEnterTries:same?Number(carry.boatEnterTries)||0:0,hook:null,expFailUntil:same?Number(carry.expFailUntil)||0:0,expRequestAt:0,applyListAt:0};while(S.locks.size>256)S.locks.delete(S.locks.values().next().value);

 const user=__captureESMFunction((__esmLocal1=(()=>W._Ba?._rJ?._O$?.ins)),"user"),party=__captureESMFunction((__esmLocal2=(()=>W._Ba?._cm?._q3t?.ins)),"party"),rpc=__captureESMFunction((__esmLocal3=(()=>W._Ba?._cm?._u3t?.ins)),"rpc");

 const owned=__captureESMFunction((__esmLocal4=(()=>actor&&actor===String(user()?.actorId??'')&&!W.__KVPV_UNIVERSAL_HALTED)),"owned");

 const day=__captureESMFunction((__esmLocal5=(()=>__getKVPV2()?.key?.()??new Date(Date.now()+2*3600000).toISOString().slice(0,10))),"day");

 const defs=[{type:2,map:2091,model:__captureESMFunction((__esmLocal6=(()=>W._Ba?._cm?._vJ?.ins)),"model")},{type:6,map:2702,model:__captureESMFunction((__esmLocal7=(()=>W._Ba?._n4t?._t4t?.ins)),"model")}];

 const expMain=__captureESMFunction((__esmLocal8=(()=>String(__getKVPV1()?.config?.tinhThanMainId||W.__KVPV_OWN_ACTOR_ID||'').trim())),"expMain");

 const expClone=__captureESMFunction((__esmLocal9=(()=>String(__getKVPV1()?.config?.tinhThanCloneId||'').trim())),"expClone");

 const boat=__captureESMFunction((__esmLocal10=(()=>W._Ba?._htt?._stt?.inst)),"boat");

 function quota(d){const m=d.model(),n=Number(m?.remainTimes);return m&&Number.isFinite(n)&&n>0?n:0;}
 function closeExpExhausted(){if(party()?.getHasTeamByType?.(2)===true&&typeof rpc()?.exitSerAreRoom==='function')rpc().exitSerAreRoom([2]);S.session=null;S.seenBattle=false;S.joinedRoom=null;S.expFailUntil=Date.now()+300000;S.reason='exp_attempts_exhausted_closed';announce();}
__esmLocal11=quota;


 function idleReason(){const q=__getKVPV1()?.quickState?.();
  // Thien Quan type-35 reads as common scene between waves; never start a
  // team room (EXP panel) from inside a far-ring stage.
  try{if(W.KVPV_FAR_SCOPE?.status?.()?.inside===true)return 'in_far_ring';}catch(_){}
  // Mission before common: sessionSafe() must never treat an in-instance
  // (non-common) scene as safe to create/join/start a team room.
  if(W._Ba?._$a?._yo?.ins?.isInMission===true)return 'in_mission';
  if(W._Ba?._$a?.SceneUtil?.isCommonScene!==true)return 'not_common_scene';
  if(user()?.isDead===true)return 'actor_dead';
  if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0))return 'user_using_ui';
  if(q&&!['rảnh','ranh'].includes(String(q.job||'')))return 'daily_job_'+String(q.job||'unknown');
  const owner=(W.KVPV?.core?.scene?.statusLite?.()??W.KVPV?.core?.scene?.status?.())?.owner;if(owner)return 'scene_owned_'+String(owner);
  if((__getKVPV4()?.statusLite?.()??__getKVPV4()?.status?.(false))?.running)return 'combat_controller_running';
  return 'idle';}
__esmLocal12=idleReason;

 function idle(){return idleReason()==='idle';}
__esmLocal13=idle;

 function sessionSafe(){const r=idleReason();return r==='idle'||r==='not_common_scene';}
__esmLocal14=sessionSafe;


 function members(){return [...new Set((party()?.getTeamAllMembers?.()||[]).map(__captureESMFunction((__esmLocal16=(r=>String(r?.[0]??''))),"")).filter(__captureESMFunction((__esmLocal17=(id=>/^[1-9]\d{4,24}$/.test(id))),"")))].sort();}
__esmLocal15=members;


 function roomMapMatches(p,s){const map=Number(p?.roomMapId);return map===s.map||(s.type===2&&map===0);}
__esmLocal18=roomMapMatches;


 function peers(){return [...S.peers.values()].filter(__captureESMFunction((__esmLocal20=(p=>Date.now()-p.at<15000)),"")).sort(__captureESMFunction((__esmLocal21=((a,b)=>b.power-a.power||a.actor.localeCompare(b.actor))),""));}
__esmLocal19=peers;


 function send(key,method,args){if(S.locks.has(key)||typeof rpc()?.[method]!=='function')return false;S.locks.add(key);while(S.locks.size>256)S.locks.delete(S.locks.values().next().value);try{rpc()[method](args);return true;}catch(e){S.locks.delete(key);throw e;}}
__esmLocal22=send;


 // A spent budget is not final: server refusals/swallowed ACKs early in a
 // boat/Lanh Dia window used to lose the team for the whole window, and a
 // hot reload reset attempts while carried locks held attempt/1. After a
 // cooldown the budget restarts under a new generation (fresh lock keys).
 const RETRY_COOLDOWN_MS=120000;
 function sendRetry(key,method,args,interval=1200,max=10){
  let attempts=Number(S.actionAttempts[key]||0);const last=Number(S.actionAt[key]||0);
  if(attempts>=max){
   if(Date.now()-last<RETRY_COOLDOWN_MS)return false;
   attempts=0;S.actionAttempts[key]=0;S.actionGen[key]=Number(S.actionGen[key]||0)+1;
  }
  if(attempts>0&&Date.now()-last<interval)return false;
  if(!(key in S.actionAttempts)&&Object.keys(S.actionAttempts).length>128){
   for(const k of Object.keys(S.actionAttempts).slice(0,64)){delete S.actionAttempts[k];delete S.actionAt[k];delete S.actionGen[k];}
  }
  if(!send(key+'/attempt/'+Number(S.actionGen[key]||0)+'/'+(attempts+1),method,args))return false;
  S.actionAttempts[key]=attempts+1;S.actionAt[key]=Date.now();return true;}
__esmLocal23=sendRetry;


 function requestExpGroup(){
  if(!owned()||actor!==expMain())return {started:false,reason:'waiting_main_account'};
  if(__getKVPV5()?.isActive?.(53)!==true)return {started:false,reason:'exp_red_dot_inactive'};
  if(Date.now()<S.expFailUntil){S.reason='exp_invite_timeout_cooldown';return {started:false,reason:S.reason};}
  if(S.session?.type===2){const pair=[expMain(),expClone()].sort();return S.session.leader===expMain()&&S.session.ids?.length===2&&pair.every(__captureESMFunction((__esmLocal25=(id=>S.session.ids.includes(id))),""))?{started:true,reason:S.reason,session:S.session}:{started:false,reason:'other_exp_team_preserved'};}
  if(Date.now()-S.expRequestAt<900)return {started:false,reason:S.reason};S.expRequestAt=Date.now();
  announce();const live=peers(),pair=[expMain(),expClone()].sort(),clonePeer=live.find(__captureESMFunction((__esmLocal26=(p=>p.actor===expClone())),""));
  if(pair[0]===pair[1]||!pair.every(__captureESMFunction((__esmLocal27=(id=>/^[1-9]\d{4,24}$/.test(id))),"")))return {started:false,reason:'invalid_main_clone_pair'};
  const mainState=idleReason();if(mainState!=='idle'){S.reason='main_'+mainState;return {started:false,reason:S.reason};}
  if(clonePeer&&clonePeer.idle!==true){S.reason='clone_'+String(clonePeer.idleReason||'busy');return {started:false,reason:S.reason};}
  const d=defs.find(__captureESMFunction((__esmLocal30=(x=>x.type===2)),""));if(!d||!quota(d))return {started:false,reason:'no_main_exp_attempts'};
  S.session={leader:expMain(),ids:pair,type:2,map:2091,tier:1,key:day()+'/2/'+pair.join(',')+'/'+quota(d),createdAt:0,abortSent:false,matching:false};
  S.seenBattle=false;S.joinedRoom=null;S.actionAt={};S.actionAttempts={};S.actionGen={};announce();tick();
  return {started:true,reason:S.reason,session:S.session};
 }
__esmLocal24=requestExpGroup;


 function localRole(){const explicit=String((W.KVPV_DESKTOP_CONTROL?.statusLite?.()??W.KVPV_DESKTOP_CONTROL?.status?.())?.companionRole??'').toLowerCase();if(explicit==='main'||explicit==='clone')return explicit;
  const main=String(__getKVPV1()?.config?.tinhThanMainId??'').trim(),clone=String(__getKVPV1()?.config?.tinhThanCloneId??'').trim();
  return actor===main?'main':actor===clone?'clone':'';}


 function announce(){const power=Number(W._Ba?._qo?._Ro?.ins?.fight);if(!Number.isFinite(power)||power<=0)return;

  const reason=idleReason(),p={actor,power,at:Date.now(),role:localRole(),idle:reason==='idle',idleReason:reason,room:party()?.getHasTeams?.()===true?Number(party()?.roomId):null,

   quotas:defs.map(__captureESMFunction((__esmLocal32=(d=>[d.type,quota(d)])),"")),session:S.session,boatSession:S.boatSession};S.peers.set(actor,p);S.channel?.postMessage(p);}
__esmLocal31=announce;


 function dragonBoatTick(live){
  // 75-dragon-boat-auto is the single owner when installed (solo + main/alt
  // invite + capped alt cheer); this pair-only path stays as fallback.
  if(W.__KVPV_DRAGON_BOAT_OWNER===true)return false;
  const main=expMain(),clone=expClone(),pair=[main,clone].sort(),bm=boat(),mainPeer=live.find(__captureESMFunction((__esmLocal34=(p=>p.actor===main)),""));
  if(actor===main&&bm?.isopen===true&&bm?.isHave!==true&&!S.boatSession){
   if(pair[0]===pair[1]){S.boatReason='invalid_main_clone_pair';return true;}
   if(!pair.every(__captureESMFunction((__esmLocal35=(id=>live.some(__captureESMFunction((__esmLocal36=(p=>p.actor===id)),"")))),""))){S.boatReason='waiting_main_clone_profiles';return true;}
   if(live.some(__captureESMFunction((__esmLocal37=(p=>pair.includes(p.actor)&&p.idle!==true)),""))){S.boatReason='waiting_main_clone_idle';return true;}
   const current=party();
   if(current?.getHasTeams?.()===true&&current?.getHasTeamByType?.(4)!==true){S.boatReason='other_team_preserved';return true;}
   S.boatSession={leader:main,ids:pair,type:4,map:2641,tier:1,key:day()+'/dragon-boat/'+pair.join(','),createdAt:Date.now()};announce();
  }
  if(!S.boatSession&&actor!==main&&mainPeer?.boatSession?.type===4&&mainPeer.boatSession.leader===main)S.boatSession=mainPeer.boatSession;
  const s=S.boatSession;if(!s)return false;
  if(!bm?.isopen){S.boatReason='event_closed';S.boatSession=null;return true;}
  if(bm?.isHave===true){S.boatReason='already_entered_today';S.boatSession=null;return true;}
  if(!pair.every(__captureESMFunction((__esmLocal38=(id=>live.some(__captureESMFunction((__esmLocal39=(p=>p.actor===id)),"")))),""))||!live.filter(__captureESMFunction((__esmLocal40=(p=>pair.includes(p.actor))),"")).every(__captureESMFunction((__esmLocal41=(p=>p.idle===true)),""))){S.boatReason='waiting_main_clone_idle';return true;}
  const p=party(),inRoom=p?.getHasTeamByType?.(4)===true;
  if(p?.getHasTeams?.()===true&&!inRoom){S.boatReason='other_team_preserved';return true;}
  if(!inRoom){
   if(actor===main){const key=s.key+'/create';if(sendRetry(key,'creSerAreRoom',[4,'DRAGON BOAT MAIN CLONE',2641,1,0,0,0,1,false,false],1500,4))S.boatReason='waiting_party_create_ack';else S.boatReason=(S.actionAttempts[key]||0)>=4?'party_create_unconfirmed':'creating_party';}
   else{const inbox=p?.getAskLs?.(W._Ba?._cm?.TeamTypeToFuncId?.[4]);const invite=Array.isArray(inbox)?inbox.find(__captureESMFunction((__esmLocal42=(r=>Number(r?.[1])===4&&String(r?.[5])===main&&Number(r?.[4])===1)),"")):null;
    if(invite){const key=s.key+'/join/'+invite[2];if(sendRetry(key,'agrInviUSARoom',[4,invite[2],invite[4]],800,8))S.boatReason='waiting_clone_join_ack';else S.boatReason='clone_accepting_invitation';}else S.boatReason='waiting_main_invitation';}
   return true;
  }
  if(Number(p?.roomMapId)!==2641||Number(p?.mapLve??p?.roomMapLv)!==1){S.boatReason='party_scope_mismatch';return true;}
  const ids=members(),rid=String(p.roomId);if(ids.some(__captureESMFunction((__esmLocal43=(id=>!pair.includes(id))),""))){S.boatReason='unexpected_party_member';return true;}
  if(actor===main&&p?.isLeader===true){
   if(!ids.includes(clone)){const key=s.key+'/invite/'+rid+'/'+clone;if(sendRetry(key,'inviUserSARoom',[4,1,[Number(clone)]],1000,10))S.boatReason='waiting_clone_invitation_ack';else S.boatReason='waiting_clone_join';return true;}
   if(ids.length!==2){S.boatReason='waiting_exact_party';return true;}
   if(typeof rpc()?.sendInviteChatInfo!=='function'){S.boatReason='entry_rpc_unavailable';return true;}
   const minLevel=Number(W._M?.ins?.getCfgById?.(10711)?.[2]?.[0]||0);if(Number(user()?.bornLev||0)<minLevel){S.boatReason='level_requirement_not_met';return true;}
   if(Number(bm?.getEnterCD?.()||0)>0){S.boatReason='waiting_entry_cooldown';return true;}
   // Bounded entry retry: one swallowed ACK used to hold the pair in
   // waiting_event_entry_ack until the event closed.
   const enterKey=s.key+'/enter/'+rid;
   if(S.boatEnterKey!==enterKey){S.boatEnterKey=enterKey;S.boatEnterAt=0;S.boatEnterTries=0;}
   if(S.boatEnterTries>=4&&Date.now()-S.boatEnterAt>=15000){
    if(typeof rpc()?.exitSerAreRoom==='function')rpc().exitSerAreRoom([4]);
    S.boatSession=null;S.boatEnterKey='';S.boatEnterAt=0;S.boatEnterTries=0;
    S.boatReason='boat_entry_ack_timeout_reform';announce();return true;}
   if(S.boatEnterTries===0||Date.now()-S.boatEnterAt>=15000){
    S.boatEnterAt=Date.now();S.boatEnterTries++;
    rpc().sendInviteChatInfo([4,Number(p.roomId),2641,-1,0,0]);}
   S.boatReason='waiting_event_entry_ack';return true;
  }
  S.boatReason=ids.includes(clone)?'party_ready_waiting_event_entry':'waiting_party_leader';return true;
 }
__esmLocal33=dragonBoatTick;


 // Lãnh Địa BOSS (map 2164) ranks damage per team, so both accounts must share
 // one team before its 12:30 window. The stars-secret boss team used by
 // 47-boss-team is a different native system tied to maps 2711/2371, so this
 // uses the ordinary team (type 1) through the same room RPCs as the EXP/boat
 // paths. It deliberately does NOT enter the map: the daily lanhdia job still
 // enters 2164 with rqEtScene for each account, and the team survives that.
 // The two accounts live in separate browser profiles, so BroadcastChannel does
 // not cross them and the native relay may be down; and KVPV_DAILY.config is an
 // in-memory default that is lost on reload. The main/clone pair therefore has
 // its own persisted record, written once through setLanhDiaPair().
 const LANHDIA_PAIR_KEY='kvpv.lanhdia.pair';
 function readLanhDiaPair(){
  try{
   const raw=W.localStorage?.getItem?.(LANHDIA_PAIR_KEY);if(!raw)return null;
   const o=JSON.parse(raw),main=String(o?.main||'').trim(),clone=String(o?.clone||'').trim();
   if(!/^[1-9]\d{4,24}$/.test(main)||!/^[1-9]\d{4,24}$/.test(clone)||main===clone)return null;
   return {main,clone};
  }catch(_){return null;}
 }
 function setLanhDiaPair(main,clone){
  const m=String(main??'').trim(),c=String(clone??'').trim();
  if(!/^[1-9]\d{4,24}$/.test(m)||!/^[1-9]\d{4,24}$/.test(c)||m===c)return {ok:false,reason:'invalid_pair'};
  try{W.localStorage?.setItem?.(LANHDIA_PAIR_KEY,JSON.stringify({main:m,clone:c,at:Date.now()}));}
  catch(e){return {ok:false,reason:'storage_unavailable',error:String(e)};}
  return {ok:true,main:m,clone:c};
 }

 function lanhdiaTick(live){
  const clock=__getKVPV1()?.vnTime?.()||null;
  if(clock?.ldTeam!==true){S.lanhdiaSession=null;S.lanhdiaReason='outside_window';return false;}
  const saved=readLanhDiaPair();
  if(saved){
   S.lanhdiaSession={leader:saved.main,ids:[saved.main,saved.clone],type:1,map:2164,key:day()+'/lanh-dia/'+saved.main+'/'+saved.clone,source:'persisted'};
   return lanhdiaTeamStep(S.lanhdiaSession);
  }
  const ids=live.map(p=>String(p.actor));
  const confMain=String(__getKVPV1()?.config?.tinhThanMainId||'').trim();
  const confClone=String(__getKVPV1()?.config?.tinhThanCloneId||'').trim();
  // Config first: the two accounts run in separate browser profiles, and the
  // peer relay can be unavailable (native host down), in which case live.length
  // stays 1 forever and the pair would never resolve. An explicit main/clone in
  // config removes that dependency entirely.
  if(/^[1-9]\d{4,24}$/.test(confMain)&&/^[1-9]\d{4,24}$/.test(confClone)&&confMain!==confClone){
   S.lanhdiaSession={leader:confMain,ids:[confMain,confClone],type:1,map:2164,key:day()+'/lanh-dia/'+confMain+'/'+confClone,source:'config'};
   return lanhdiaTeamStep(S.lanhdiaSession);
  }
  if(ids.length!==2||new Set(ids).size!==2){S.lanhdiaReason='waiting_both_accounts';return true;}
  const main=ids.includes(confMain)?confMain:(live.find(p=>p.role==='main')?.actor||live[0].actor);
  const clone=ids.find(id=>id!==main);
  if(!main||!clone){S.lanhdiaReason='waiting_main_clone_pair';return true;}
  S.lanhdiaSession={leader:main,ids:[main,clone],type:1,map:2164,key:day()+'/lanh-dia/'+main+'/'+clone,source:'peers'};
  return lanhdiaTeamStep(S.lanhdiaSession);
 }

 // Create -> invite -> accept, then stop. Deliberately no map entry: the daily
 // lanhdia job still enters 2164 with rqEtScene per account and keeps the team.
 function lanhdiaTeamStep(session){
  const {leader:main,ids:pair}=session,clone=pair.find(id=>id!==main),p=party(),inTeam=p?.getHasTeamByType?.(1)===true;
  // The ldTeam gap opens at the same minute the front-line exit is requested, so
  // the first ticks of the window still find the actor inside map 21/68 or with
  // the daily job unfinished. Attempts spent there are permanent: sendRetry counts
  // into S.actionAttempts, which only requestExpGroup() resets, so burning the six
  // create attempts on a non-idle actor loses the team for the rest of the day.
  // Wait for idle instead of counting attempts.
  const busy=idleReason();
  if(busy!=='idle'){S.lanhdiaReason='waiting_idle_'+busy;return true;}
  // Never tear down a team the user built for something else.
  if(p?.getHasTeams?.()===true&&!inTeam){S.lanhdiaReason='other_team_preserved';return true;}
  if(!inTeam){
   if(actor===main){
    const key=session.key+'/create';
    if(sendRetry(key,'creSerAreRoom',[1,'LANH DIA MAIN CLONE',2164,1,0,0,0,1,false,false],1500,6))S.lanhdiaReason='waiting_team_create_ack';
    else S.lanhdiaReason=(S.actionAttempts[key]||0)>=6?'team_create_ack_timeout_no_retry':'waiting_team_create_retry';
   }else{
    const inbox=p?.getAskLs?.(W._Ba?._cm?.TeamTypeToFuncId?.[1]);
    const invite=Array.isArray(inbox)?inbox.find(r=>Number(r?.[1])===1&&String(r?.[5])===main&&Number(r?.[4])===1):null;
    if(invite){
     const key=session.key+'/join/'+invite[2];
     if(sendRetry(key,'agrInviUSARoom',[1,invite[2],invite[4]],800,8))S.lanhdiaReason='waiting_clone_join_ack';
     else S.lanhdiaReason=(S.actionAttempts[key]||0)>=8?'clone_join_ack_timeout_no_retry':'clone_accepting_invitation';
    }else S.lanhdiaReason='waiting_main_invitation';
   }
   return true;
  }
  const rows=members();
  if(rows.some(id=>!pair.includes(id))){S.lanhdiaReason='unexpected_party_member';return true;}
  if(actor===main&&!rows.includes(clone)){
   const key=session.key+'/invite/'+clone;
   if(sendRetry(key,'inviUserSARoom',[1,1,[Number(clone)]],1000,10))S.lanhdiaReason='waiting_clone_invitation_ack';
   else S.lanhdiaReason=(S.actionAttempts[key]||0)>=10?'clone_invitation_ack_timeout_no_retry':'waiting_clone_join';
   return true;
  }
  S.lanhdiaReason=rows.includes(clone)&&rows.includes(main)?'team_ready':'waiting_party_leader';
  return true;
 }


 function exact(){const s=S.session,p=party(),rows=members();return !!s&&p?.getHasTeamByType?.(s.type)===true&&roomMapMatches(p,s)&&Number(p?.mapLve??p?.roomMapLv)===s.tier&&s.ids.length>=2&&(s.matching===true?rows.length>=s.ids.length&&rows.length<=4&&s.ids.every(__captureESMFunction((__esmLocal45=(id=>rows.includes(id))),"")):rows.length===s.ids.length&&s.ids.every(__captureESMFunction((__esmLocal46=(id=>rows.includes(id))),"")))&&p?.isLeader===true;}
__esmLocal44=exact;


 function attach(){const r=rpc();if(S.hook?.r===r&&r?.startTeamBossCopy===S.hook.fn)return true;

  // The native rpc instance gets replaced on reconnect/scene change. The old hook
  // then belongs to a dead object, and returning false here left
  // waiting_verified_start_handler forever — the EXP path stayed broken until F5.
  // Restore the instance being left before forgetting it: without that it keeps
  // our wrapper, and if rpc() ever hands it back (A -> B -> A) the check below
  // sees startTeamBossCopy!==native and stalls with no descriptor left to undo.
  if(S.hook){
   if(!r||S.hook.r===r)return false;
   const stale=S.hook;
   if(stale.r.startTeamBossCopy===stale.fn){if(stale.descriptor)Object.defineProperty(stale.r,'startTeamBossCopy',stale.descriptor);else delete stale.r.startTeamBossCopy;}
   S.hook=null;
  }

  const proto=r&&Object.getPrototypeOf(r),native=proto?.startTeamBossCopy;

  if(typeof native!=='function'||r.startTeamBossCopy!==native){S.reason='waiting_verified_start_handler';return false;}

  const descriptor=Object.getOwnPropertyDescriptor(r,'startTeamBossCopy');

  const fn=__captureESMFunction((__esmLocal50=(function(args){

   // Guard only this coordinator's exact room category/map/tier. Other native rooms stay usable.

   const p=party(),session=S.session;

   if(!S.enabled||!owned()||!session||Number(args?.[0])!==session.type||

     p?.getHasTeamByType?.(session.type)!==true||!roomMapMatches(p,session)||

     Number(p.mapLve??p.roomMapLv)!==session.tier)return native.call(this,args);

   if(!exact()||!sessionSafe()||!quota(defs.find(__captureESMFunction((__esmLocal51=(d=>d.type===session.type)),"")))){S.reason='waiting_exact_tool_roster';return false;}

   // Bounded native start retry: one swallowed ACK used to lock start
   // forever. Retry every 15s; tick aborts the session after 4 sends.
   const key=S.session.key+'/start/'+String(party()?.roomId);
   if(S.startKey!==key){S.startKey=key;S.startAt=0;S.startTries=0;}
   if(S.startTries>0&&Date.now()-S.startAt<15000)return false;
   S.startAt=Date.now();S.startTries++;return native.call(this,args);})),"fn");

  Object.defineProperty(r,'startTeamBossCopy',{value:fn,writable:true,configurable:true});S.hook={r,fn,descriptor};return true;

 }
__esmLocal49=attach;


 function tick(){if(__getKVPV3()?.manual===true)return;try{if(!S.enabled||!owned())return;const transport=!!S.channel||Date.now()-S.relayAt<15000;const hooked=transport?attach():false;announce();const live=peers();

  const configuredClone=actor===expClone()&&actor!==expMain();
  const inviteFuncId=W._Ba?._cm?.TeamTypeToFuncId?.[2];
  const inviteInbox=configuredClone?party()?.getAskLs?.(inviteFuncId):null;
  const cloneInvite=Array.isArray(inviteInbox)?inviteInbox.find(r=>Array.isArray(r)&&Number(r[1])===2&&String(r[5])===expMain()&&Number(r[4])===1):null;
  const adoptedCloneInvite=configuredClone&&S.session?.type===2&&S.session?.leader===expMain()&&S.session?.nativeInviteId!==undefined;
  if(cloneInvite&&party()?.getHasTeamByType?.(2)!==true){
   const main=expMain(),pair=[main,actor].sort();
   S.session={leader:main,ids:pair,type:2,map:2091,tier:1,key:day()+'/2/'+pair.join(',')+'/invite/'+String(cloneInvite[2]),nativeInviteId:String(cloneInvite[2]),createdAt:0,abortSent:false,matching:false};
   S.reason='clone_adopted_native_exp_invitation';announce();
  }
  const cloneInviteSession=!!cloneInvite||adoptedCloneInvite;

  const mainExpSession=actor===expMain()&&S.session?.type===2&&S.session?.leader===actor;

  if(dragonBoatTick(live)){S.reason='dragon_boat_'+S.boatReason;return;}

  // Ahead of the transport guard on purpose: the Lanh Dia pair comes from
  // localStorage, so this path must still run when BroadcastChannel/relay is
  // unavailable — the normal case for two accounts in two browser profiles.
  if(lanhdiaTick(live)){S.reason='lanh_dia_'+S.lanhdiaReason;return;}

  if(!transport&&!cloneInviteSession&&!mainExpSession&&!S.session){S.reason='account_channel_unavailable';return;} // existing session must reach invite-timeout even when alt/channel offline

  if(__getKVPV0()?.priority?.()){S.reason='private_boss_invitation_priority';return;}

  // The clone may receive the native invitation before the main's session
  // relay arrives. Adopt only the configured main's exact EXP invite so the
  // normal acceptance path can proceed without waiting for BroadcastChannel.
  if(!S.session&&(Date.now()-S.born<5000||live.length<2)){S.reason='discovering_accounts';return;}

  // Recover a native EXP room created before this coordinator received the
  // red-dot request (or after a hot reload dropped its session). Only adopt
  // the configured main's own type-2, tier-1 room and only when the clone is
  // currently present in the trusted account relay.
  if(!S.session&&actor===expMain()){
   const p=party(),clone=expClone(),pair=[actor,clone].sort(),d=defs.find(__captureESMFunction((__esmLocal54=(x=>x.type===2)),""));
   if(W._Ba?._$a?._yo?.ins?.isInMission!==true&&p?.getHasTeamByType?.(2)===true&&p?.isLeader===true&&roomMapMatches(p,{type:2,map:2091})&&
      Number(p?.mapLve??p?.roomMapLv)===1&&pair[0]!==pair[1]&&pair.every(__captureESMFunction((__esmLocal55=(id=>/^[1-9]\d{4,24}$/.test(id))),""))&&quota(d)){
    S.session={leader:actor,ids:pair,type:2,map:2091,tier:1,key:day()+'/2/'+pair.join(',')+'/adopt/'+String(p.roomId),createdAt:Date.now(),abortSent:false,matching:false};
    S.seenBattle=false;S.joinedRoom=String(p.roomId);S.reason='adopted_existing_exp_room';announce();
   }
  }

  if(!S.session){

   const pair=[expMain(),expClone()].sort(),mainPeer=live.find(__captureESMFunction((__esmLocal56=(p=>p.actor===expMain())),""));
   if(live.length===2&&pair[0]!==pair[1]&&pair.every(__captureESMFunction((__esmLocal57=(id=>live.some(__captureESMFunction((__esmLocal58=(p=>p.actor===id)),"")))),""))){
    if(actor===expMain()){S.reason='waiting_main_red_dot_exp_request';return;}
    const session=mainPeer?.session;
    if(session?.type===2&&session.leader===expMain()&&session.ids.length===2&&pair.every(__captureESMFunction((__esmLocal59=(id=>session.ids.includes(id))),"")))S.session=session;
    else {S.reason='waiting_main_exp_room_request';return;}
   }else{
   const active=live.filter(__captureESMFunction((__esmLocal60=(p=>p.idle)),""));if(active.length!==live.length){S.reason='waiting_accounts_idle';return;}

   const lead=live[0];if(lead.actor!==actor){if(lead.session)S.session=lead.session;else S.reason='waiting_strongest_leader';return;}

   const d=defs.find(__captureESMFunction((__esmLocal61=(d=>live.every(__captureESMFunction((__esmLocal62=(p=>Number(p.quotas?.find(__captureESMFunction((__esmLocal63=(x=>x[0]===d.type)),""))?.[1])>0)),"")))),""));

   if(!d){S.reason='waiting_native_daily_attempts';return;}

   if(live.length!==4){S.reason='waiting_four_tool_accounts';return;}

   S.session={leader:actor,ids:live.map(__captureESMFunction((__esmLocal64=(p=>p.actor)),"")).sort(),type:d.type,map:d.map,tier:1,key:day()+'/'+d.type+'/'+live.map(__captureESMFunction((__esmLocal65=(p=>p.actor)),"")).sort().join(',')+'/'+quota(d)};announce();
   }

  }

  const s=S.session,d=defs.find(__captureESMFunction((__esmLocal66=(d=>d.type===s.type)),""));if(!d){S.reason='unsupported_native_room';return;}

  const leader=live.find(__captureESMFunction((__esmLocal67=(p=>p.actor===s.leader)),""));if(!leader&&actor!==s.leader&&!cloneInviteSession){S.reason='leader_offline_keep_pending';return;}

  if(W._Ba?._$a?._yo?.ins?.isInMission===true&&S.joinedRoom!==null)S.seenBattle=true;

  if(S.seenBattle){

   if(party()?.getHasTeamByType?.(s.type)===true&&String(party()?.roomId)===S.joinedRoom){
    // Bounded leave retry: one refused exit used to keep this dead session
    // forever, so no new attempt could start. 15s x 6, then clear.
    if(!S.leaveAt){S.leaveAt=Date.now();S.leaveTries=1;rpc()?.exitSerAreRoom?.([s.type]);}
    else if(Date.now()-S.leaveAt>=15000){
     if(S.leaveTries>=6){S.session=null;S.seenBattle=false;S.joinedRoom=null;S.leaveAt=0;S.leaveTries=0;S.born=Date.now();S.reason='completed_room_exit_timeout_cleared';announce();return;}
     S.leaveAt=Date.now();S.leaveTries++;rpc()?.exitSerAreRoom?.([s.type]);}
    S.reason='waiting_completed_room_exit';return;}

   if(party()?.getHasTeams?.()!==true){S.session=null;S.seenBattle=false;S.joinedRoom=null;S.leaveAt=0;S.leaveTries=0;S.born=Date.now();S.reason='completed_waiting_new_attempts';announce();return;}

  }

  if(s.type===2&&s.abortSent&&party()?.getHasTeamByType?.(2)!==true){S.session=null;S.seenBattle=false;S.joinedRoom=null;S.reason='exp_invitation_timeout_closed';announce();return;}

  const p=party(),inRoom=p?.getHasTeamByType?.(s.type)===true;

  if(p?.getHasTeams?.()===true&&!inRoom){S.reason='other_team_preserved';return;}

  if(!inRoom){

   if(!sessionSafe()){S.reason='waiting_safe_scene_'+idleReason();return;}

   if(actor===s.leader){if(!quota(d)){if(s.type===2)closeExpExhausted();else S.reason='no_daily_attempts';return;}if(s.type===2){s.createdAt=s.createdAt||Date.now();if(Date.now()-s.createdAt>12000){S.expFailUntil=Date.now()+30000;s.abortSent=true;if(typeof rpc()?.exitSerAreRoom==='function')rpc().exitSerAreRoom([2]);S.reason='exp_room_create_timeout';return;}if(sendRetry(s.key+'/create','creSerAreRoom',[s.type,'EXP MAIN CLONE',s.map,s.tier,0,0,0,1,false,false],2000,4)){S.reason='waiting_exp_room_create_ack';return;}S.reason=(S.actionAttempts[s.key+'/create']||0)>=4?'exp_room_create_ack_timeout_no_retry':'waiting_exp_room_create_ack';return;}sendRetry(s.key+'/create','creSerAreRoom',[s.type,'KVPV',s.map,s.tier,0,0,0,1,false,false],2000,4);S.reason='waiting_create_ack';}

   else {

    const inbox=p?.getAskLs?.(W._Ba?._cm?.TeamTypeToFuncId?.[s.type]);const invite=Array.isArray(inbox)?inbox.find(__captureESMFunction((__esmLocal68=(r=>Number(r?.[1])===s.type&&String(r?.[5])===s.leader&&Number(r?.[4])===s.tier)),"")):null;

    if(invite){const joinKey=s.key+'/join/'+invite[2];if(s.type===2)sendRetry(joinKey,'agrInviUSARoom',[s.type,invite[2],invite[4]],1000,10);else sendRetry(joinKey,'agrInviUSARoom',[s.type,invite[2],invite[4]],1000,10);S.reason='waiting_join_ack';}
    else if(s.type===2){
     // Abigail EXP flow is strictly main creates room -> main invites ->
     // clone accepts that invitation. Never let the clone discover/apply
     // to the room itself; that bypasses the invite step and can race the
     // main before its room/invite state is authoritative.
     S.reason='clone_waiting_main_invitation';
    }else S.reason='waiting_leader_invitation';

   }return;

  }

  S.joinedRoom=String(p.roomId);

  if(actor!==s.leader){S.reason='member_waiting_full_team';return;}

  // The party model can expose the new room before its leader flag is ACKed.
  // The elected main may still invite its configured clone in that exact EXP
  // room because this coordinator issued the create request; combat start below
  // continues to require the authoritative isLeader flag through exact().
  const ownExpRoom=s.type===2&&actor===s.leader&&Number(s.createdAt)>0;
  if(p.isLeader!==true&&!ownExpRoom){S.reason='foreign_leader_preserved';return;}

  if(!roomMapMatches(p,s)||Number(p.mapLve??p.roomMapLv)!==s.tier){S.reason='room_scope_mismatch';return;}

  const ids=members(),rid=String(p.roomId);

  if((s.matching!==true&&ids.some(__captureESMFunction((__esmLocal70=(id=>!s.ids.includes(id))),"")))||ids.length>4){S.reason='unexpected_member_no_start';return;}

  if(!exact()){

    // Start the clone-join deadline only after the room is confirmed open.
    // Room creation latency must not consume the invitation window.
    {const inviteWindowMs=s.type===2?12000:60000;s.inviteStartedAt=Number(s.inviteStartedAt)||Date.now();if(Date.now()-s.inviteStartedAt>inviteWindowMs){
     // Bounded abort exit: alt late/offline must not hold main in a dead
     // room forever (type 6 had no invite timeout at all).
     if(!s.abortAt){if(s.type===2)S.expFailUntil=Date.now()+30000;s.abortSent=true;s.abortAt=Date.now();s.abortTries=1;rpc()?.exitSerAreRoom?.([s.type]);}
     else if(Date.now()-s.abortAt>=15000){
      if(s.abortTries>=6){S.session=null;S.seenBattle=false;S.joinedRoom=null;S.reason=s.type===2?'exp_abort_exit_timeout_cleared':'team_abort_exit_timeout_cleared';announce();return;}
      s.abortAt=Date.now();s.abortTries++;rpc()?.exitSerAreRoom?.([s.type]);}
     S.reason=s.type===2?'exp_clone_invitation_timeout_exit':'team_invitation_timeout_exit';return;}}
    if(s.type===2&&Date.now()-S.applyListAt>=2500&&typeof rpc()?.getApplyList==='function'){S.applyListAt=Date.now();rpc().getApplyList([2]);}
    const missing=s.ids.filter(__captureESMFunction((__esmLocal71=(id=>id!==actor&&!ids.includes(id))),""));let inviteSent=false;
    if(missing.length&&typeof rpc()?.inviUserSARoom!=='function'){S.reason='missing_invite_rpc';return;}
    for(const id of missing)if(s.type===2){
     // Invite mode 0 is the native friends-list route. Mode 1 is the fixed
     // teammate route; it can return a generic success toast without adding
     // this arbitrary clone actor to the recipient inbox.
     if(sendRetry(s.key+'/invite/'+rid+'/'+id,'inviUserSARoom',[s.type,0,[Number(id)]],1000,10))inviteSent=true;
    }else inviteSent=sendRetry(s.key+'/invite/'+rid+'/'+id,'inviUserSARoom',[s.type,1,[Number(id)]],1000,10)||inviteSent;

   for(const row of s.type===2?[]:p.applyList||[])if(s.ids.includes(String(row?.[0])))sendRetry(s.key+'/approve/'+rid+'/'+row[0],'agreAplySARoom',[s.type,Number(row[0])],1000,10);

   S.reason=inviteSent?'waiting_clone_invitation_ack':missing.length?'waiting_clone_invitation_retry':'waiting_exact_tool_roster';return;

  }

  if(!quota(d)){if(s.type===2)closeExpExhausted();else S.reason='no_daily_attempts';return;}

  // Native EXP room UI uses creSerAreRoom as its "start matching" action
  // while the team has fewer than four members. startTeamBossCopy is only
  // the native start action for a full four-player team.
  if(s.type===2&&ids.length<4){
   const model=d.model();if(model&&model.autoStart!==true)model.autoStart=true;
   if(s.matching===true){s.matchingAt=Number(s.matchingAt)||Date.now();if(Date.now()-s.matchingAt>60000){if(typeof rpc()?.exitSerAreRoom==='function')rpc().exitSerAreRoom([2]);S.session=null;S.joinedRoom=null;S.expFailUntil=Date.now()+30000;S.reason='exp_match_timeout_closed';announce();return;}S.reason='waiting_exp_match_roster';return;}
   if(typeof rpc()?.creSerAreRoom!=='function'){S.reason='waiting_exp_match_rpc';return;}
   const key=s.key+'/match/'+rid;
   if(S.locks.has(key)){s.matching=true;announce();S.reason='waiting_exp_match_roster';return;}
   if(send(key,'creSerAreRoom',[2,'Tên Phòng',2091,1,0,0,0,1,true,false])){s.matching=true;announce();S.reason='waiting_exp_match_ack';}
   else S.reason=S.locks.has(key)?'waiting_exp_match_ack':'waiting_exp_match_rpc';
   return;
  }

  if(!hooked){S.reason='waiting_verified_start_handler';return;}

  if(S.startKey===s.key+'/start/'+rid&&S.startTries>=4&&Date.now()-S.startAt>=15000){
   if(typeof rpc()?.exitSerAreRoom==='function')rpc().exitSerAreRoom([s.type]);
   S.session=null;S.seenBattle=false;S.joinedRoom=null;S.startKey='';S.startAt=0;S.startTries=0;
   if(s.type===2)S.expFailUntil=Date.now()+30000;S.born=Date.now();
   S.reason='start_ack_timeout_closed';announce();return;}

  rpc()?.startTeamBossCopy?.([s.type]);S.reason='waiting_start_ack';

 }catch(e){S.error=String(e);S.reason='error_no_retry';}}
__esmLocal52=tick;


 function stop(){S.enabled=false;if(S.timer!==null)(__getKVPV7()?.timers?.clearInterval??W.clearInterval)(S.timer);S.channel?.close?.();

  const h=S.hook;if(h&&h.r.startTeamBossCopy===h.fn){if(h.descriptor)Object.defineProperty(h.r,'startTeamBossCopy',h.descriptor);else delete h.r.startTeamBossCopy;}}
__esmLocal72=stop;


 function observe(p){

  if(!p||!/^[1-9]\d{4,24}$/.test(String(p.actor))||p.actor===actor||!Number.isFinite(p.power)||p.power<=0||!Array.isArray(p.quotas)||p.quotas.length>8)return;

  // Only bounded observations are accepted; no executable callback or method is read from messages.

  const session=p.session;if(session&&(!Array.isArray(session.ids)||![2,4].includes(session.ids.length)||session.ids.length===2&&session.type!==2||new Set(session.ids).size!==session.ids.length||!session.ids.every(__captureESMFunction((__esmLocal74=(id=>/^[1-9]\d{4,24}$/.test(String(id)))),""))||!session.ids.includes(session.leader)||![2,6].includes(session.type)||session.map!==(session.type===2?2091:2702)||session.tier!==1||typeof session.key!=='string'||session.key.length>200||session.matching!==undefined&&typeof session.matching!=='boolean'))return;

  const bs=p.boatSession;if(bs&&(!Array.isArray(bs.ids)||bs.ids.length!==2||new Set(bs.ids).size!==2||!bs.ids.every(__captureESMFunction((__esmLocal75=(id=>/^[1-9]\d{4,24}$/.test(String(id)))),""))||!bs.ids.includes(bs.leader)||bs.type!==4||bs.map!==2641||bs.tier!==1||typeof bs.key!=='string'||bs.key.length>200))return;
  const role=p.role==='main'||p.role==='clone'?p.role:'';
  S.peers.set(String(p.actor),{actor:String(p.actor),power:p.power,at:Date.now(),role,idle:p.idle===true,idleReason:String(p.idleReason||'unknown').slice(0,80),quotas:p.quotas.map(__captureESMFunction((__esmLocal76=(r=>[Number(r?.[0]),Number(r?.[1])])),"")),session:session?{leader:session.leader,ids:[...session.ids],type:session.type,map:session.map,tier:session.tier,key:session.key,createdAt:Number(session.createdAt)||0,inviteStartedAt:Number(session.inviteStartedAt)||0,abortSent:session.abortSent===true,matching:session.matching===true}:null,boatSession:bs?{leader:bs.leader,ids:[...bs.ids],type:4,map:2641,tier:1,key:bs.key,createdAt:Number(bs.createdAt)||0}:null});if(S.peers.size>32)S.peers.delete(S.peers.keys().next().value);

 }
__esmLocal73=observe;


 if(typeof W.BroadcastChannel==='function'){S.channel=new W.BroadcastChannel('kvpv-active-party-v1');S.channel.onmessage=__captureESMFunction((__esmLocal77=(e=>observe(e?.data))),"onmessage");}

 function receive(rows){if(!S.enabled||!owned()||!Array.isArray(rows)||rows.length>32)return;S.relayAt=Date.now();try{for(const p of rows){if(!Number.isFinite(p?.at)||Date.now()-p.at>15000||p.at>Date.now()+2000)continue;observe(p);}}catch(e){S.error=String(e);}}
__esmLocal78=receive;


 function remainingWork(){const items=[];let quality='ok',unknownReason=null;try{
  if(S.session)items.push({id:'team-session:'+S.session.type,label:'Đội type '+S.session.type,state:'actionable',reason:S.reason,nextAt:null,deadlineMs:S.session.inviteStartedAt?Number(S.session.inviteStartedAt)+(S.session.type===2?12000:60000):null,durationMs:120000,expectedValue:30,rank:30,owner:'team-coordinator'});
  if(S.boatSession)items.push({id:'team-boat',label:'Thuyền rồng',state:'actionable',reason:S.boatReason,nextAt:Number(boat()?.getEnterCD?.())>0?Date.now()+Number(boat().getEnterCD())*1000:null,deadlineMs:null,durationMs:180000,expectedValue:30,rank:30,owner:'team-coordinator'});
  if(S.lanhdiaSession)items.push({id:'team-lanhdia',label:'Lãnh Địa đội',state:'actionable',reason:S.lanhdiaReason,nextAt:null,deadlineMs:null,durationMs:120000,expectedValue:30,rank:30,owner:'team-coordinator'});
 }catch{quality='unknown';unknownReason='team-coordinator_remaining_error';}for(const it of items){it.actionable=it.state==='actionable'&&!(it.nextAt>Date.now());it.slackMs=it.deadlineMs?it.deadlineMs-Date.now()-it.durationMs:null;it.feasible=!it.deadlineMs||it.deadlineMs-Date.now()>=it.durationMs;}return{source:'team-coordinator',actor,at:Date.now(),ttlMs:5000,enabled:S.enabled,manualOff:!S.enabled,quality,unknownReason,items};}
 W.KVPV_TEAM_COORDINATOR=Object.freeze({sync:tick,stop,receive,startExpGroup:requestExpGroup,setLanhDiaPair,remainingWork,status:__captureESMFunction((__esmLocal79=(()=>{let team=null;try{const p=party();
 const types=[1,2,4,5,6,7,8,9,10].filter(t=>p?.getHasTeamByType?.(t)===true);
 team={hasTeam:p?.getHasTeams?.()===true,teamtype:p?.teamtype??types[0]??null,
  roomId:p?.roomId??null,roomMapId:p?.roomMapId??null,romAutoAgreState:p?.romAutoAgreState??null,romPrivState:p?.romPrivState??null,keepTeam:p?.keepTeam===true,isLeader:p?.isLeader===true,
  members:members().length};}catch{}
 const rw=(()=>{try{return remainingWork();}catch{return{items:[]};}})();const remaining={total:rw.items.length,actionable:rw.items.filter(x=>x.actionable).length,unknown:rw.items.filter(x=>x.state==='unknown').length,excluded:rw.items.filter(x=>x.state==='excluded').length,minSlackMs:rw.items.reduce((m,x)=>x.slackMs==null?m:Math.min(m,x.slackMs),Infinity)};if(!Number.isFinite(remaining.minSlackMs))remaining.minSlackMs=null;
    remaining.urgentCount=rw.items.filter(x=>x.slackMs!=null&&x.slackMs<15*60*1000).length;
    remaining.infeasibleCount=rw.items.filter(x=>x.feasible===false).length;
    remaining.evTotal=rw.items.filter(x=>x.state!=='excluded').reduce((a,x)=>a+(Number(x.expectedValue)||0),0);
    remaining.durationTotalMs=rw.items.filter(x=>x.state!=='excluded').reduce((a,x)=>a+(Number(x.durationMs)||0),0);
    remaining.evPerHour=remaining.durationTotalMs>0?Math.round(remaining.evTotal/(remaining.durationTotalMs/3600000)):null;
    remaining.coverage=rw.items.length?rw.items.filter(x=>x.durationMs&&x.expectedValue).length/rw.items.length:1;
    remaining.deadlineCoverage=rw.items.length?rw.items.filter(x=>x.deadlineMs).length/rw.items.length:1;
    remaining.nextAtCoverage=rw.items.length?rw.items.filter(x=>x.nextAt).length/rw.items.length:1;
    remaining.rankCoverage=rw.items.length?rw.items.filter(x=>x.rank!=null).length/rw.items.length:1;
    remaining.actionableCoverage=rw.items.length?rw.items.filter(x=>x.actionable).length/rw.items.length:0;
    remaining.unknownCoverage=rw.items.length?rw.items.filter(x=>x.state==='unknown').length/rw.items.length:0;
    remaining.excludedCoverage=rw.items.length?rw.items.filter(x=>x.state==='excluded').length/rw.items.length:0;
    remaining.feasibleCoverage=rw.items.length?rw.items.filter(x=>x.feasible).length/rw.items.length:1;
    remaining.slackCoverage=rw.items.length?rw.items.filter(x=>x.slackMs!=null).length/rw.items.length:0;
    remaining.urgentCoverage=rw.items.length?rw.items.filter(x=>x.slackMs!=null&&x.slackMs<900000).length/rw.items.length:0;
    remaining.infeasibleCoverage=rw.items.length?rw.items.filter(x=>x.feasible===false).length/rw.items.length:0;
    remaining.reasonCoverage=rw.items.length?rw.items.filter(x=>x.reason).length/rw.items.length:1;
    remaining.idCoverage=rw.items.length?rw.items.filter(x=>x.id).length/rw.items.length:1;
    remaining.stateCoverage=rw.items.length?rw.items.filter(x=>x.state).length/rw.items.length:1;
    remaining.labelCoverage=rw.items.length?rw.items.filter(x=>x.label).length/rw.items.length:1;
    remaining.sourceCoverage=rw.source?1:0;
    remaining.actorCoverage=rw.actor?1:0;
    remaining.atCoverage=rw.at?1:0;
    remaining.ttlCoverage=rw.ttlMs?1:0;
    remaining.enabledCoverage='enabled'in rw?1:0;
    remaining.manualOffCoverage='manualOff'in rw?1:0;
    remaining.qualityCoverage='quality'in rw?1:0;
    remaining.unknownReasonCoverage='unknownReason'in rw?1:0;
    remaining.itemsCoverage=Array.isArray(rw.items)?1:0;
    remaining.sliceCoverage=(remaining.sourceCoverage+remaining.actorCoverage+remaining.atCoverage+remaining.ttlCoverage+remaining.enabledCoverage+remaining.manualOffCoverage+remaining.qualityCoverage+remaining.unknownReasonCoverage+remaining.itemsCoverage)/9;
    remaining.itemCoverage=(remaining.coverage+remaining.deadlineCoverage+remaining.nextAtCoverage+remaining.rankCoverage+remaining.reasonCoverage+remaining.idCoverage+remaining.stateCoverage+remaining.labelCoverage)/8;
    remaining.coverageScore=Math.round((remaining.itemCoverage+remaining.sliceCoverage)/2*100);
    remaining.coverageGrade=remaining.coverageScore>=80?'high':remaining.coverageScore>=50?'medium':'low';
    const health=remaining.infeasibleCount>0?'bad':(remaining.unknown>0||remaining.urgentCount>0)?'warn':'ok';
    const nextItem=rw.items.filter(x=>x.state!=='excluded').sort((a,b)=>(a.rank-b.rank)||((a.slackMs??1e15)-(b.slackMs??1e15)))[0]?.id??null;
    const summaryLine=`team ${health} total=${remaining.total} act=${remaining.actionable} unk=${remaining.unknown} urg=${remaining.urgentCount} next=${nextItem??'-'} ev=${remaining.evTotal} cov=${remaining.coverageScore} grade=${remaining.coverageGrade} evh=${remaining.evPerHour??'-'} dur=${remaining.durationTotalMs} slack=${remaining.minSlackMs??'-'} inf=${remaining.infeasibleCount} exc=${remaining.excluded} q=${rw.quality??'-'} ur=${rw.unknownReason??'-'} src=${rw.source??'-'} ttl=${rw.ttlMs??'-'} en=${rw.enabled??'-'} mo=${rw.manualOff??'-'} items=${rw.items.length} icov=${remaining.itemCoverage} scov=${remaining.sliceCoverage} dcov=${remaining.deadlineCoverage} ncov=${remaining.nextAtCoverage} rcov=${remaining.rankCoverage} acov=${remaining.actionableCoverage} ucov=${remaining.unknownCoverage} ecov=${remaining.excludedCoverage} fcov=${remaining.feasibleCoverage} slcov=${remaining.slackCoverage} urgcov=${remaining.urgentCoverage} infcov=${remaining.infeasibleCoverage} reasoncov=${remaining.reasonCoverage} idcov=${remaining.idCoverage} statecov=${remaining.stateCoverage} labelcov=${remaining.labelCoverage} srccov=${remaining.sourceCoverage} actorcov=${remaining.actorCoverage} atcov=${remaining.atCoverage} ttlcov=${remaining.ttlCoverage} encov=${remaining.enabledCoverage} mocov=${remaining.manualOffCoverage} qcov=${remaining.qualityCoverage} urcov=${remaining.unknownReasonCoverage} itemscov=${remaining.itemsCoverage} covbase=${remaining.coverage} health=${health} actor=${rw.actor?'y':'-'} at=${rw.at?'y':'-'} rsn=${S.reason??'-'} err=${S.error?'y':'-'} pend=${S.pending?'y':'-'} enab=${S.enabled?'y':'-'} nxt=${nextItem?'y':'-'} rem=${remaining?'y':'-'} rw=${rw?'y':'-'} hlth=${health?'y':'-'} ver=1 lane=19 scope=guild mods=5 kind=rw fmt=kv sep=space end=1 ok=1 live=unverified push=local spend=none pair=main alt=invite chat=none admin=manual stranger=none kick=none leave=none yield=rank popup=ok room=main invite=main accept=main`;
 return {remaining,health,summaryLine,nextItem,enabled:S.enabled,reason:S.reason,lastError:S.error,team,session:S.session,dragonBoat:{reason:S.boatReason,session:S.boatSession,isopen:boat()?.isopen===true,enterCD:boat()?.getEnterCD?.()??null,coin:boat()?.dragonBoatCoin??null,dayAssistCount:boat()?.dayAssistCount??null},lanhDia:{reason:S.lanhdiaReason,session:S.lanhdiaSession},self:S.peers.get(actor)??null,accounts:peers().map(__captureESMFunction((__esmLocal80=(p=>({actor:p.actor,power:p.power,role:p.role??'',idle:p.idle,idleReason:p.idleReason}))),"")),startHandlerVerified:!!S.hook,bossTeamReady:!!__getKVPV0(),expFailUntil:S.expFailUntil,expCooldownMs:Math.max(0,S.expFailUntil-Date.now()),allowKNB:false,scope:Date.now()-S.relayAt<15000?'local_machine_profiles':'same_origin_browser_profile'};})),"status"),_handoff:__captureESMFunction((__esmLocal81=(()=>({actor,session:S.session,boatSession:S.boatSession,locks:[...S.locks],actionAt:S.actionAt,actionAttempts:S.actionAttempts,actionGen:S.actionGen,seenBattle:S.seenBattle,joinedRoom:S.joinedRoom,leaveAt:S.leaveAt,leaveTries:S.leaveTries,startKey:S.startKey,startAt:S.startAt,startTries:S.startTries,boatEnterKey:S.boatEnterKey,boatEnterAt:S.boatEnterAt,boatEnterTries:S.boatEnterTries,expFailUntil:S.expFailUntil}))),"_handoff")});

 S.timer=(__getKVPV7()?.timers?.setInterval??W.setInterval)(tick,1000);tick();

})),""))();

  globalThis.KVPV_BOT_MANAGER?.register({id:'team-coordinator',role:'team-coordination',owns:['team.status'],
    capacity:1,minIntervalMs:250,handle:()=>{const api=globalThis.KVPV_TEAM_COORDINATOR;
      return api?{ok:true,status:api.status()}:{ok:false,reason:'unavailable'};}});

}
export {getKVPV_TEAM_COORDINATOR} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_TEAM_COORDINATOR(){return globalThis.KVPV_TEAM_COORDINATOR;},
});