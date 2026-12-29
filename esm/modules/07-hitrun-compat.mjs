/* ===== KVPV SRC =====
 * Lớp tương thích HitRun cho bộ đánh xa còn gọi lệnh cũ: facade no-op khi
 * engine thật (04-engine) chưa nạp, để 09-modes không crash. Stub không tự
 * đánh, không RPC, không timer; chỉ một native Skill Package sender được
 * chạy, wrapper cũ giữ mỏng để tránh gửi trùng/lệch cooldown.
 * initialize() return ngay nếu KVPV_HITRUN1 và KVPV_HITRUN_AUTO đã có;
 * thiếu cái nào gắn stub cái đó (object đóng băng dùng chung, không cấp
 * phát lại mỗi lần init/hot-reload).
 * Watch: phase luôn 'FIGHT' nên gate đọc phase sẽ thấy "đang đánh" dù stub
 * không gửi skill nào. Trap: stub KHÔNG có bossId — guard stale boss ở
 * 09-modes chỉ có tác dụng sau khi 04-engine thay stub bằng HitRun thật.
 * Debug: KVPV_HITRUN1.status(false) -> running, reason, compatibility:true;
 * KVPV_HITRUN_AUTO.status() -> enabled, timerActive.
 */
import { getKVPV_HITRUN1 as getLegacyHitrun1, getKVPV_HITRUN_AUTO as getLegacyHitrunAuto } from '../api.mjs';

let actor = '';
let enabled = false;
let running = false;
let reason = 'off';

export function initialize() {
  const hitrun1 = getLegacyHitrun1();
  const hitrunAuto = getLegacyHitrunAuto();
  if (hitrun1 && hitrunAuto) return;

  actor = String(globalThis.__KVPV_OWN_ACTOR_ID ?? '');
  enabled = false;
  running = false;
  reason = 'off';

  if (!hitrun1) globalThis.KVPV_HITRUN1 = HITRUN1_STUB;
  if (!hitrunAuto) globalThis.KVPV_HITRUN_AUTO = HITRUN_AUTO_STUB;
}

function ownActor() {
  if (!actor || globalThis.__KVPV_UNIVERSAL_HALTED) return false;
  const id = globalThis._Ba?._rJ?._O$?.ins?.actorId;
  return (typeof id === 'string' ? id : String(id ?? '')) === actor;
}

function status() {
  return {
    enabled,
    running,
    phase: 'FIGHT',
    reason,
    hpPct: null,
    compatibility: true,
    combatRunning: running,
  };
}

function start() {
  // HitRun removed by user order (2026-12-30): the compatibility stub must
  // never report a running combat owner before 04-engine loads.
  enabled = false;
  running = false;
  reason = 'hitrun_removed';
  return status();
}

function stop(stopReason = 'stop') {
  enabled = false;
  running = false;
  reason = String(stopReason);
  return status();
}

function rearm() {
  start();
  return autoStatus();
}

function autoStatus() {
  return { enabled, timerActive: running, compatibility: true };
}

const HITRUN1_STUB = Object.freeze({ start, stop, status });
const HITRUN_AUTO_STUB = Object.freeze({ rearm, status: autoStatus, stop, repairPolling: rearm });

export { getKVPV_HITRUN1, getKVPV_HITRUN_AUTO } from '../api.mjs';

export const api = Object.freeze({
  get KVPV_HITRUN1() {
    return globalThis.KVPV_HITRUN1;
  },
  get KVPV_HITRUN_AUTO() {
    return globalThis.KVPV_HITRUN_AUTO;
  },
});

function callLegacy(name, method, args) {
  const target = globalThis[name];
  const fn = target?.[method];
  if (typeof fn !== 'function') throw Error(`${name}.${method} is not available`);
  return Reflect.apply(fn, target, args);
}

export function call_KVPV_HITRUN1_start(...args) {
  return callLegacy('KVPV_HITRUN1', 'start', args);
}

export function call_KVPV_HITRUN1_stop(...args) {
  return callLegacy('KVPV_HITRUN1', 'stop', args);
}

export function call_KVPV_HITRUN1_status(...args) {
  return callLegacy('KVPV_HITRUN1', 'status', args);
}

export function call_KVPV_HITRUN_AUTO_rearm(...args) {
  return callLegacy('KVPV_HITRUN_AUTO', 'rearm', args);
}

export function call_KVPV_HITRUN_AUTO_status(...args) {
  return callLegacy('KVPV_HITRUN_AUTO', 'status', args);
}

export function call_KVPV_HITRUN_AUTO_stop(...args) {
  return callLegacy('KVPV_HITRUN_AUTO', 'stop', args);
}

export function call_KVPV_HITRUN_AUTO_repairPolling(...args) {
  return callLegacy('KVPV_HITRUN_AUTO', 'repairPolling', args);
}

export {
  initialize as local_anonymous_5_1_0,
  ownActor as local_own_1,
  status as local_status_3,
  start as local_start_4,
  stop as local_stop_5,
  rearm as local_rearm_6,
  autoStatus as local_autoStatus_7,
};
