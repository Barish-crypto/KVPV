/* ===== KVPV SRC =====
 * Vỏ tương thích KVPV_FREE_TREASURE: enabled false, reason
 * migrated_to_red_dot_module. Mọi lượt tầm bảo miễn phí đi từ
 * 01-red-dot-module; file này không gọi c_sendXunBao, không tiêu KNB.
 * Stub đóng băng tạo một lần, initialize/hot-reload dùng lại thay vì cấp
 * phát object + 5 closure mới mỗi lần.
 */
import { getKVPV_FREE_TREASURE } from '../api.mjs';

function sync() {}
function busy() {
  return false;
}
function stop() {}
function status() {
  return {
    enabled: false,
    reason: 'migrated_to_red_dot_module',
    pending: null,
    freeOnly: true,
    allowKNB: false,
  };
}
function _handoff() {
  return {
    // Chỉ đọc nhân vật đã khóa, không đổi nhân vật.
    actor: String(globalThis.__KVPV_OWN_ACTOR_ID || ''),
    pending: null,
    sent: [],
    confirmed: 0,
  };
}

const STUB = Object.freeze({ sync, busy, stop, status, _handoff });

export function initialize() {
  // Dừng bản cũ để không còn đường gửi tầm bảo ngoài chấm đỏ.
  getKVPV_FREE_TREASURE()?.stop?.();
  globalThis.KVPV_FREE_TREASURE = STUB;
}

export { getKVPV_FREE_TREASURE };

export const api = Object.freeze({
  get KVPV_FREE_TREASURE() {
    return globalThis.KVPV_FREE_TREASURE;
  },
});

function callLegacy(method, args) {
  const target = globalThis.KVPV_FREE_TREASURE;
  const fn = target?.[method];
  if (typeof fn !== 'function') throw Error(`KVPV_FREE_TREASURE.${method} is not available`);
  return Reflect.apply(fn, target, args);
}

export function call_KVPV_FREE_TREASURE_sync(...args) {
  return callLegacy('sync', args);
}

export function call_KVPV_FREE_TREASURE_busy(...args) {
  return callLegacy('busy', args);
}

export function call_KVPV_FREE_TREASURE_stop(...args) {
  return callLegacy('stop', args);
}

export function call_KVPV_FREE_TREASURE_status(...args) {
  return callLegacy('status', args);
}

export function call_KVPV_FREE_TREASURE__handoff(...args) {
  return callLegacy('_handoff', args);
}

export {
  initialize as local_anonymous_2_1_0,
  call_KVPV_FREE_TREASURE_status as local_status_1,
  call_KVPV_FREE_TREASURE_sync as local_sync_2,
  call_KVPV_FREE_TREASURE_busy as local_busy_3,
  call_KVPV_FREE_TREASURE_stop as local_stop_4,
  call_KVPV_FREE_TREASURE__handoff as local__handoff_5,
};
