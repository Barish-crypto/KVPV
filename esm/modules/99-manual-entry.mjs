/* ===== KVPV SRC =====
 * Cửa chạy sau khi các handler đã nạp.
 * main() kiểm actor trùng __KVPV_OWN_ACTOR_ID và chưa halt, rồi gọi KVPV_RED_DOT_MODULE.start().
 * Thiếu module chấm đỏ thì reason red_dot_module_unavailable. Không start combat từ file này.
 */
import { getKVPV_RED_DOT_MODULE } from '../api.mjs';

// Hai wrapper dùng chung một đường tra cứu: đọc global một lần duy nhất,
// giữ nguyên this binding và thông báo lỗi của bản generated cũ.
function callEntry(method, args) {
  const target = globalThis.KVPV_MANUAL_ENTRY;
  const fn = target?.[method];
  if (typeof fn !== 'function') throw Error(`KVPV_MANUAL_ENTRY.${method} is not available`);
  return Reflect.apply(fn, target, args);
}
export function call_KVPV_MANUAL_ENTRY_main(...args) { return callEntry('main', args); }
export function call_KVPV_MANUAL_ENTRY_status(...args) { return callEntry('status', args); }

let __esmLocal0;
let __esmLocal1;
let __esmLocal2;
export { __esmLocal0 as local_anonymous_2_1_0 };
export { __esmLocal1 as local_main_1 };
export { __esmLocal2 as local_status_2 };

export function initialize() {
  (__esmLocal0 = () => {
    const W = window;
    let result = { started: false, reason: 'not_started' };

    function main() {
      const actor = String(W._Ba?._rJ?._O$?.ins?.actorId ?? '');
      if (!actor || actor !== String(W.__KVPV_OWN_ACTOR_ID ?? '') || W.__KVPV_UNIVERSAL_HALTED)
        return result = { started: false, reason: 'invalid_actor_or_halted' };
      // Tra module chấm đỏ một lần: kiểm tra và gọi start trên cùng snapshot,
      // thay vì probe qua getter rồi wrapper của 01 tra lại global lần nữa.
      const redDot = getKVPV_RED_DOT_MODULE();
      const start = redDot?.start;
      if (typeof start !== 'function')
        return result = { started: false, reason: 'red_dot_module_unavailable' };
      Reflect.apply(start, redDot, []);
      return result = { started: true, reason: 'red_dot_main_started' };
    }

    function status() {
      return { ...result, mode: 'red-dot-only', at: Date.now() };
    }

    __esmLocal1 = main;
    main();
    __esmLocal2 = status;
    W.KVPV_MANUAL_ENTRY = Object.freeze({ main, status });
  })();
}

export { getKVPV_MANUAL_ENTRY } from '../api.mjs';
export const api = Object.freeze({
  get KVPV_MANUAL_ENTRY() { return globalThis.KVPV_MANUAL_ENTRY; },
});
