/* ===== KVPV SRC =====
 * Legacy TH300 SCAN restore path is disabled. The three far-ring profiles
 * (11-auto-tianquan, 16-phu-van-th, 17-linh-lung-th) now own the shared skill config.
 * This file stays only as a no-op compatibility API for callers/manifest.
 * Verified roster reference: [8005,8007,8008,8009,8004,8002,8003,8001,8006].
 */
export function call_KVPV_TH300_RESTORE_activate(...args){const target=globalThis["KVPV_TH300_RESTORE"];const fn=globalThis["KVPV_TH300_RESTORE"]?.["activate"];if(typeof fn!=='function')throw Error("KVPV_TH300_RESTORE.activate is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TH300_RESTORE_status(...args){const target=globalThis["KVPV_TH300_RESTORE"];const fn=globalThis["KVPV_TH300_RESTORE"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_TH300_RESTORE.status is not available");return Reflect.apply(fn,target,args);}
const DISABLED_REASON='legacy_th300_scan_disabled';
function disabledStatus(){return {ready:false,reason:DISABLED_REASON,mode:null,th:null,newEngine:null};}
export function initialize(){
  window.KVPV_TH300_RESTORE=Object.freeze({
    activate(){return disabledStatus();},
    status:disabledStatus
  });
}
export {getKVPV_TH300_RESTORE} from '../api.mjs';
export {getKVPV_TQ_POSITION_ONLY} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_TH300_RESTORE(){return globalThis.KVPV_TH300_RESTORE;},
  get KVPV_TQ_POSITION_ONLY(){return globalThis.KVPV_TQ_POSITION_ONLY;}
});
