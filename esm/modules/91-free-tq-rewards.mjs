/* ===== KVPV SRC =====
 * Giữ popup nhận thưởng Thiên Quan ở trạng thái chờ vô hạn.
 * Chỉ vá đúng bộ đếm "Nhận(10)" của _Ba._j6._yeh, chỉ khi nhân vật đang
 * đứng trong Thiên Quan. Khi rời map hoặc tắt module thì khôi phục hàm gốc,
 * nút Nhận vẫn hoạt động bình thường nếu người chơi bấm tay.
 * Không gọi API nhận thưởng, không gửi lệnh map, không tiêu KNB.
 */
/* ===== READ THIS FIRST (contributor notes) =====
 * Owns: giữ bộ đếm "Nhận(10)" của _Ba._j6._yeh ở mức 10 bằng cách vá _meh,
 *   CHỈ khi nhân vật đang đứng trong Thiên Quan.
 * Never: không gọi API nhận thưởng, không gửi lệnh map, không tiêu KNB, không
 *   vá khi manual/halted/sai map.
 * Watch: patch={proto,key,original,descriptor,held}; release() chỉ khôi phục nếu
 *   held function vẫn là bản đang cài; reasonCode giải thích lý do không vá.
 * Debug: KVPV_FREE_TQ_REWARDS.status() -> patched, scope/inside, holds, ticks,
 *   lastError.
 * Trap: đây là patch prototype native. Phải restore khi rời map hoặc stop(),
 *   nếu không nút Nhận tay của người chơi sẽ hỏng.
 */
const API_NAME = 'KVPV_FREE_TQ_REWARDS';
const HOLD_LABEL = 'Nhận(10)';
const POLL_MS = 1000;

let running = false;
let timer = null;
let patch = null;
let reasonCode = 'idle';
let holdTicks = 0;
let holdCount = 0;
let lastError = '';

function activeWindow() {
  return typeof window !== 'undefined' ? window : globalThis;
}

function scopeOf(W) {
  const scope = W?.KVPV_FAR_SCOPE?.status?.();
  return {
    kind: String(scope?.kind ?? ''),
    inside: scope?.inside === true,
    scope
  };
}

function inThienQuan(W) {
  const owner = String(W?.__KVPV_OWN_ACTOR_ID ?? '');
  if (!owner) return false;
  if (W?.__KVPV_UNIVERSAL_HALTED === true) return false;
  if (W?.KVPV_ENTRY_POLICY?.manual === true) return false;
  const scope = scopeOf(W);
  return scope.inside && scope.kind === 'THIEN_QUAN';
}

function popupPrototype(W) {
  const proto = W?._Ba?._j6?._yeh?.prototype;
  return proto && typeof proto === 'object' ? proto : null;
}

function release(nextReason = 'released') {
  if (!patch) {
    reasonCode = nextReason;
    return false;
  }
  try {
    if (patch.proto[patch.key] === patch.held) {
      Object.defineProperty(patch.proto, patch.key, patch.descriptor);
    }
  } catch (error) {
    lastError = String(error?.message ?? error);
  }
  patch = null;
  reasonCode = nextReason;
  return true;
}

function install(W) {
  const proto = popupPrototype(W);
  if (!proto) {
    release('waiting_tq_reward_popup');
    return false;
  }
  const key = '_meh';
  const original = proto[key];
  if (typeof original !== 'function') {
    release('waiting_tq_reward_countdown');
    return false;
  }
  if (patch && patch.proto === proto && patch.original === original) {
    reasonCode = 'holding_tq_reward_popup';
    return true;
  }
  release('popup_model_changed');

  const descriptor = Object.getOwnPropertyDescriptor(proto, key) || {
    value: original, writable: true, enumerable: true, configurable: true
  };
  const held = function holdTQRewardCountdown() {
    holdTicks++;
    try {
      this._LK = 10;
      if (this.btn && Object.prototype.hasOwnProperty.call(this.btn, 'label')) {
        this.btn.label = HOLD_LABEL;
      }
    } catch (error) {
      lastError = String(error?.message ?? error);
    }
  };
  try {
    Object.defineProperty(proto, key, { ...descriptor, value: held });
  } catch (error) {
    lastError = String(error?.message ?? error);
    reasonCode = 'popup_patch_failed';
    return false;
  }
  patch = { proto, key, original, descriptor, held };
  holdCount++;
  reasonCode = 'holding_tq_reward_popup';
  return true;
}

function tick() {
  if (!running) return status();
  const W = activeWindow();
  if (!inThienQuan(W)) {
    release(popupPrototype(W) ? 'outside_thien_quan' : 'waiting_thien_quan');
    return status();
  }
  install(W);
  return status();
}

export function start() {
  if (running) return tick();
  running = true;
  lastError = '';
  const W = activeWindow();
  timer = (W?.KVPV_V1?.timers?.setInterval ?? W.setInterval.bind(W))(tick, POLL_MS);
  return tick();
}

export function stop(reason = 'manual') {
  running = false;
  const W = activeWindow();
  if (timer !== null) {
    (W?.KVPV_V1?.timers?.clearInterval ?? W.clearInterval.bind(W))(timer);
    timer = null;
  }
  release(reason);
  return status();
}

export function sync() {
  return tick();
}

export function status() {
  const W = activeWindow();
  const scope = scopeOf(W);
  return {
    enabled: running,
    reason: reasonCode,
    patched: patch !== null,
    scope: scope.kind,
    inside: scope.inside,
    holds: holdCount,
    ticks: holdTicks,
    lastError
  };
}

export function call_KVPV_FREE_TQ_REWARDS_start(...args) {
  const target = globalThis[API_NAME];
  const fn = globalThis[API_NAME]?.start;
  if (typeof fn !== 'function') throw Error(API_NAME + '.start is not available');
  return Reflect.apply(fn, target, args);
}
export function call_KVPV_FREE_TQ_REWARDS_stop(...args) {
  const target = globalThis[API_NAME];
  const fn = globalThis[API_NAME]?.stop;
  if (typeof fn !== 'function') throw Error(API_NAME + '.stop is not available');
  return Reflect.apply(fn, target, args);
}
export function call_KVPV_FREE_TQ_REWARDS_sync(...args) {
  const target = globalThis[API_NAME];
  const fn = globalThis[API_NAME]?.sync;
  if (typeof fn !== 'function') throw Error(API_NAME + '.sync is not available');
  return Reflect.apply(fn, target, args);
}
export function call_KVPV_FREE_TQ_REWARDS_status(...args) {
  const target = globalThis[API_NAME];
  const fn = globalThis[API_NAME]?.status;
  if (typeof fn !== 'function') throw Error(API_NAME + '.status is not available');
  return Reflect.apply(fn, target, args);
}

export function initialize() {
  const W = activeWindow();
  // A rebuild re-runs this module while the previous instance's 1 s timer and
  // its `_meh` patch are still live. Stop it first: `stop()` clears that timer
  // and restores the native countdown. Without this the new instance reads the
  // old hold function as `original`, so `release()` only ever restores the
  // previous hold and the player's manual "Nhận" button stays broken until a
  // page reload — the trap documented in the header above.
  const previous = W?.[API_NAME] ?? globalThis[API_NAME];
  try { previous?.stop?.('reload'); }
  catch (error) { lastError = String(error?.message ?? error); }
  globalThis[API_NAME] = Object.freeze({ start, stop, sync, status });
  if (W !== globalThis) W[API_NAME] = globalThis[API_NAME];
  start();
}

export const api = Object.freeze({
  get KVPV_FREE_TQ_REWARDS() { return globalThis[API_NAME]; }
});
