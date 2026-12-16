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
  function sharedProfile(kind){
    W.KVPV_SKILL_PACKAGE?.applyToScope?.(kind,farStandoffGoal(kind));
  }
  function applyProfile(){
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
    if(scope?.inside!==true||String(scope?.kind??'')!=='PHU'+'_VAN')return;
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