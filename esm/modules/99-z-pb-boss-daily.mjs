/* ===== KVPV SRC =====
 * Profile boss phó bản hằng ngày đã nghỉ. KVPV_PB_BOSS_DAILY.
 * status enabled false, reason red-dot-only. Chấm đỏ là nơi chọn việc tự động.
 * File không xếp job và không vào phó bản.
 */

export function call_KVPV_PB_BOSS_DAILY_status(...args){
  const target=globalThis.KVPV_PB_BOSS_DAILY;
  const fn=target?.status;
  if(typeof fn!=='function')throw Error("KVPV_PB_BOSS_DAILY.status is not available");
  return fn.apply(target,args);
}
let __esmLocal0;
let __esmLocal1;
export {__esmLocal0 as local_anonymous_2_1_0};
export {__esmLocal1 as local_status_1};
export function initialize(){
  (__esmLocal0=(0,() => { // (0,...) giữ fn.name "" như bản cũ, không suy tên từ biến
    'use strict';
    window.KVPV_PB_BOSS_DAILY=Object.freeze({
      status(){return {enabled:false,reason:'red-dot-only; legacy daily profile disabled',allowKNB:false};}
    });
    __esmLocal1=window.KVPV_PB_BOSS_DAILY.status;
  }))();
}
export {getKVPV_PB_BOSS_DAILY} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_PB_BOSS_DAILY(){return globalThis.KVPV_PB_BOSS_DAILY;},
});
