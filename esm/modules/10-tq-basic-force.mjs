/* ===== KVPV SRC =====
 * Legacy Tian Quan basic-force path is disabled. It used to force basic-only
 * and Tuyet Hoc off on far-ring maps, overriding the three shared profiles.
 * This file stays only as a no-op compatibility API for callers/manifest.
 * Verified roster reference: [8005,8007,8008,8009,8004,8002,8003,8001,8006].
 */
export function call_KVPV_TQ_BASIC_FORCE_setEnabled(...args){const target=globalThis["KVPV_TQ_BASIC_FORCE"];const fn=globalThis["KVPV_TQ_BASIC_FORCE"]?.["setEnabled"];if(typeof fn!=='function')throw Error("KVPV_TQ_BASIC_FORCE.setEnabled is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TQ_BASIC_FORCE_status(...args){const target=globalThis["KVPV_TQ_BASIC_FORCE"];const fn=globalThis["KVPV_TQ_BASIC_FORCE"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_TQ_BASIC_FORCE.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TQ_BASIC_FORCE_sync(...args){const target=globalThis["KVPV_TQ_BASIC_FORCE"];const fn=globalThis["KVPV_TQ_BASIC_FORCE"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_TQ_BASIC_FORCE.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TQ_BASIC_FORCE_suspend(...args){const target=globalThis["KVPV_TQ_BASIC_FORCE"];const fn=globalThis["KVPV_TQ_BASIC_FORCE"]?.["suspend"];if(typeof fn!=='function')throw Error("KVPV_TQ_BASIC_FORCE.suspend is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TQ_BASIC_FORCE_stop(...args){const target=globalThis["KVPV_TQ_BASIC_FORCE"];const fn=globalThis["KVPV_TQ_BASIC_FORCE"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_TQ_BASIC_FORCE.stop is not available");return Reflect.apply(fn,target,args);}
const DISABLED_REASON='legacy_tq_basic_force_disabled';
function disabledStatus(){return {enabled:false,active:false,animationForced:false,cooldownFalseReturns:0,animationFalseReads:0,animationPatched:0,restores:0,reason:DISABLED_REASON,blocker:'',error:'',autoTimeout:false,serverCooldownModified:false};}
export function initialize(){
  window.KVPV_TQ_BASIC_FORCE=Object.freeze({
    setEnabled(){return disabledStatus();},
    status:disabledStatus,
    sync(){return disabledStatus();},
    suspend(){return disabledStatus();},
    stop(){return disabledStatus();}
  });
}
export {getKVPV_TQ_BASIC_FORCE} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_TQ_BASIC_FORCE(){return globalThis.KVPV_TQ_BASIC_FORCE;}
});
