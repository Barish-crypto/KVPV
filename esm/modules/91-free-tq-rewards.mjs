/* ===== KVPV SRC =====
 * Giữ popup nhận thưởng Thiên Quan ở trạng thái chờ vô hạn.
 * Chỉ vá đúng bộ đếm "Nhận(10)" của _Ba._j6._yeh, chỉ khi nhân vật đang
 * đứng trong Thiên Quan. Khi rời map hoặc tắt module thì khôi phục hàm gốc,
 * nút Nhận vẫn hoạt động bình thường nếu người chơi bấm tay.
 * Không gọi API nhận thưởng, không gửi lệnh map, không tiêu KNB.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Cửa sổ + Thiên Quan (activeWindow, recordError, inThienQuan)
 *   2. Handoff + popup (popupPrototype, setHandoff, clearHandoff, releaseStrayHold, release)
 *   3. install / held / tickOnce / tick
 *   4. start / stop / sync / status
 *   5. callApi + initialize + api
 */
/* ===== READ THIS FIRST (contributor notes) =====
 * Owns: giữ bộ đếm "Nhận(10)" của _Ba._j6._yeh ở mức 10 bằng cách vá _meh,
 *   CHỈ khi nhân vật đang đứng trong Thiên Quan.
 * Never: không gọi API nhận thưởng, không gửi lệnh map, không tiêu KNB, không
 *   vá khi manual/halted/sai map.
 * Watch: patch={proto,descriptor,held}; release() chỉ khôi phục nếu
 *   held function vẫn là bản đang cài; reasonCode giải thích lý do không vá.
 * Debug: KVPV_FREE_TQ_REWARDS.status() -> patched, scope/inside, holds, ticks,
 *   lastError.
 * Trap: đây là patch prototype native. Phải restore khi rời map hoặc stop(),
 *   nếu không nút Nhận tay của người chơi sẽ hỏng.
 */
const API_NAME = 'KVPV_FREE_TQ_REWARDS';
const HOLD_LABEL = 'Nhận(10)';
const POLL_MS = 1000;
const KEY = '_meh';
const hasOwn = Object.prototype.hasOwnProperty;
// Marker sống trên prototype vì API global có thể bị thay bởi một instance
// module khác cùng chạy. initialize() phải tìm thấy bản hold cũ qua marker
// này, nếu không `proto._meh` bị đọc nhầm thành original của bản mới.
const HANDOFF_KEY = '__kvpvFreeTqRewardHold';

let running = false;
let timer = null;
let patch = null;
let reasonCode = 'idle';
let holdTicks = 0;
let holdCount = 0;
let lastError = '';

/* ---- [1] Cửa sổ + Thiên Quan (activeWindow, recordError, inThienQuan) ---- */
function activeWindow() {
  return typeof window !== 'undefined' ? window : globalThis;
}

function recordError(error) {
  lastError = String(error?.message ?? error);
}

function inThienQuan(W) {
  const owner = W?.__KVPV_OWN_ACTOR_ID;
  if (owner == null || owner === '') return false;
  if (W?.__KVPV_UNIVERSAL_HALTED === true) return false;
  if (W?.KVPV_ENTRY_POLICY?.manual === true) return false;
  const scope = W?.KVPV_FAR_SCOPE?.status?.();
  return scope?.inside === true && scope.kind === 'THIEN_QUAN';
}

/* ---- [2] Handoff + popup (popupPrototype, setHandoff, clearHandoff, release) ---- */
function popupPrototype(W) {
  const proto = W?._Ba?._j6?._yeh?.prototype;
  return proto && typeof proto === 'object' ? proto : null;
}

function setHandoff(proto, value) {
  Object.defineProperty(proto, HANDOFF_KEY, {
    value, writable: true, enumerable: false, configurable: true
  });
}

function clearHandoff(proto, held) {
  if (!proto || typeof proto !== 'object') return;
  try {
    const marker = proto[HANDOFF_KEY];
    if (marker && (!held || marker.held === held)) setHandoff(proto, null);
  } catch (error) {
    recordError(error);
  }
}

function releaseStrayHold(proto) {
  if (!proto || typeof proto !== 'object') return false;
  try {
    const stray = proto[HANDOFF_KEY];
    if (!stray || stray.key !== KEY) return false;
    const current = proto[KEY];
    const currentIsHold = typeof current === 'function' &&
      current.name === 'holdTQRewardCountdown';
    // Nhiều rebuild có thể để lại các hàm hold khác nhau nhưng cùng chung
    // marker. Chỉ cần marker còn trỏ descriptor native là trả lại descriptor
    // đó, kể cả hàm hold hiện tại không còn đúng `stray.held` nữa.
    if (typeof stray === 'object' && stray.descriptor &&
        (current === stray.held || currentIsHold)) {
      Object.defineProperty(proto, KEY, stray.descriptor);
      clearHandoff(proto, stray.held);
      return true;
    }
    // `_meh` đã về native nhưng marker còn sót là rác của rebuild trước.
    if (!currentIsHold) clearHandoff(proto, stray.held);
  } catch (error) {
    recordError(error);
  }
  return false;
}

// knownProto: prototype caller đã probe sẵn (kể cả null) để khỏi probe lại;
// undefined nghĩa là chưa probe.
function release(nextReason = 'released', knownProto) {
  if (!patch) {
    // Instance mới chưa từng install vẫn phải dọn bản hold mà rebuild trước
    // để lại trên prototype; nếu không `_meh` không bao giờ về native.
    releaseStrayHold(knownProto === undefined
      ? popupPrototype(activeWindow()) : knownProto);
    reasonCode = nextReason;
    return false;
  }
  const current = patch;
  try {
    if (current.proto[KEY] === current.held) {
      Object.defineProperty(current.proto, KEY, current.descriptor);
      clearHandoff(current.proto, current.held);
    }
  } catch (error) {
    recordError(error);
  }
  releaseStrayHold(current.proto);
  patch = null;
  reasonCode = nextReason;
  return true;
}

/* ---- [3] install / held / tickOnce / tick ---- */
function install(W) {
  const proto = popupPrototype(W);
  if (!proto) {
    // Chưa có prototype thì không có stray nào để dọn; chỉ release patch cũ.
    if (patch) release('waiting_tq_reward_popup');
    else reasonCode = 'waiting_tq_reward_popup';
    return false;
  }
  // Bản hold của chính instance này phải được giữ nguyên; chỉ dọn bản hold
  // mà một rebuild trước đó để lại khi không còn patch đang active.
  if (patch && patch.proto === proto && proto[KEY] === patch.held) {
    reasonCode = 'holding_tq_reward_popup';
    return true;
  }
  releaseStrayHold(proto);
  const original = proto[KEY];
  if (typeof original !== 'function') {
    // Stray trên proto này vừa dọn ở trên; release() chỉ còn việc khôi phục
    // patch cũ (nếu có), không cần dọn stray lần hai.
    if (patch) release('waiting_tq_reward_countdown');
    else reasonCode = 'waiting_tq_reward_countdown';
    return false;
  }
  if (patch) release('popup_model_changed');

  const descriptor = Object.getOwnPropertyDescriptor(proto, KEY) || {
    value: original, writable: true, enumerable: true, configurable: true
  };
  const held = function holdTQRewardCountdown() {
    holdTicks++;
    try {
      this._LK = 10;
      const btn = this.btn;
      if (btn && hasOwn.call(btn, 'label')) btn.label = HOLD_LABEL;
    } catch (error) {
      recordError(error);
    }
  };
  try {
    Object.defineProperty(proto, KEY, { ...descriptor, value: held });
    setHandoff(proto, { key: KEY, descriptor, held });
  } catch (error) {
    recordError(error);
    reasonCode = 'popup_patch_failed';
    return false;
  }
  patch = { proto, descriptor, held };
  holdCount++;
  reasonCode = 'holding_tq_reward_popup';
  return true;
}

// Timer 1s chỉ cần chạy việc, không ai đọc status trả về: tách khỏi tick()
// để mỗi nhịp khỏi probe scope lần hai và cấp phát object status.
function tickOnce() {
  if (!running) return;
  const W = activeWindow();
  if (!inThienQuan(W)) {
    const proto = popupPrototype(W);
    release(proto ? 'outside_thien_quan' : 'waiting_thien_quan', proto);
    return;
  }
  install(W);
}

function tick() {
  tickOnce();
  return status();
}

/* ---- [4] start / stop / sync / status ---- */
export function start() {
  if (running) return tick();
  running = true;
  lastError = '';
  const W = activeWindow();
  timer = (W?.KVPV_V1?.timers?.setInterval ?? W.setInterval.bind(W))(tickOnce, POLL_MS);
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
  const scope = activeWindow()?.KVPV_FAR_SCOPE?.status?.();
  return {
    enabled: running,
    reason: reasonCode,
    patched: patch !== null,
    scope: String(scope?.kind ?? ''),
    inside: scope?.inside === true,
    holds: holdCount,
    ticks: holdTicks,
    lastError
  };
}

/* ---- [5] callApi + initialize + api ---- */
function callApi(method, args) {
  const target = globalThis[API_NAME];
  const fn = target?.[method];
  if (typeof fn !== 'function') throw Error(`${API_NAME}.${method} is not available`);
  return Reflect.apply(fn, target, args);
}

export function call_KVPV_FREE_TQ_REWARDS_start(...args) {
  return callApi('start', args);
}
export function call_KVPV_FREE_TQ_REWARDS_stop(...args) {
  return callApi('stop', args);
}
export function call_KVPV_FREE_TQ_REWARDS_sync(...args) {
  return callApi('sync', args);
}
export function call_KVPV_FREE_TQ_REWARDS_status(...args) {
  return callApi('status', args);
}

export function initialize() {
  const W = activeWindow();
  releaseStrayHold(popupPrototype(W));
  // A rebuild re-runs this module while the previous instance's 1 s timer and
  // its `_meh` patch are still live. Stop it first: `stop()` clears that timer
  // and restores the native countdown. Without this the new instance reads the
  // old hold function as `original`, so `release()` only ever restores the
  // previous hold and the player's manual "Nhận" button stays broken until a
  // page reload — the trap documented in the header above.
  const previous = W?.[API_NAME] ?? globalThis[API_NAME];
  try { previous?.stop?.('reload'); }
  catch (error) { recordError(error); }
  globalThis[API_NAME] = Object.freeze({ start, stop, sync, status });
  if (W !== globalThis) W[API_NAME] = globalThis[API_NAME];
  start();
}

export const api = Object.freeze({
  get KVPV_FREE_TQ_REWARDS() { return globalThis[API_NAME]; }
});
