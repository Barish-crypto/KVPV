/* ===== KVPV SRC =====
 * Tính vòng né khi boss đánh. Không còn luật rời vòng lúc 35% hay chờ hồi đầy 100%.
 * Bắt buộc có Rust/WASM: bossRecoveryRange, bossRecoveryRangeKnown, bossRecoveryRing.
 * Module combat đọc kết quả. File này không tự chọn skill và không tự gửi đòn.
 */

export function call_KVPV_BOSS_RECOVERY_geometry(...args){const target=globalThis["KVPV_BOSS_RECOVERY"];const fn=globalThis["KVPV_BOSS_RECOVERY"]?.["geometry"];if(typeof fn!=='function')throw Error("KVPV_BOSS_RECOVERY.geometry is not available");return Reflect.apply(fn,target,args);}
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
let __esmLocal0;
let __esmLocal1;
export {__esmLocal0 as local_anonymous_5_1_0};
export {__esmLocal1 as local_geometry_1};
export function initialize(){

 
(__captureESMFunction((__esmLocal0=(() => {
  'use strict';
  const W=window,policy=Object.freeze({margin:80,minRing:360,fallbackRange:350});
  // Read the WASM core lazily per call: capturing it at initialize killed
  // the whole module when the core loaded after this installer, and the
  // geometry policy is simple enough to mirror in JS as fallback.
  function geometry(nativeRange) {
    const value=Number(nativeRange);
    const rustCore=W.__KVPV_RUST_CORE;
    if(typeof rustCore?.bossRecoveryRange==='function'&&
       typeof rustCore?.bossRecoveryRangeKnown==='function'&&
       typeof rustCore?.bossRecoveryRing==='function'){
      try{
        const range=rustCore.bossRecoveryRange(value,policy.fallbackRange);
        return {range,known:rustCore.bossRecoveryRangeKnown(value)===1,
          ring:rustCore.bossRecoveryRing(value,policy.fallbackRange,policy.margin,policy.minRing)};
      }catch(_){}
    }
    const known=Number.isFinite(value)&&value>0;
    const range=known?value:policy.fallbackRange;
    return {range,known,ring:known?Math.max(policy.minRing,range+policy.margin):policy.minRing};
  }
__esmLocal1=geometry;

  W.KVPV_BOSS_RECOVERY=Object.freeze({version:'1.0.0',policy,geometry});
})),""))();

}
export {getKVPV_BOSS_RECOVERY} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_BOSS_RECOVERY(){return globalThis.KVPV_BOSS_RECOVERY;},
});
