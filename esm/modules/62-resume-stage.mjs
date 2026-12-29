/* ===== KVPV SRC =====
 * Tiếp tục ải sau khi bị ngắt. Khóa __KVPV_STAGE_RESUME_20261024_USER_V2, mỗi actor một lần.
 * Chỉ gọi KVPV_DAILY.tuVuotStart() khi không halt và đúng actor; quest-first guard đã gỡ.
 * Không mở một ải mới ngoài đường Tự Vượt đang có.
 */
import {getKVPV_DAILY as __getKVPV0,getKVPV_QUEST_PRIORITY as __getKVPV2} from '../api.mjs';
import {call_KVPV_DAILY_tuVuotStart as __callKVPV0} from "./03-daily-core.mjs";
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
let __esmLocal0;
export {__esmLocal0 as local_anonymous_4_1_0};
export function initialize(){

(__captureESMFunction((__esmLocal0=(() => {

'use strict';const W=window,actor=String(W.__KVPV_OWN_ACTOR_ID||'');
const MARKER='__KVPV_STAGE_RESUME_20261024_USER_V2',LEGACY_MARKER='__KVPV_STAGE_RESUME_20261024_USER',OWNER_KEY='stage-resume',OWNER='stage';
const QUEST_FIRST_CLEAR=Object.freeze({allow:true,decision:'clear',reason:'guard_removed'});
function alreadyResumed(){const marker=W[MARKER];return !!marker&&String(marker.actor??'')===actor;}
function dailyStatus(daily){return daily?.tuVuotStatus?.()??null;}
let questFirstReason='',questFirstDeferred=false;
function questFirstGate(){questFirstDeferred=false;questFirstReason='';return QUEST_FIRST_CLEAR;}
function start(){
  const qf=questFirstGate();
  if(!qf.allow)throw Error(qf.reason);
  const ins=W._Ba?._rJ?._O$?.ins;
  if(!actor||actor!==String(ins?.actorId??'')||W.__KVPV_UNIVERSAL_HALTED)throw Error('Stage resume actor is unavailable');
  const daily=__getKVPV0();
  // The marker enforces the documented one-shot-per-actor rule. A repeated
  // dashboard apply used to call tuVuotStart again and fight with Daily Trial.
  if(alreadyResumed()&&daily?.tuVuotCanRun?.()===true)return dailyStatus(daily);
  if(W.KVPV_DESKTOP_CONTROL?.stageAllowed?.()!==true)throw Error('Tự Vượt chưa được bật trong dashboard');
  if(typeof daily?.tuVuotStart!=='function')throw Error('Auto Daily stage API unavailable');
  if(ins?.isDead===true)throw Error('Actor is dead');
  if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0))throw Error('Manual UI is active');
  const scene=W.KVPV?.core?.scene,lease=scene?.statusLite?.()??scene?.status?.();
  if(lease?.owner&&lease.owner!==OWNER)throw Error('Scene lease owner: '+String(lease.owner));
  const ownership=W.KVPV_STAGE_OWNERSHIP;
  if(ownership&&ownership.acquire?.(OWNER_KEY,OWNER,15000)!==true)throw Error('Stage resume ownership is held');
  try{
   const work=__getKVPV2()?._handoff?.()?.work;if(work)work.dailyEnabled=true;
   __callKVPV0();
  }catch(error){
   ownership?.release?.(OWNER_KEY,OWNER);
   throw error;
  }
  const marker={actor,at:Date.now()};W[MARKER]=marker;W[LEGACY_MARKER]=marker;
  return dailyStatus(daily);
}
function stop(){
  // Turning this resume helper off must not lock Tự Vượt for the whole tab:
  // 11-auto-tianquan owns progression while it is on, and the stage guard
  // persisted the old stop in sessionStorage across updates.
  W.KVPV_STAGE_OWNERSHIP?.release?.(OWNER_KEY,OWNER);
  return dailyStatus(__getKVPV0());
}
W.KVPV_STAGE_RESUME_CONTROL=Object.freeze({start,stop,status:()=>({enabled:__getKVPV0()?.config?.enableTuVuot===true,
  questFirstDeferred,questFirstReason:questFirstReason||null,reason:questFirstReason||null,lastReason:questFirstReason||null,
  alreadyResumed:alreadyResumed(),ownership:W.KVPV_STAGE_OWNERSHIP?.status?.()?.holders??[]})});

})),""))();


}
export const api=Object.freeze({
});
