/* ===== KVPV SRC =====
 * Nhận thành tựu phó bản liên server khi hàng gốc state 1. KVPV_CROSSSERVER_ACHIEVEMENTS.
 * Model _gg._Z5t, api _gg._Rhn. UI chỉ hiện nút nhận lúc state 1 và gửi đúng id hàng đó.
 * Không vào PvP, không chiếm cứ điểm, không xây tháp.
 */
import {getKVPV_CROSSSERVER_ACHIEVEMENTS as __getKVPV0,getKVPV_ENTRY_POLICY as __getKVPV1,getKVPV_V1 as __getKVPV2} from '../api.mjs';
export function call_KVPV_CROSSSERVER_ACHIEVEMENTS_start(...args){const target=globalThis.KVPV_CROSSSERVER_ACHIEVEMENTS;const fn=target?.start;if(typeof fn!=='function')throw Error("KVPV_CROSSSERVER_ACHIEVEMENTS.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_CROSSSERVER_ACHIEVEMENTS_stop(...args){const target=globalThis.KVPV_CROSSSERVER_ACHIEVEMENTS;const fn=target?.stop;if(typeof fn!=='function')throw Error("KVPV_CROSSSERVER_ACHIEVEMENTS.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_CROSSSERVER_ACHIEVEMENTS_tick(...args){const target=globalThis.KVPV_CROSSSERVER_ACHIEVEMENTS;const fn=target?.tick;if(typeof fn!=='function')throw Error("KVPV_CROSSSERVER_ACHIEVEMENTS.tick is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_CROSSSERVER_ACHIEVEMENTS_status(...args){const target=globalThis.KVPV_CROSSSERVER_ACHIEVEMENTS;const fn=target?.status;if(typeof fn!=='function')throw Error("KVPV_CROSSSERVER_ACHIEVEMENTS.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_CROSSSERVER_ACHIEVEMENTS__handoff(...args){const target=globalThis.KVPV_CROSSSERVER_ACHIEVEMENTS;const fn=target?._handoff;if(typeof fn!=='function')throw Error("KVPV_CROSSSERVER_ACHIEVEMENTS._handoff is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_4_1_0};
export {__esmLocal1 as local_model_1};
export {__esmLocal2 as local_api_2};
export {__esmLocal3 as local_now_3};
export {__esmLocal4 as local_owned_4};
export {__esmLocal5 as local_readyGate_5};
export {__esmLocal6 as local_persist_6};
export {__esmLocal7 as local_restore_7};
export {__esmLocal8 as local_tick_8};
export {__esmLocal9 as local_anonymous_33_33_9};
export {__esmLocal10 as local_start_10};
export {__esmLocal11 as local_stop_11};
export {__esmLocal12 as local_status_12};
export {__esmLocal13 as local_anonymous_62_33_13};
export {__esmLocal14 as local__handoff_14};
export function initialize(){
(__captureESMFunction((__esmLocal0=(() => {
  'use strict';
  const W=window,old=__getKVPV0(),carry=old?._handoff?.();old?.stop?.('reload');
  const actor=String(W.__KVPV_OWN_ACTOR_ID||''),storageKey='KVPV_CROSSSERVER_ACHIEVEMENTS_V1_'+actor;
  const S={enabled:true,timer:null,lastQuery:0,lastClaim:0,claims:new Map(),retryCounts:new Map(),sentAt:[],acked:0,
    reason:'waiting_model',lastError:'',lastRankAt:0,lastRankQuery:0};
  const model=__captureESMFunction((__esmLocal1=(()=>W._Ba?._gg?._Z5t?.inst)),"model");
  const api=__captureESMFunction((__esmLocal2=(()=>W._Ba?._gg?._Rhn?.ins)),"api");
  const now=__captureESMFunction((__esmLocal3=(()=>Date.now())),"now");
  const sentFresh=__captureESMFunction((__esmLocal9=((t,x)=>Number.isFinite(x)&&t-x<60*60*1000)),"");
  const sentRecent=__captureESMFunction((__esmLocal13=((t,x)=>t-x<60*60*1000)),"");
  function owned(){return !!actor&&actor===String(W._Ba?._rJ?._O$?.ins?.actorId??'')&&
    !W.__KVPV_UNIVERSAL_HALTED&&__getKVPV1()?.manual!==true;}
__esmLocal4=owned;

  function readyGate(){return W._Ba?._Xo?._Ko?.instance?.getRpKeyState?.(471)===true;}
__esmLocal5=readyGate;

  function persist(){try{sessionStorage.setItem(storageKey,JSON.stringify({sentAt:S.sentAt,claims:[...S.claims],retryCounts:[...S.retryCounts],lastRankAt:S.lastRankAt,lastRankQuery:S.lastRankQuery,lastQuery:S.lastQuery,acked:S.acked,lastClaim:S.lastClaim}));}catch(_){}}
__esmLocal6=persist;

  function restore(){
    if(carry?.actor===actor){S.sentAt=carry.sentAt||[];S.claims=new Map(carry.claims||[]);S.retryCounts=new Map(carry.retryCounts||[]);S.acked=carry.acked||0;S.lastRankAt=carry.lastRankAt||0;S.lastRankQuery=carry.lastRankQuery||0;S.lastQuery=carry.lastQuery||0;S.lastClaim=carry.lastClaim||0;return;}
    try{const x=JSON.parse(sessionStorage.getItem(storageKey)||'null');
      if(x&&Array.isArray(x.sentAt)&&Array.isArray(x.claims)){S.sentAt=x.sentAt;S.claims=new Map(x.claims);if(Array.isArray(x.retryCounts))S.retryCounts=new Map(x.retryCounts);S.lastRankAt=Number(x.lastRankAt)||0;S.lastRankQuery=Number(x.lastRankQuery)||0;S.lastQuery=Number(x.lastQuery)||0;S.acked=Number(x.acked)||0;S.lastClaim=Number(x.lastClaim)||0;}}
    catch(_){}
  }
__esmLocal7=restore;

  function tick(){
    if(!S.enabled)return;
    if(!owned()){S.reason=actor?'actor_or_manual_guard':'waiting_actor';return;}
    try{
      const t=now(),gg=W._Ba?._gg,m=gg?._Z5t?.inst,r=gg?._Rhn?.ins,rows=m?.crossServerCopyAchievement;
      if(!m||!r){S.reason='waiting_crossserver_model';return;}
      if(t-S.lastQuery>=(Array.isArray(rows)?10*60*1000:60*1000)&&typeof r.GetCrossServerCopyAchievementInfo==='function'){
        S.lastQuery=t;persist();r.GetCrossServerCopyAchievementInfo();
      }
      // Last-season cross-PvP rank reward: native panel claims the
      // selected choice when getLastHasAwd() && !getLastAwdHasGet()
      // (client _oOs); choice t is unlocked only when
      // getActivityCount() > t, so claim the highest unlocked tier
      // (0..2) and skip while count is 0 (panel blocks selection).
      // Query rank data periodically; resend at most every 10 minutes.
      try{
        if(typeof m.getLastHasAwd==='function'&&typeof r.GetCrossPvpLastRankReward==='function'){
          if(m.getLastHasAwd()&&!m.getLastAwdHasGet?.()){
            const count=typeof m.getActivityCount==='function'?Number(m.getActivityCount()):1;
            if(Number.isFinite(count)&&count>0&&t-S.lastRankAt>=10*60*1000){S.lastRankAt=t;persist();r.GetCrossPvpLastRankReward(Math.min(2,count-1));S.reason='last_rank_reward_requested';return;}
          }else if(t-S.lastRankQuery>=10*60*1000&&typeof r.GetCrossPvpLastRank==='function'){
            S.lastRankQuery=t;persist();r.GetCrossPvpLastRank();
          }
        }
      }catch(_){}
      if(!Array.isArray(rows)){S.reason='waiting_achievement_data';return;}
      let sent=S.sentAt;
      for(let i=0;i<sent.length;i++)if(!sentFresh(t,sent[i])){sent=sent.filter(x=>sentFresh(t,x));break;}
      S.sentAt=sent;
      if(sent.length>=12){S.reason='hourly_claim_limit';return;}
      if(t-S.lastClaim<5000){S.reason='claim_cooldown';return;}
      let gate=null;
      for(let i=0;i<rows.length;i++){
        const row=rows[i];
        if(!Array.isArray(row)||row.length<3)continue;
        const id=Number(row[0]),state=Number(row[2]);
        if(!Number.isSafeInteger(id)||id<=0)continue;
        const lock=S.claims.get(id);
        if(state===2&&lock){S.claims.delete(id);S.retryCounts.delete(id);S.acked++;persist();continue;}
        let retry;
        if(lock&&t-Number(lock.at||0)>30000){
          // Native state still 1 after timeout: ACK was lost; allow a
          // bounded retry. Three lost ACKs used to blacklist the row for
          // the whole session even if the server recovered minutes
          // later; defer 30 minutes instead, then try again.
          const prev=S.retryCounts.get(id),tries=(Number(prev?.n??prev)||0)+1;
          retry={n:tries,retryAfter:tries>=3?t+30*60*1000:0};S.retryCounts.set(id,retry);
          S.claims.delete(id);persist();
          if(tries>=3)continue;
        }
        if(state!==1)continue;
        if(retry===undefined)retry=S.retryCounts.get(id);
        if(lock||Number(retry?.retryAfter||0)>t||!(gate??(gate=readyGate())))continue;
        const reward=r.GetCrossServerCopyAchievementReward;
        if(typeof reward!=='function'){S.reason='waiting_native_reward_api';return;}
        const record={status:'waiting_server_ack',at:t};
        S.claims.set(id,record);S.sentAt.push(t);S.lastClaim=t;persist();
        try{const result=reward.call(r,id);
          if(result===false)throw Error('native_reward_api_returned_false');
          S.reason='reward_requested_waiting_ack';
        }catch(e){record.error=String(e?.message||e);S.reason='reward_request_uncertain';
          S.lastError=record.error;persist();}
        return;
      }
      S.reason=(gate??(gate=readyGate()))?'no_ready_achievement':'feature_or_reward_not_open';
    }catch(e){S.lastError=String(e?.message||e);S.reason='error';}
  }
__esmLocal8=tick;

  function start(){if(S.timer!==null)return status();S.enabled=true;
    S.timer=(__getKVPV2()?.timers?.setInterval??W.setInterval)(tick,5000);tick();return status();}
__esmLocal10=start;

  function stop(reason='manual'){S.enabled=false;S.reason=reason;
    if(S.timer!==null)(__getKVPV2()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;}
__esmLocal11=stop;

  function status(){
    const t=now();let sentLastHour=0;
    for(let i=0;i<S.sentAt.length;i++)if(sentRecent(t,S.sentAt[i]))sentLastHour++;
    let m=null,lastRankHasAwd=null,lastRankHasGet=null;
    try{m=model();lastRankHasAwd=m?.getLastHasAwd?.()??null;}catch(_){}
    try{lastRankHasGet=m?.getLastAwdHasGet?.()??null;}catch(_){}
    return {enabled:S.enabled,actor,reason:S.reason,trackedClaims:[...S.claims.entries()],
    sentLastHour,acked:S.acked,
    retryCounts:Object.fromEntries(S.retryCounts),lastError:S.lastError,lastRankAt:S.lastRankAt,lastRankHasAwd:lastRankHasAwd,lastRankHasGet:lastRankHasGet};}
__esmLocal12=status;

  restore();
  W.KVPV_CROSSSERVER_ACHIEVEMENTS=Object.freeze({start,stop,tick,status,
    _handoff:__captureESMFunction((__esmLocal14=(()=>({actor,sentAt:S.sentAt,claims:[...S.claims.entries()],retryCounts:[...S.retryCounts.entries()],acked:S.acked,lastRankAt:S.lastRankAt,lastRankQuery:S.lastRankQuery,lastQuery:S.lastQuery,lastClaim:S.lastClaim}))),"_handoff")});
  start();
})),""))();

}
export {getKVPV_CROSSSERVER_ACHIEVEMENTS} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_CROSSSERVER_ACHIEVEMENTS(){return globalThis.KVPV_CROSSSERVER_ACHIEVEMENTS;},
});