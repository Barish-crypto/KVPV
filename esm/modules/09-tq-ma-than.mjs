/* ===== KVPV SRC =====
 * Ma Thần — biến thân bằng nộ miễn phí. KVPV_TQ_MA_THAN.
 * Chạy trên MỌI map: chỉ cần đúng nhân vật đang điều khiển và chưa bị halt toàn cục.
 * Boss loại 1 đủ điều kiện: actor đúng, đang sở hữu dạng, nộ miễn phí đầy. Gọi Transforming() một lần mỗi lần nạp.
 * Nhường khi người chơi đang thao tác hoặc sự kiện ưu tiên hơn. Không tiêu KNB và không mua nộ.
 * Skill lúc đã biến nằm ở đoạn 13-transform-skills trong 07-skill-system.js.
 */
import {getKVPV_EVENT_PRIORITY as __getKVPV0,getKVPV_ENTRY_POLICY as __getKVPV1,getKVPV_TQ_MA_THAN as __getKVPV2} from '../api.mjs';
export function call_KVPV_TQ_MA_THAN_status(...args){const target=globalThis["KVPV_TQ_MA_THAN"];const fn=globalThis["KVPV_TQ_MA_THAN"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_TQ_MA_THAN.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TQ_MA_THAN_start(...args){const target=globalThis["KVPV_TQ_MA_THAN"];const fn=globalThis["KVPV_TQ_MA_THAN"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_TQ_MA_THAN.start is not available");return Reflect.apply(fn,target,args);}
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
    const S = { enabled: true, timer: null, lastAt: carry?.actor === actor ? carry.lastAt : 0, pending: carryLive ? carry.pending : null, lastStrength: carry?.actor === actor ? carry.lastStrength : null, requests: carry?.actor === actor ? carry.requests : 0, ackTimeouts: carry?.actor === actor ? Number(carry.ackTimeouts) || 0 : 0, reason: 'armed', lastError: '',
      reasonSince: Date.now(), sendSince: 0, moveSince: 0, retryAt: 0, staleResets: 0, strengthKnown: false };
    // Every wait below is bounded. A native flag that never clears must degrade
    // into a retry, never into a permanent "đơ".
    const ACK_MS = 6000, STALE_MS = 20000, MOVE_WAIT_MS = 1500, LOCAL_RETRY_MS = 600;
    function say(reason) { if (S.reason !== reason) { S.reason = reason; S.reasonSince = Date.now(); } }
    function backoff() { return Math.min(30000, 5000 * Math.max(1, S.ackTimeouts)); }
    function scope() {
        // Own actor only: any non-empty live actor used to pass, so a relogin
        // to another character (halt not yet latched) could Transforming()
        // on a character that is not ours. actor==='' is the init race where
        // the own id was not published yet; keep that path armed.
        const live = String(W._Ba?._rJ?._O$?.ins?.actorId ?? '');
        return live !== '' && (actor === '' || live === actor) && W.__KVPV_UNIVERSAL_HALTED !== true;
    }
__esmLocal1=scope;

    function flying() { return W._d?._Yct?._uft?.isFlying === true; }
    function moveRunning(role) { return role?.getComponent?.(W._d?._Yct?._oft)?.running?.() === true; }
    function tick() {
        if (!S.enabled) return;
        try {
            if (!scope()) { say('actor_mismatch'); return; }
            if (__getKVPV1()?.manual === true) { say('manual_combat'); return; }
            if (__getKVPV0()?.hold?.()) { say('event_priority'); return; }
            const now = Date.now();
            if (now < Number(W.__KVPV_USER_UI_UNTIL || 0)) { say('user_ui'); return; }
            const m = W._Ba?._s3?._ZJ?.ins, need = Number(W._ft?._gY?.ins?.getCfgById?.(92001)?.[2]?.[0]), energy = Number(m?.curStrength);
            S.lastStrength = energy;
            S.strengthKnown = Number.isFinite(need) && need > 0 && Number.isFinite(energy);
            if (m?.isTransforming?.() === true || Number(m?.curShowId) > 0) {
                S.pending = null; S.ackTimeouts = 0; S.sendSince = 0; S.retryAt = 0; S.moveSince = 0;
                say('native_form_active'); return;
            }
            // The transformation model is the only hard requirement. The free-rage
            // is missing the old guard dead-ended at `native_strength_unavailable`
            // forever, which is exactly why Ma Thần never fired on other maps.
            // With an unknown threshold the native button decides — every combat
            // gate below still applies and the client rejects a premature call on
            // its own. A *known* threshold still holds while the rage charges.
            if (!m) { say('native_strength_unavailable'); return; }
            if (S.strengthKnown && energy < need) {
                // A consumed charge is a fresh start: clear every latch so the
                // next full rage is not paying for the previous cycle's timeout.
                S.pending = null; S.ackTimeouts = 0; S.sendSince = 0; S.retryAt = 0;
                say('charging_rage'); return;
            }
            if (m?.sendTrans === true) {
                if (!S.sendSince) S.sendSince = now;
                const held = now - S.sendSince;
                if (held >= STALE_MS) {
                    // sendTrans has been stuck far longer than any real ACK while
                    // no form is active. Treat the flag as stale and try one real
                    // request instead of waiting on it forever. The retry budget is
                    // cleared so an old ACK backoff cannot block this escape hatch.
                    S.staleResets++; S.sendSince = 0; S.pending = null; S.retryAt = 0;
                    say('native_flag_stale_retry');
                } else {
                    if (!S.pending?.sent) S.pending = { at: now, strength: energy, sent: true };
                    if (now - Number(S.pending.at || 0) > ACK_MS) {
                        S.ackTimeouts++; S.pending = null;
                        S.retryAt = now + backoff();
                        say('native_ack_timeout_retry_after_backoff'); return;
                    }
                    say('awaiting_native_ack'); return;
                }
            } else { S.sendSince = 0; S.pending = null; }
            if (S.retryAt && now < S.retryAt) { say('retry_backoff'); return; }
            if (S.lastAt && now - S.lastAt < 400) { say('native_transform_requested'); return; }
            if (W._Ba?._rJ?._O$?.ins?.isDead === true) { say('dead'); return; }
            const role = W._C?._Ba?.instance?.getRole?.(Number(W._Ba?._rJ?._O$?.ins?.actorId));
            if (flying()) { say('waiting_native_movement'); return; }
            if (moveRunning(role)) {
                if (!S.moveSince) S.moveSince = now;
                // A continuous orbit keeps the native mover busy on every frame.
                // Waiting for a still window would stall the charge forever, so
                // wait only briefly and then let the native call decide: sendTrans
                // tells us whether the client accepted it.
                if (now - S.moveSince < MOVE_WAIT_MS) { say('waiting_native_movement'); return; }
                say('moving_but_attempting');
            } else S.moveSince = 0;
            // Same native combat gates as 13-transform-skills: never transform with
            // no valid target, out of range, or while the native cooldown is active.
            const combat = role?.getComponent?.(W._d?._Yct?._Het);
            if (Number(combat?.target?.property?.get?.('type')) !== 1) { say('waiting_type1_boss'); return; }
            if (combat?.isValidTarget?.() !== true) { say('waiting_valid_target'); return; }
            if (combat?.isValidRange?.() !== true) { say('waiting_valid_range'); return; }
            if (combat?.isCooldown?.() !== false) { say('native_cooldown'); return; }
            const rpc = W._Ba?._s3?._Kyt?.ins; if (typeof rpc?.Transforming !== 'function') { say('native_rpc_unavailable'); return; }
            rpc.Transforming();
            if (m?.sendTrans === true) { S.requests++; S.lastAt = now; S.sendSince = now; S.pending = { at: now, strength: energy, sent: true }; say(S.strengthKnown ? 'native_transform_requested' : 'native_transform_requested_unknown_strength'); }
            else { S.retryAt = now + LOCAL_RETRY_MS; say('native_locally_blocked_retry'); }
        } catch (e) {
            // Bounded retry, not a 100ms throw loop: a persistently throwing
            // native call must back off like every other wait in this module.
            S.lastError = String(e?.message ?? e);
            S.retryAt = Date.now() + LOCAL_RETRY_MS;
            say('native_error_retry');
        }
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

    // Re-arm hook for KVPV_SKILL_PACKAGE.apply(). Idempotent, and deliberately
    // does not call Transforming(): every rage/target/cooldown gate still lives
    // in tick(), so a package apply can never fire a transform by itself.
    function start() {
        if (S.enabled === true) return status();
        S.enabled = true;
        if (S.timer == null) S.timer = (W.KVPV_V1?.timers?.setInterval??W.setInterval)(tick, 100);
        try { W._Sa?.notify?.on?.(5827, S, tick); } catch (_) {}
        return status();
    }

    // One Vietnamese sentence per gate, so a status paste answers "vì sao chưa
    // dùng được" without decoding English keys. Keep this list in sync with say().
    const MA_THAN_DIAGNOSIS = Object.freeze({
        armed: 'đã bật, chờ nộ đầy',
        actor_mismatch: 'chưa nhận đúng nhân vật đang điều khiển',
        manual_combat: 'bạn đang bật vào map thủ công nên nhường',
        event_priority: 'sự kiện ưu tiên cao hơn đang giữ lượt',
        user_ui: 'bạn đang mở UI trong game nên tạm nhường',
        native_form_active: 'đang ở dạng Ma Thần rồi',
        native_strength_unavailable: 'client không có model biến thân Ma Thần (_Ba._s3._ZJ.ins)',
        charging_rage: 'nộ chưa đầy, đang tích',
        awaiting_native_ack: 'đã gửi lệnh biến thân, đang chờ client xác nhận',
        native_ack_timeout_retry_after_backoff: 'client không xác nhận, sẽ gửi lại sau giãn cách',
        retry_backoff: 'đang trong thời gian chờ trước khi gửi lại',
        native_transform_requested: 'vừa gửi lệnh biến thân',
        native_transform_requested_unknown_strength: 'map này không có ngưỡng nộ (cfg 92001), đã gửi lệnh biến thân để nút gốc tự quyết',
        dead: 'nhân vật đã chết',
        waiting_native_movement: 'đang bay/đang chạy, chờ một nhịp',
        moving_but_attempting: 'đang chạy nhưng vẫn thử biến thân',
        waiting_type1_boss: 'chưa chọn boss (cần mục tiêu loại 1)',
        waiting_valid_target: 'mục tiêu không hợp lệ',
        waiting_valid_range: 'mục tiêu ngoài tầm đánh',
        native_cooldown: 'client đang trong hồi chiêu nên chưa cho biến thân',
        native_rpc_unavailable: 'không tìm thấy hàm Transforming của client',
        native_locally_blocked_retry: 'client từ chối tại chỗ, sẽ thử lại',
        native_error_retry: 'lỗi khi gọi client, sẽ thử lại sau giãn cách',
        native_flag_stale_retry: 'cờ sendTrans của client bị kẹt, đã gỡ và gửi lệnh thật'
    });
    function diagnosis() {
        const text = MA_THAN_DIAGNOSIS[S.reason];
        if (text) return text;
        return 'đang chờ: ' + S.reason;
    }
    function status() {
        const m = W._Ba?._s3?._ZJ?.ins, need = Number(W._ft?._gY?.ins?.getCfgById?.(92001)?.[2]?.[0]), energy = Number(m?.curStrength);
        return { enabled: S.enabled, scope: scope(), energy, need, strengthKnown: S.strengthKnown, full: S.strengthKnown && energy >= need, transforming: m?.isTransforming?.() === true, reason: S.reason, diagnosis: diagnosis(), reasonMs: Date.now() - Number(S.reasonSince || Date.now()), requests: S.requests, pending: S.pending, ackTimeouts: S.ackTimeouts, staleResets: S.staleResets, retryInMs: Math.max(0, Number(S.retryAt || 0) - Date.now()), modelFound: !!m, rpcFound: typeof W._Ba?._s3?._Kyt?.ins?.Transforming === 'function', lastError: S.lastError, allowKNB: false };
    }
__esmLocal4=status;

    // Lite probe for 13-transform-skills' 100ms activate(): only the two
    // fields it reads, without building the full status/diagnosis object.
    function statusLite() { return { enabled: S.enabled, scope: scope() }; }
    W.KVPV_TQ_MA_THAN = Object.freeze({ status, statusLite, tick, start, stop, _handoff: __captureESMFunction((__esmLocal5=(() => ({ actor, lastAt: S.lastAt, pending: S.pending, lastStrength: S.lastStrength, requests: S.requests, ackTimeouts: S.ackTimeouts }))),"_handoff") });
    S.timer = (W.KVPV_V1?.timers?.setInterval??W.setInterval)(tick, 100);
    try { W._Sa?.notify?.on?.(5827, S, tick); } catch (_) {}
    tick();
})),""))();
}
export {getKVPV_TQ_MA_THAN} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_TQ_MA_THAN(){return globalThis.KVPV_TQ_MA_THAN;},
});