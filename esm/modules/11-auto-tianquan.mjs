/* ===== KVPV SRC =====
 * Tự đưa nhân vật vào thế đánh Thiên Quan.
 * Cấu hình skill gom về kiểu Phù Văn: scan 1 ms, animation basic 99, interleaved 310, burst tắt.
 * Vẫn giữ cổng desktop control và KVPV_TQ_POSITION_ONLY: đứng 310, heal=false.
 * Bộ theo dõi map quyết định lúc thật sự start. Không tự bịa đường vào ải.
 */
import {getKVPV_MODE as __getKVPV2,getKVPV_TH300 as __getKVPV3,getKVPV_V1 as __getKVPV9} from '../api.mjs';
export function call_KVPV_TQ_AUTO_CONTROL_start(...args){const target=globalThis["KVPV_TQ_AUTO_CONTROL"];const fn=globalThis["KVPV_TQ_AUTO_CONTROL"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_TQ_AUTO_CONTROL.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TQ_AUTO_CONTROL_stop(...args){const target=globalThis["KVPV_TQ_AUTO_CONTROL"];const fn=globalThis["KVPV_TQ_AUTO_CONTROL"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_TQ_AUTO_CONTROL.stop is not available");return Reflect.apply(fn,target,args);}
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
  const STAGE_KIND='THIEN'+'_QUAN';
  let requested=false;
  const control=Object.freeze({
    start(){
      requested=true;
      W.KVPV_TQ_POSITION_ONLY=Object.freeze({enabled:true,distance:310,heal:false});
      try{
      const th=__getKVPV3();
      const profile=th?.setTianQuanFiveBasics?.(true,0);
      if(profile?.available===false||profile?.enabled===false)throw Error('Thiên Quan full basic profile unavailable');
      th?.setTianQuanMpackExtras?.(true);
      // Trừ Tiên accepts only catalog basics; forcing Tuyệt Học there makes
      // the server reject casts. Keep the rest of the far-map profile intact.
      if(String(W.KVPV_FAR_SCOPE?.status?.()?.kind??'')==='TRU_TIEN'){
        th?.setTuyetHocPriority?.(false);
        th?.setTianQuanTuyetHoc?.(false);
      }else{
        th?.setTianQuanTuyetHoc?.(true);
        th?.setTuyetHocPriority?.(true,1);
      }
      th?.setTianQuanTuyetHocVisualSpeed?.(1);
      th?.setTianQuanBasicVisualSpeed?.(1);
      th?.setBasicAnimationSpeed?.(1);
      th?.setScanInterval?.(1);
      th?.setInterleaved?.(true,310);
      th?.setBurst?.(false);
        __getKVPV2().armTianQuan();
      }catch(e){__getKVPV9()?.diagnostics?.record?.(e);console?.warn?.('[KVPV V1] Auto Thiên Quan:',String(e));throw e;}
    },
    stop(){
      requested=false;
      W.KVPV_TQ_POSITION_ONLY=Object.freeze({enabled:false,distance:310,heal:false});
      const mode=__getKVPV2();
      if(typeof mode?.stop!=='function')throw Error('KVPV_MODE.stop is unavailable');
      return mode.stop('desktop_control_disabled');
    }
  });
  // A scheduled event calls KVPV_MODE.stop(), which clears the map watcher and
  // leaves the ring idle forever after the event ends. Re-arm only that case:
  // manual stops and desktop-control disable must stay disabled.
  function rearmAfterEventYield(){
    try{
      if(!requested||W.__KVPV_UNIVERSAL_HALTED)return;
      const scope=W.KVPV_FAR_SCOPE?.status?.();
      if(scope?.kind!==STAGE_KIND||scope?.inside!==true)return;
      if(W._Ba?._rJ?._O$?.ins?.isDead===true||Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0))return;
      const mode=__getKVPV2()?.status?.(false);
      if(!mode||String(mode.mode??'OFF')!=='OFF'||mode.pendingTianQuanMode||mode.autoMaintain)return;
      const history=Array.isArray(mode.history)?mode.history:[];
      const lastStop=[...history].reverse().find(entry=>entry?.event==='STOP');
      if(!/^yield_to_scheduled_event_/.test(String(lastStop?.detail??'')))return;
      if(W.KVPV_EVENT_PRIORITY?.hold?.())return;
      control.start();
    }catch(e){__getKVPV9()?.diagnostics?.record?.(e);}
  }
  const schedule=W.KVPV_V1?.timers?.setInterval??W.setInterval;
  if(typeof schedule==='function')schedule(rearmAfterEventYield,1000);
  W.KVPV_TQ_AUTO_CONTROL=control;
})),""))();

}
export {getKVPV_TQ_AUTO_CONTROL,getKVPV_TQ_POSITION_ONLY} from '../api.mjs';
export {getKVPV_TQ_SINGLE_STRONGEST_TH} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_TQ_AUTO_CONTROL(){return globalThis.KVPV_TQ_AUTO_CONTROL;},
  get KVPV_TQ_POSITION_ONLY(){return globalThis.KVPV_TQ_POSITION_ONLY;},
  get KVPV_TQ_SINGLE_STRONGEST_TH(){return globalThis.KVPV_TQ_SINGLE_STRONGEST_TH;},
});