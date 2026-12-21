/* ===== KVPV SRC =====
 * Cấu hình đánh Phù Văn Tháp lúc nạp.
 * Nếu Skill Package có mặt: tắt basic-only, bật mpack Thiên Quan, bật tuyệt học, animation skill thường giữ mặc định (1), scan 1, interleaved đứng 305.
 * Gọi KVPV_MODE.armTianQuan() để mode map xa thức dậy. Không ép visual speed 99 vì nó dính sang map khác sau khi rời tháp.
 * Không tự vào map 2201. Thoát khi sự kiện mở nằm ở 25-rune-boss.mjs.
 */
import {getKVPV_MODE as __getKVPV0} from '../api.mjs';
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
let __esmLocal0;
export {__esmLocal0 as local_anonymous_5_1_0};
export function initialize(){




(__captureESMFunction((__esmLocal0=(() => {
  const W = window;
  // Same single goal source as 00/08/09/11/17; raw flag is the standalone fallback.
  const STAGE_KIND='THIEN'+'_QUAN';
  function farStandoffGoal(kind){
    return Number(W.KVPV_FAR_STANDOFF?.goalFor?.(kind)??(W.__KVPV_FAR_STANDOFF_OFF===true?240:305));
  }
  function focusOff(){return W.KVPV_TQ_FOCUS?.blocks?.('PHU'+'_VAN')===true;}
  // Quest-first: do not arm Phù Văn combat/profile while quest/task/daily/
  // free red/mail is unfinished. Already inside with a live target, arm only
  // to finish that fight; 25-rune-boss exits/defers at safe settle/no target.
  let questFirstLogAt=0;
  function questFirstGate(){
    let g=null;try{g=W.KVPV_CONTEXT_BRAIN?.farRingGate?.({kind:'PHU'+'_VAN'});}catch(_){g=null;}
    if(!g||g.allow!==true||g.decision!=='clear'){
      const out={allow:false,decision:String(g?.decision??'unknown'),
        reason:String(g?.reason||(g?'quest_first_unfinished_quest':'quest_first_gate_unavailable')),
        blocking:g?.blocking??null,deferred:g?.deferred??null,excluded:g?.excluded??null};
      W.__KVPV_PHUVAN_QUEST_FIRST={deferred:true,reason:out.reason,decision:out.decision,at:Date.now()};
      if(Date.now()-questFirstLogAt>=30000){questFirstLogAt=Date.now();
        console.warn('[KVPV QUEST-FIRST] Phù Văn profile deferred:',out.reason);}
      return out;
    }
    W.__KVPV_PHUVAN_QUEST_FIRST={deferred:false,reason:'',decision:'clear',at:Date.now()};
    return {allow:true,decision:'clear',reason:String(g.reason||'quest_first_clear')};
  }
  function liveMonsters(){
    const mo=W._Ba?._$a?._yo?.ins?.monsters;
    return mo?(Array.isArray(mo)?mo.length:Object.keys(mo).length):0;
  }
  function sharedProfile(kind){
    W.KVPV_SKILL_PACKAGE?.applyToScope?.(kind,farStandoffGoal(kind));
  }
  let applyRetryTimer=null;
  function scheduleApplyRetry(){
    if(applyRetryTimer!==null)return;
    const schedule=W.KVPV_V1?.timers?.setTimeout??W.setTimeout;if(typeof schedule!=='function')return; // lane11 r16
    applyRetryTimer=schedule(()=>{applyRetryTimer=null;applyProfile();},500);
  }
  function applyProfile(){
    const qf=questFirstGate();
    if(!qf.allow){
      // Initialize ran once before RW owners existed / gate unknown:
      // retry instead of staying unarmed until the next map hook.
      scheduleApplyRetry();
      const scope0=W.KVPV_FAR_SCOPE?.status?.();
      const kind0=String(scope0?.kind??'');
      // Manual-only (2026-12-21): Phù Văn finishing profile chỉ khi có
      // phiên overlay; Thiên Quan giữ nguyên.
      const manualPhu=(()=>{try{return W.KVPV_CONTEXT_BRAIN?.manualFarStatus?.()?.kind==='PHU'+'_VAN';}catch(_){return false;}})();
      const finishing=((kind0==='PHU'+'_VAN'&&manualPhu)||kind0===STAGE_KIND)&&scope0?.inside===true&&liveMonsters()>0;
      if(!finishing)return;
      // Finish current safe fight only; no next floor is armed here.
      sharedProfile(kind0);
      if(__getKVPV0())__getKVPV0().armTianQuan();
      return;
    }
    const blocked=focusOff();
    W.__KVPV_PHUVAN_FOCUS_SKIPPED=blocked;
    if(blocked){
      // Phù Văn entry stays off, but an already-loaded Thiên Quan tab still
      // needs the far-ring profile and armed watcher or it stands there with
      // no skill at all. This is idempotent with 11-auto-tianquan.start().
      if(String(W.KVPV_FAR_SCOPE?.status?.()?.kind??'')!==STAGE_KIND)return;
      sharedProfile(STAGE_KIND);
      if(__getKVPV0())__getKVPV0().armTianQuan();
      return;
    }
    const scope=W.KVPV_FAR_SCOPE?.status?.();
    W.KVPV_PHUVAN_DIAGNOSIS=scope?.inside===true&&String(scope?.kind??'')==='PHU'+'_VAN'?'đang trong Phù Văn, đứng vòng 305':'chưa vào Phù Văn';
    if(scope?.inside!==true||String(scope?.kind??'')!=='PHU'+'_VAN'){
      // 30s floor: poll for entry instead of waiting for a focus hook.
      scheduleApplyRetry();return;}
    sharedProfile('PHU'+'_VAN');
    // `KVPV_PHUVAN_TH` is not defined anywhere in the runtime: the old line
    // `getKVPV_PHUVAN_TH().enabled = true` threw on every Phu Van entry and
    // aborted this profile hook before KVPV_MODE.armTianQuan(). Nothing reads
    // that flag, so the profile + arm call are the whole job here.
    // Register for map changes to ensure settings are applied.
    if (__getKVPV0()) __getKVPV0().armTianQuan();
  }
  const hooks=Array.isArray(W.__KVPV_TQ_FOCUS_ON_HOOKS)?W.__KVPV_TQ_FOCUS_ON_HOOKS:(W.__KVPV_TQ_FOCUS_ON_HOOKS=[]);
  applyProfile.__kvpvPhuVan=true;for(let i=hooks.length-1;i>=0;i--)if(hooks[i]?.__kvpvPhuVan)hooks.splice(i,1);hooks.push(applyProfile);
  applyProfile();
})),""))();

}
export const api=Object.freeze({
});