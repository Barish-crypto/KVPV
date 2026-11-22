/* ===== KVPV SRC =====
 * Cấm tiêu KNB.
 * window.KVPV_SPENDING_POLICY.allowKNB = false.
 * Không còn ngoại lệ cổ vũ KNB. Quét trả phí và mọi đường mua khác vẫn tắt. Module tiêu tiền phải đọc policy này trước khi gửi.
 */
import {getKVPV_SPENDING_POLICY as __getKVPV0} from '../api.mjs';
export function call_KVPV_SPENDING_POLICY_canDailyInspireKNB(...args){const target=globalThis["KVPV_SPENDING_POLICY"];const fn=globalThis["KVPV_SPENDING_POLICY"]?.["canDailyInspireKNB"];if(typeof fn!=='function')throw Error("KVPV_SPENDING_POLICY.canDailyInspireKNB is not available");return Reflect.apply(fn,target,args);}
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
let __esmLocal0;
let __esmLocal1;
export {__esmLocal0 as local_anonymous_5_1_0};
export {__esmLocal1 as local_canDailyInspireKNB_1};
export function initialize(){

/* General KNB spending stays disabled. Paid sweeps and KNB inspiration stay off. */

(__captureESMFunction((__esmLocal0=(() => {

  const inspireMaps=Object.freeze([]);

  // Policy dùng chung. Module tiêu tiền phải đọc object này trước khi gửi.
  window.KVPV_SPENDING_POLICY=Object.freeze({allowKNB:false,

    dailyInspireKNBMaps:inspireMaps,

    canDailyInspireKNB:__captureESMFunction((__esmLocal1=(map=>inspireMaps.includes(Number(map)))),"canDailyInspireKNB"),

    reason:'No KNB spending. Paid dungeon sweeps and KNB inspiration are off.'});

})),""))();


}
export {getKVPV_SPENDING_POLICY} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_SPENDING_POLICY(){return globalThis.KVPV_SPENDING_POLICY;},
});