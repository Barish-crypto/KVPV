/* ===== KVPV SRC =====
 * Tự đưa nhân vật vào thế đánh Thiên Quan.
 * Cấu hình skill gom về kiểu Phù Văn: scan 1 ms, animation basic 99, interleaved 310, burst tắt.
 * Vẫn giữ cổng desktop control và KVPV_TQ_POSITION_ONLY: đứng 310, heal=false.
 * Bộ theo dõi map quyết định lúc thật sự start. Không tự bịa đường vào ải.
 */
import {getKVPV_BOSS_LOG as __getKVPV0,getKVPV_FAR_SCOPE as __getKVPV1,getKVPV_MODE as __getKVPV2,getKVPV_TH300 as __getKVPV3,getKVPV_TH_FAR as __getKVPV4,getKVPV_TQ115 as __getKVPV5,getKVPV_TQ_BASIC_FORCE as __getKVPV6,getKVPV_TQ_POSITION_ONLY as __getKVPV7,getKVPV_TQ_SINGLE_STRONGEST_TH as __getKVPV8,getKVPV_V1 as __getKVPV9} from '../api.mjs';
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
let __esmLocal0;
export {__esmLocal0 as local_anonymous_5_1_0};
export function initialize(){
/* Tian Quan automation is installed only through the local desktop control. */
(__captureESMFunction((__esmLocal0=(() => {
  const W=window;
  W.KVPV_TQ_SINGLE_STRONGEST_TH=false;
  W.KVPV_TQ_POSITION_ONLY=Object.freeze({enabled:false,distance:310,heal:false});
  const control=Object.freeze({
    start(){
      W.KVPV_TQ_POSITION_ONLY=Object.freeze({enabled:true,distance:310,heal:false});
      try{
      const th=__getKVPV3();
      const profile=th?.setTianQuanFiveBasics?.(true,0);
      if(profile?.available===false||profile?.enabled===false)throw Error('Thiên Quan full basic profile unavailable');
      th?.setBasicRotation?.([8005,8007,8008,8009,8004,8002,8003,8001,8006]);
      th?.setBasicOnly?.(false);
      th?.setTianQuanMpackExtras?.(true);
      th?.setTianQuanTuyetHoc?.(true);
      th?.setBasicAnimationSpeed?.(99);
      th?.setScanInterval?.(1);
      th?.setInterleaved?.(true,310);
      th?.setSkillPriority?.('interleaved');
      th?.setBurst?.(false);
        __getKVPV2().armTianQuan();
      }catch(e){__getKVPV9()?.diagnostics?.record?.(e);console?.warn?.('[KVPV V1] Auto Thiên Quan:',String(e));throw e;}
    },
    stop(){
      W.KVPV_TQ_POSITION_ONLY=Object.freeze({enabled:false,distance:310,heal:false});
      const mode=__getKVPV2();
      if(typeof mode?.stop!=='function')throw Error('KVPV_MODE.stop is unavailable');
      return mode.stop('desktop_control_disabled');
    }
  });
  W.KVPV_TQ_AUTO_CONTROL=control;
})),""))();

}
export {getKVPV_TQ_POSITION_ONLY} from '../api.mjs';
export {getKVPV_TQ_SINGLE_STRONGEST_TH} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_TQ_POSITION_ONLY(){return globalThis.KVPV_TQ_POSITION_ONLY;},
  get KVPV_TQ_SINGLE_STRONGEST_TH(){return globalThis.KVPV_TQ_SINGLE_STRONGEST_TH;},
});