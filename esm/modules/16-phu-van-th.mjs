/* ===== KVPV SRC =====
 * Cấu hình đánh Phù Văn Tháp lúc nạp.
 * Nếu TH300 có mặt: tắt basic-only, bật mpack Thiên Quan, bật tuyệt học, animation skill thường giữ mặc định (1), scan 1, interleaved đứng 310.
 * Gọi KVPV_MODE.armTianQuan() để mode map xa thức dậy. Không ép visual speed 99 vì nó dính sang map khác sau khi rời tháp.
 * Việc vào map 2201 và thoát khi sự kiện mở nằm ở 25-rune-boss.js.
 */
import {getKVPV_MODE as __getKVPV0,getKVPV_PHUVAN_TH as __getKVPV1,getKVPV_TH300 as __getKVPV2} from '../api.mjs';
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
let __esmLocal0;
export {__esmLocal0 as local_anonymous_5_1_0};
export function initialize(){




(__captureESMFunction((__esmLocal0=(() => {
  const W = window;
  // Temporary melee/dodge trial: same flag as module 00/08/09/11/17.
  function farStandoffGoal(){return W.__KVPV_FAR_STANDOFF_OFF===true?240:305;}
  function focusOff(){return W.KVPV_TQ_FOCUS?.blocks?.('PHU'+'_VAN')===true;}
  function applyProfile(){
    if(focusOff()){
      W.__KVPV_PHUVAN_FOCUS_SKIPPED=true;
      return;
    }
    W.__KVPV_PHUVAN_FOCUS_SKIPPED=false;
    if (__getKVPV2()) {
      const profile=__getKVPV2().setTianQuanFiveBasics?.(true,0);
      if(profile?.available===false||profile?.enabled===false)throw Error('Phu Van full basic profile unavailable');
      __getKVPV2().setTianQuanMpackExtras?.(true);
      __getKVPV2().setTianQuanTuyetHoc?.(true);
      __getKVPV2().setBasicAnimationSpeed?.(1);
      __getKVPV2().setScanInterval?.(1);
      __getKVPV2().setInterleaved?.(true, farStandoffGoal());
      __getKVPV2().setBurst?.(false);
      W.KVPV_COMBO_POLICY?.configure?.({burst:{enabled:false}});
    }
    if (__getKVPV1()) __getKVPV1().enabled = true;
    // Register for map changes to ensure settings are applied.
    if (__getKVPV0()) __getKVPV0().armTianQuan();
  }
  const hooks=Array.isArray(W.__KVPV_TQ_FOCUS_ON_HOOKS)?W.__KVPV_TQ_FOCUS_ON_HOOKS:(W.__KVPV_TQ_FOCUS_ON_HOOKS=[]);
  hooks.push(applyProfile);
  applyProfile();
})),""))();

}
export const api=Object.freeze({
});