/* ===== KVPV SRC =====
 * Ma Thần trong Thiên Quan. KVPV_TQ_MA_THAN.
 * Chỉ chạy khi FAR_SCOPE.kind là THIEN_QUAN và TH300 đang chạy.
 * Boss loại 1 đủ điều kiện: actor đúng, đang sở hữu dạng, nộ miễn phí đầy. Gọi Transforming() một lần mỗi lần nạp.
 * Nhường khi người chơi đang thao tác hoặc sự kiện ưu tiên hơn. Không tiêu KNB và không mua nộ.
 * Skill lúc đã biến nằm ở đoạn 13-transform-skills trong 07-skill-system.js.
 */
import {getKVPV_EVENT_PRIORITY as __getKVPV0,getKVPV_ENTRY_POLICY as __getKVPV1,getKVPV_TQ_MA_THAN as __getKVPV2,getKVPV_V1 as __getKVPV3} from '../api.mjs';
export function call_KVPV_TQ_MA_THAN_status(...args){const target=globalThis["KVPV_TQ_MA_THAN"];const fn=globalThis["KVPV_TQ_MA_THAN"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_TQ_MA_THAN.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TQ_MA_THAN_tick(...args){const target=globalThis["KVPV_TQ_MA_THAN"];const fn=globalThis["KVPV_TQ_MA_THAN"]?.["tick"];if(typeof fn!=='function')throw Error("KVPV_TQ_MA_THAN.tick is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TQ_MA_THAN_stop(...args){const target=globalThis["KVPV_TQ_MA_THAN"];const fn=globalThis["KVPV_TQ_MA_THAN"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_TQ_MA_THAN.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TQ_MA_THAN__handoff(...args){const target=globalThis["KVPV_TQ_MA_THAN"];const fn=globalThis["KVPV_TQ_MA_THAN"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_TQ_MA_THAN._handoff is not available");return Reflect.apply(fn,target,args);}
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
let __esmLocal0;
let __esmLocal1;
let __esmLocal2;
let __esmLocal3;
let __esmLocal4;
let __esmLocal5;
export {__esmLocal0 as local_anonymous_2_1_0};
export {__esmLocal1 as local_scope_1};
export {__esmLocal2 as local_tick_2};
export {__esmLocal3 as local_stop_3};
export {__esmLocal4 as local_status_4};
export {__esmLocal5 as local__handoff_5};
export function initialize(){
/* Active combat: trigger owned Ma Than transformation once per free full-rage charge. */
(__captureESMFunction((__esmLocal0=(() => {
    'use strict';
    const W = window, old = __getKVPV2(), carry = old?._handoff?.(); old?.stop?.('reload');
    const actor = String(W.__KVPV_OWN_ACTOR_ID ?? '');
    const modelNow = W._Ba?._s3?._ZJ?.ins;
    const carryLive = carry?.actor === actor && (modelNow?.sendTrans === true || Number(modelNow?.curShowId) > 0);
    const S = { enabled: true, timer: null, lastAt: carry?.actor === actor ? carry.lastAt : 0, pending: carryLive ? carry.pending : null, lastStrength: carry?.actor === actor ? carry.lastStrength : null, requests: carry?.actor === actor ? carry.requests : 0, reason: 'armed', lastError: '' };
    function scope() {
        return String(W._Ba?._rJ?._O$?.ins?.actorId ?? '') !== '' && W.__KVPV_UNIVERSAL_HALTED !== true;
    }
__esmLocal1=scope;

    function moving(role) { return W._d?._Yct?._uft?.isFlying === true || role?.getComponent?.(W._d?._Yct?._oft)?.running?.() === true; }
    function tick() {
        if (!S.enabled) return;
        try {
            if (!scope()) { S.reason = 'actor_mismatch'; return; }
            if (__getKVPV1()?.manual === true) { S.reason = 'manual_combat'; return; }
            if (__getKVPV0()?.hold?.() === true) { S.reason = 'event_priority'; return; }
            const m = W._Ba?._s3?._ZJ?.ins, need = Number(W._ft?._gY?.ins?.getCfgById?.(92001)?.[2]?.[0]), energy = Number(m?.curStrength);
            S.lastStrength = energy;
            if (m?.isTransforming?.() === true || Number(m?.curShowId) > 0) { S.pending = null; S.reason = 'native_form_active'; return; }
            if (!Number.isFinite(need) || need <= 0 || !Number.isFinite(energy)) { S.reason = 'native_strength_unavailable'; return; }
            if (energy < need) { S.pending = null; S.reason = 'charging_rage'; return; }
            if (m?.sendTrans === true) { S.reason = 'awaiting_native_ack_no_retry'; return; }
            if (S.lastAt && Date.now() - S.lastAt < 400) { S.reason = 'native_transform_requested'; return; }
            S.pending = null;
            if (W._Ba?._rJ?._O$?.ins?.isDead === true) { S.reason = 'dead'; return; }
            const role = W._C?._Ba?.instance?.getRole?.(Number(W._Ba?._rJ?._O$?.ins?.actorId));
            if (moving(role)) { S.reason = 'waiting_native_movement'; return; }
            // Same native combat gates as 13-transform-skills: never transform with
            // no valid target, out of range, or while the native cooldown is active.
            const combat = role?.getComponent?.(W._d?._Yct?._Het);
            if (combat?.isValidTarget?.() !== true) { S.reason = 'waiting_valid_target'; return; }
            if (combat?.isValidRange?.() !== true) { S.reason = 'waiting_valid_range'; return; }
            if (combat?.isCooldown?.() !== false) { S.reason = 'native_cooldown'; return; }
            const rpc = W._Ba?._s3?._Kyt?.ins; if (typeof rpc?.Transforming !== 'function') { S.reason = 'native_rpc_unavailable'; return; }
            rpc.Transforming();
            if (m?.sendTrans === true) { S.requests++; S.lastAt = Date.now(); S.pending = { at: S.lastAt, strength: energy, sent: true }; S.reason = 'native_transform_requested'; }
            else S.reason = 'native_locally_blocked_retry';
        } catch (e) { S.lastError = String(e?.message ?? e); S.reason = 'native_error_no_retry'; }
    }
__esmLocal2=tick;

    function stop(reason = 'manual') {
        S.enabled = false;
        if (S.timer != null) W.clearInterval(S.timer);
        S.timer = null;
        try { W._Sa?.notify?.off?.(5827, S, tick); } catch (_) {}
        S.reason = reason;
    }
__esmLocal3=stop;

    function status() {
        const m = W._Ba?._s3?._ZJ?.ins, need = Number(W._ft?._gY?.ins?.getCfgById?.(92001)?.[2]?.[0]), energy = Number(m?.curStrength);
        return { enabled: S.enabled, scope: scope(), energy, need, full: Number.isFinite(energy) && Number.isFinite(need) && energy >= need, transforming: m?.isTransforming?.() === true, reason: S.reason, requests: S.requests, pending: S.pending, lastError: S.lastError, allowKNB: false };
    }
__esmLocal4=status;

    W.KVPV_TQ_MA_THAN = Object.freeze({ status, tick, stop, _handoff: __captureESMFunction((__esmLocal5=(() => ({ actor, lastAt: S.lastAt, pending: S.pending, lastStrength: S.lastStrength, requests: S.requests }))),"_handoff") });
    S.timer = W.setInterval(tick, 100);
    try { W._Sa?.notify?.on?.(5827, S, tick); } catch (_) {}
    tick();
})),""))();
}
export {getKVPV_TQ_MA_THAN} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_TQ_MA_THAN(){return globalThis.KVPV_TQ_MA_THAN;},
});