/* ===== KVPV SRC =====
 * Tính vòng né khi boss đánh. Không còn luật rời vòng lúc 35% hay chờ hồi đầy 100%.
 * Ưu tiên Rust/WASM (bossRecoveryRange/Known/Ring), đọc lười mỗi lần gọi vì
 * core có thể nạp sau module này; thiếu core hoặc core lỗi thì mirror JS đỡ,
 * không ném lỗi vào caller. Module combat đọc kết quả; file này không tự
 * chọn skill và không tự gửi đòn.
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
  const W=window;
  const policy=Object.freeze({margin:80,minRing:360,fallbackRange:350});
  const {margin,minRing,fallbackRange}=policy;

  function geometry(nativeRange) {
    const value=Number(nativeRange);
    const rustCore=W.__KVPV_RUST_CORE;
    if(typeof rustCore?.bossRecoveryRange==='function'&&
       typeof rustCore?.bossRecoveryRangeKnown==='function'&&
       typeof rustCore?.bossRecoveryRing==='function'){
      try{
        return {
          range:rustCore.bossRecoveryRange(value,fallbackRange),
          known:rustCore.bossRecoveryRangeKnown(value)===1,
          ring:rustCore.bossRecoveryRing(value,fallbackRange,margin,minRing),
        };
      }catch(_){/* fall through to the JS mirror below */}
    }
    const known=Number.isFinite(value)&&value>0;
    const range=known?value:fallbackRange;
    return {range,known,ring:known?Math.max(minRing,range+margin):minRing};
  }
  __esmLocal1=geometry;

  W.KVPV_BOSS_RECOVERY=Object.freeze({version:'1.0.0',policy,geometry});
})),""))();
}
export {getKVPV_BOSS_RECOVERY} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_BOSS_RECOVERY(){return globalThis.KVPV_BOSS_RECOVERY;},
});
