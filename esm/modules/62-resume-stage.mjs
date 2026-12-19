/* ===== KVPV SRC =====
 * Tiếp tục ải sau khi bị ngắt. Khóa __KVPV_STAGE_RESUME_20261024_USER_V2, mỗi actor một lần.
 * Chỉ gọi KVPV_DAILY.tuVuotStart() khi không halt, đúng actor, và EVENT_PRIORITY.hold() không đang giữ chỗ.
 * Không mở một ải mới ngoài đường Tự Vượt đang có. Có sự kiện giữ chỗ thì không resume.
 */
import {getKVPV_DAILY as __getKVPV0,getKVPV_EVENT_PRIORITY as __getKVPV1,getKVPV_QUEST_PRIORITY as __getKVPV2} from '../api.mjs';
import {call_KVPV_DAILY_tuVuotStart as __callKVPV0} from "./04-engine.mjs";
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
let __esmLocal0;
export {__esmLocal0 as local_anonymous_4_1_0};
export function initialize(){

(__captureESMFunction((__esmLocal0=(() => {

'use strict';const W=window,actor=String(W.__KVPV_OWN_ACTOR_ID||'');
const MARKER='__KVPV_STAGE_RESUME_20261024_USER_V2',OWNER_KEY='stage-resume',OWNER='stage';
function owned(){return !!actor&&actor===String(W._Ba?._rJ?._O$?.ins?.actorId??'')&&!W.__KVPV_UNIVERSAL_HALTED;}
function alreadyResumed(){const marker=W[MARKER];return !!marker&&String(marker.actor??'')===actor;}
function stageOwnership(){return W.KVPV_STAGE_OWNERSHIP;}
let questFirstReason='',questFirstDeferred=false,questFirstLogAt=0;
function questFirstGate(){
  let g=null;try{g=W.KVPV_CONTEXT_BRAIN?.farRingGate?.();}catch(_){g=null;}
  if(!g||g.allow!==true||g.decision!=='clear'){
    const out={allow:false,decision:String(g?.decision??'unknown'),
      reason:String(g?.reason||(g?'quest_first_unfinished_quest':'quest_first_gate_unavailable')),
      blocking:g?.blocking??null,deferred:g?.deferred??null,excluded:g?.excluded??null};
    questFirstDeferred=true;questFirstReason=out.reason;
    if(Date.now()-questFirstLogAt>=30000){questFirstLogAt=Date.now();
      console.warn('[KVPV QUEST-FIRST] stage resume deferred:',out.reason);}
    return out;
  }
  questFirstDeferred=false;questFirstReason='';
  return {allow:true,decision:'clear',reason:String(g.reason||'quest_first_clear')};
}
function start(){
  const qf=questFirstGate();
  if(!qf.allow)throw Error(qf.reason);
  if(!owned())throw Error('Stage resume actor is unavailable');
  // The marker enforces the documented one-shot-per-actor rule. A repeated
  // dashboard apply used to call tuVuotStart again and fight with Daily Trial.
  if(alreadyResumed()&&__getKVPV0()?.tuVuotCanRun?.()===true)return __getKVPV0()?.tuVuotStatus?.()??null;
  if(W.KVPV_DESKTOP_CONTROL?.stageAllowed?.()!==true)throw Error('Tự Vượt chưa được bật trong dashboard');
  if(typeof __getKVPV0()?.tuVuotStart!=='function')throw Error('Auto Daily stage API unavailable');
  if(__getKVPV1()?.hold?.())throw Error('A higher-priority event is active');
  if(W._Ba?._rJ?._O$?.ins?.isDead===true)throw Error('Actor is dead');
  if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0))throw Error('Manual UI is active');
  const lease=(W.KVPV?.core?.scene?.statusLite?.()??W.KVPV?.core?.scene?.status?.());
  if(lease?.owner&&lease.owner!==OWNER)throw Error('Scene lease owner: '+String(lease.owner));
  if(stageOwnership()&&stageOwnership().acquire?.(OWNER_KEY,OWNER,15000)!==true)throw Error('Stage resume ownership is held');
  try{
   const work=__getKVPV2()?._handoff?.()?.work;if(work)work.dailyEnabled=true;
   __callKVPV0();
  }catch(error){
   stageOwnership()?.release?.(OWNER_KEY,OWNER);
   throw error;
  }
  const marker={actor,at:Date.now()};W[MARKER]=marker;W.__KVPV_STAGE_RESUME_20261024_USER=marker;
  return __getKVPV0()?.tuVuotStatus?.()??null;
}
function stop(){
  // Turning this resume helper off must not lock Tự Vượt for the whole tab:
  // 11-auto-tianquan owns progression while it is on, and the stage guard
  // persisted the old stop in sessionStorage across updates.
  stageOwnership()?.release?.(OWNER_KEY,OWNER);
  return __getKVPV0()?.tuVuotStatus?.()??null;
}
W.KVPV_STAGE_RESUME_CONTROL=Object.freeze({start,stop,status:()=>({enabled:__getKVPV0()?.config?.enableTuVuot===true,
  questFirstDeferred,questFirstReason:questFirstReason||null,reason:questFirstReason||null,lastReason:questFirstReason||null,
  alreadyResumed:alreadyResumed(),ownership:stageOwnership()?.status?.()?.holders??[]})});

})),""))();


}
export const api=Object.freeze({
});