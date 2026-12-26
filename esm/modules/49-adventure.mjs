/* ===== KVPV SRC =====
 * Vỏ Kỳ Ngộ. Nếu KVPV_ADVENTURE đã có thì giữ nguyên (bản thật do
 * 01-red-dot-module gắn, chấm đỏ 141: chỉ workflow danh sách sự kiện đã
 * kiểm, nhận và đi lượt miễn phí, chờ ACK trạng thái sự kiện, không mua).
 * Chưa có thì gắn stub sync/stop rỗng, status enabled:false,
 * reason red_dot_module_unavailable, allowKNB:false — vỏ này không gửi
 * RPC, không timer, không tiêu KNB.
 * Dọn 2026-12-26: bỏ capture-wrapper sinh máy (__captureESMFunction/
 * __captureESMMethod + __esmLocal*), stub đóng băng dựng một lần ở cấp
 * module thay vì cấp phát lại mỗi initialize, status trả object đóng
 * băng dùng chung thay vì object mới mỗi lần poll, call wrapper dùng
 * chung một helper với một lần tra global (trước tra hai lần).
 * Export local_* giữ nguyên tên cho manifest/index.
 */
import { getKVPV_ADVENTURE as __getKVPV0 } from '../api.mjs';

const STATUS = Object.freeze({
  enabled: false,
  reason: 'red_dot_module_unavailable',
  allowKNB: false,
});

function sync() {}
function stop() {}
function status() {
  return STATUS;
}

const STUB = Object.freeze({ sync, stop, status });

export function initialize() {
  if (__getKVPV0()) return;
  globalThis.KVPV_ADVENTURE = STUB;
}

function callAdventure(method, args) {
  const target = globalThis.KVPV_ADVENTURE;
  const fn = target?.[method];
  if (typeof fn !== 'function') throw Error(`KVPV_ADVENTURE.${method} is not available`);
  return Reflect.apply(fn, target, args);
}

export function call_KVPV_ADVENTURE_sync(...args) { return callAdventure('sync', args); }
export function call_KVPV_ADVENTURE_stop(...args) { return callAdventure('stop', args); }
export function call_KVPV_ADVENTURE_status(...args) { return callAdventure('status', args); }

export { getKVPV_ADVENTURE } from '../api.mjs';

export const api = Object.freeze({
  get KVPV_ADVENTURE() { return globalThis.KVPV_ADVENTURE; },
});

export {
  initialize as local_anonymous_1_1_0,
  sync as local_sync_1,
  stop as local_stop_2,
  status as local_status_3,
};
