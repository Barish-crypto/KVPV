'use strict';
/* Dashboard v2 data layer (Cụm A): pure functions over the REAL status
 * shapes that already exist in this tree. No I/O, no timers, no game calls.
 *
 * Input contract — `status` is the monitor `/api/status` payload
 * (monitor-local.cjs pollCharacters + readOpsStatus):
 *   { ok, cdpPort, latestBuildId, at, rows: [actorRow], diag, ops, error? }
 *   actorRow: { actor, name, loaded, isDead, hpPct, targetHpPct, eventHold,
 *     priority, initErrors[], total, activeCount, map, ctx, nightTqOnly,
 *     range310, dailyJob, tqStage, tqLoop, buildId, redDotPending (string
 *     of ids), freezeHeal, perf, scheduler, schedulerPill, skill,
 *     skillPackage, pkgInfo, degraded?, modules: [{ id, k, g, on, r,
 *     canToggle, pinned, tier, file, noTouch, alwaysOn, manualOff,
 *     internal }] }
 *   scheduler (monitor-normalized): { enabled, tickP50Ms, tickP95Ms,
 *     deferred, queueDepth, coalescedSkips, overBudget, bands } — note it
 *     carries NO budgetMs; that exists only on the raw
 *     KVPV_V1.timers.status().scheduler (runtime-v1.js schedulerStatus:
 *     budgetMs, effectiveBudgetMs, windowMs, pumpDelayMs, maxDeferMs,
 *     deferred, agedRuns, overBudget, stretchedSkips, admitted,
 *     queueDepth, coalescedSkips, probeDriftEmaMs, tickMs{n,p50,p95,max},
 *     bands{realtime,interactive,background:{timers,fires}}). Both shapes
 *     are accepted; a field that is absent stays null, never 0.
 *   perf: { level, scanFloor|scanFloorMs, probeDrift|probeDriftEmaMs,
 *     classification, intervals, coalesced|coalescedSkips, scheduler }
 *   ops (readOpsStatus): { at, ageMs, autoOptIn, pending (sha string),
 *     failed (sha string), spawnError, lastGitCheck{status,at},
 *     health{level,line}, planner, plannerDecision{enable,reasons} }
 *     The raw ops-status.json shape (live/ops-state.cjs buildOpsStatus:
 *     pending{sha,at}, failed{sha,reason,failures,at}, recoveryHistory,
 *     plannerHistory, ...) is also accepted where it overlaps.
 *
 * Optional richer inputs, used only when a caller actually supplies them
 * (they are NOT in /api/status today):
 *   - red-dot full status (01-red-dot-module status()/catalog()/
 *     remainingWork()): { redDots: [catalogView], unknownRedDots,
 *     missingHandlers, pending, catalog: [catalogView],
 *     remainingWork: { red_dot: { items: [{id,label,state,reason,nextAt,
 *     owner}] }, mail: {...} } } with catalogView { id, name, module,
 *     route, automatic, active, state, handlers[] }.
 *   - spend/no-touch status (02-scene KVPV_NO_TOUCH_SCENE.status()):
 *     { spendHalted, spendHalt{currency,before,after,drop,at,reason},
 *     spendWatch{ingotSeen,xjSeen}, spendExcused{manualCount,manualTotal,
 *     dragonCount,dragonTotal}, guardHealth }. NOTE: the spend watchdog
 *     itself is currently disabled in 02-scene (checkSpendWatchdog returns
 *     {ok:true,disabled:true} and init clears any halt), and no
 *     spent-today/by-source ledger exists anywhere — knbLedger therefore
 *     reports those as null unless a caller passes them explicitly.
 *   - per-module cost EMA: runtime-v1.js keeps rec.costEmaMs internal;
 *     timers.status().tasks[] is only {delay,name,kind,band}. So
 *     topExpensive returns [] until a status actually carries costEmaMs.
 *   - event log: /api/status has none. timeline() only reads log/events/
 *     history arrays or timestamped ops fields a caller supplies.
 *   - Linh Lung full status (17-linh-lung-th status()): { enabled,
 *     manualStopped, focusPaused, scope, power, recommended, ratio,
 *     entryDecision, entry{floor,scene,pendingFloor,pendingAgeMs,
 *     attempts,confirmedEnters,reason,argVerified,allowKNB},
 *     questFirstDeferred, reason, autoArmBlocked }.
 *
 * Every function is defensive: null/garbage/cyclic/throwing-getter input
 * yields the documented empty shape instead of throwing. Missing data is
 * null / 'chưa có' / available:false — never invented zeros.
 */

const SECRET_KEY = /token|cookie|password|passwd|secret|credential|authorization|api[-_]?key|private[-_]?key/i;
const MAX_STR = 500;
const MAX_DEPTH = 8;
const MAX_ITEMS = 100;
const TRACE_MAX_BYTES = 256 * 1024;

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const numOr = (...vs) => { for (const v of vs) { const n = num(v); if (n !== null) return n; } return null; };
const boolOrNull = v => (v === true ? true : v === false ? false : null);
function str(v, cap = 200) {
  if (v === null || v === undefined) return null;
  let s;
  try { s = typeof v === 'string' ? v : String(v); } catch (_) { return null; }
  s = scrubString(s);
  return s.length > cap ? s.slice(0, cap) + '…' : s;
}
function scrubString(s) {
  return String(s)
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]{8,}/gi, 'Bearer [redacted]')
    .replace(/([?&](?:token|access_token|session|sign|sig|auth|cookie|password|secret)=)[^&\s"']+/gi, '$1[redacted]')
    .replace(/\b(token|password|passwd|secret|cookie|credential|authorization)\s*[:=]\s*[^\s,;]+/gi, '$1=[redacted]');
}
function safeGet(obj, key) {
  try { return obj == null ? undefined : obj[key]; } catch (_) { return undefined; }
}
function safeKeys(obj) {
  try { return Object.keys(obj); } catch (_) { return []; }
}

/* ---------------- redact ---------------- */

function redact(value) {
  const seen = new WeakSet();
  const walk = (v, depth) => {
    if (v === null || v === undefined) return v === undefined ? null : null;
    const t = typeof v;
    if (t === 'string') {
      const s = scrubString(v);
      return s.length > MAX_STR ? s.slice(0, MAX_STR) + '…[truncated]' : s;
    }
    if (t === 'number') return Number.isFinite(v) ? v : null;
    if (t === 'boolean') return v;
    if (t === 'bigint') return String(v);
    if (t === 'function' || t === 'symbol') return null;
    if (depth > MAX_DEPTH) return '[max-depth]';
    if (v instanceof Date) {
      try { return Number.isFinite(v.getTime()) ? v.toISOString() : null; } catch (_) { return null; }
    }
    if (seen.has(v)) return '[circular]';
    seen.add(v);
    try {
      if (v instanceof Error) {
        return { name: str(safeGet(v, 'name'), 80), message: str(safeGet(v, 'message'), MAX_STR) };
      }
      if (Array.isArray(v)) {
        const out = [];
        const n = Math.min(v.length, MAX_ITEMS);
        for (let i = 0; i < n; i++) {
          let item;
          try { item = v[i]; } catch (_) { item = null; }
          out.push(walk(item, depth + 1));
        }
        if (v.length > MAX_ITEMS) out.push('[truncated ' + (v.length - MAX_ITEMS) + ' more]');
        return out;
      }
      if (v instanceof Map) {
        const out = {};
        let i = 0;
        for (const [k, val] of v) {
          if (i++ >= MAX_ITEMS) { out['[truncated]'] = true; break; }
          const key = String(k).slice(0, 120);
          out[key] = SECRET_KEY.test(key) ? '[redacted]' : walk(val, depth + 1);
        }
        return out;
      }
      if (v instanceof Set) return walk([...v], depth + 1);
      const out = {};
      const keys = safeKeys(v);
      for (const key of keys.slice(0, MAX_ITEMS)) {
        if (SECRET_KEY.test(key)) { out[key] = '[redacted]'; continue; }
        out[key] = walk(safeGet(v, key), depth + 1);
      }
      if (keys.length > MAX_ITEMS) out['[truncated]'] = keys.length - MAX_ITEMS + ' more keys';
      return out;
    } catch (_) {
      return null;
    } finally {
      seen.delete(v);
    }
  };
  try { return walk(value, 0); } catch (_) { return null; }
}

/* ---------------- shared status accessors ---------------- */

function rowsOf(status) {
  if (!isObj(status) && !Array.isArray(status)) return [];
  if (Array.isArray(status)) return status.filter(isObj);
  const rows = safeGet(status, 'rows');
  if (Array.isArray(rows)) return rows.filter(isObj);
  const actors = safeGet(status, 'actors');
  if (Array.isArray(actors)) return actors.filter(isObj);
  if (safeGet(status, 'actor') !== undefined && safeGet(status, 'actor') !== null && safeGet(status, 'actor') !== '') {
    return [status];
  }
  return [];
}
function opsOf(status) {
  const ops = isObj(status) ? safeGet(status, 'ops') : null;
  return isObj(ops) ? ops : null;
}
function actorId(row) {
  const a = safeGet(row, 'actor');
  return a === null || a === undefined || a === '' ? null : str(a, 40);
}
function schedulerOfRow(row) {
  const sch = safeGet(row, 'scheduler');
  if (isObj(sch)) return sch;
  const perf = safeGet(row, 'perf');
  const inner = isObj(perf) ? safeGet(perf, 'scheduler') : null;
  return isObj(inner) ? inner : null;
}
function driftOfRow(row) {
  const perf = safeGet(row, 'perf');
  const sch = schedulerOfRow(row);
  return numOr(
    isObj(perf) ? safeGet(perf, 'probeDrift') : null,
    isObj(perf) ? safeGet(perf, 'probeDriftEmaMs') : null,
    sch ? safeGet(sch, 'probeDriftEmaMs') : null,
    sch ? safeGet(sch, 'probeDrift') : null,
  );
}
function tickP95Of(sch) {
  if (!isObj(sch)) return null;
  const tickMs = safeGet(sch, 'tickMs');
  return numOr(safeGet(sch, 'tickP95Ms'), isObj(tickMs) ? safeGet(tickMs, 'p95') : null);
}
function buildOf(status, rows) {
  const latest = isObj(status) ? str(safeGet(status, 'latestBuildId') || safeGet(status, 'buildId') || safeGet(status, 'build'), 40) : null;
  if (latest) return latest;
  for (const row of rows) {
    const b = str(safeGet(row, 'buildId'), 40);
    if (b) return b;
  }
  return null;
}

/* ---------------- reason translation ---------------- */

const REASON_VI = {
  halted: 'Đã dừng toàn bộ tự động (halt)',
  universal_halted: 'Đã dừng toàn bộ tự động (universal halt)',
  spend_decrease_ingot: 'Nguyên Bảo giảm không rõ nguồn — watchdog dừng tự động',
  spend_decrease_xj: 'Tiên Ngọc giảm không rõ nguồn — watchdog dừng tự động',
  spend_decrease_halt_ingot: 'Nguyên Bảo giảm không rõ nguồn — watchdog dừng tự động',
  spend_decrease_halt_xj: 'Tiên Ngọc giảm không rõ nguồn — watchdog dừng tự động',
  status_timeout: 'Tab phản hồi chậm, chỉ đọc được trạng thái nhẹ (status timeout)',
  status_error: 'Không đọc được trạng thái từ monitor',
  not_loaded: 'Chưa nạp KVPV trong tab game',
  dead: 'Nhân vật đã chết, đang chờ hồi sinh',
  waiting_revive: 'Nhân vật đã chết, đang chờ hồi sinh',
  old_build: 'Tab chạy bản cũ, cần F5 tab game',
  scheduler_missing: 'Chưa có dữ liệu lập lịch (build cũ hoặc chưa nạp)',
  scheduler_off: 'Lập lịch timer đang TẮT',
  scheduler_over_budget: 'Timer nền vượt ngân sách thời gian',
  probe_drift_high: 'Độ trễ probe cao, tab có dấu hiệu đơ',
  tick_p95_high: 'Thời gian tick p95 cao, tab có dấu hiệu giật/đơ',
  init_error: 'Lỗi khởi tạo module',
  ops_failed: 'Bản cập nhật bị quarantine (ops failed)',
  ops_health_bad: 'Ops báo tình trạng xấu, cần người xử lý',
  ops_health_warn: 'Ops cảnh báo',
  spawn_error: 'Host nền khởi động lỗi (spawn error)',
  auto_update_off: 'Tự cập nhật đang tắt (kill-switch)',
  module_not_running: 'Hồ sơ BẬT nhưng module chưa chạy',
  module_error: 'Module báo lỗi',
  freeze_heal_error: 'Module sửa đơ báo lỗi',
  event_hold: 'Đang giữ chỗ cho sự kiện lớn',
  manual_only: 'Chỉ chạy thủ công theo quyết định người dùng',
  manual_overlay_required: 'Linh Lung chỉ bật khi bấm nút thủ công trên overlay',
  manual_overlay_required_linh_lung: 'Linh Lung chỉ bật khi bấm nút thủ công trên overlay',
  linh_lung_entry_arg_unverified: 'Linh Lung chưa vào được: chưa có live trace xác minh tham số vào map (arg2)',
  linh_lung_power_gate: 'Linh Lung bị chặn bởi cổng lực chiến (chưa đủ lực khuyến nghị)',
  linh_lung_entry_timeout: 'Vào Linh Lung quá thời gian chờ xác nhận',
  linh_lung_entry_backoff: 'Vào Linh Lung đang chờ backoff sau lần thử trước',
  linh_lung_entry_pending: 'Đang chờ server xác nhận vào Linh Lung',
  not_manual_handler: 'Không phải handler thủ công khả dụng ở build này',
  run_manual_missing: 'Tab chạy build cũ, thiếu runManual — F5 tab game',
  red_dot_disabled: 'Module chấm đỏ đang tắt',
  red_dot_clear: 'Chấm đỏ đã tắt, không còn việc để làm',
  manual_dispatched: 'Đã gửi lệnh thủ công',
  waiting_safe_context: 'Đang chờ ngữ cảnh an toàn để chạy',
  waiting_priority: 'Đang chờ module ưu tiên cao hơn giữ quyền',
  scene_lease: 'Đang chờ lease cảnh (scene) được nhả',
  actor_mismatch: 'Nhân vật trong tab không khớp',
  manual_stopped: 'Đã tắt tay, chờ người dùng bật lại',
  disabled_until_requested: 'Đã tắt tay, chờ người dùng bật lại',
  event_hold_active: 'Đang giữ chỗ cho sự kiện lớn',
  no_touch: 'Hệ thống không chạm (no-touch), giữ thủ công',
  needs_verified_mapping: 'Chưa xác minh ánh xạ/handler, cần live trace',
  needs_verified_handler: 'Chưa có handler đã xác minh, cần live trace',
  unmapped_red_dot: 'Chấm đỏ chưa ánh xạ',
  spend_knb_premium: 'Có đường tiêu KNB/vé — catalog-only, không tự động',
  lit_automatic_handler: 'Chấm đỏ đang sáng, có handler tự động',
};
function reasonVi(reason) {
  const r = typeof reason === 'string' ? reason : '';
  if (!r) return 'chưa có';
  if (REASON_VI[r]) return REASON_VI[r];
  if (r.startsWith('spend_decrease')) return REASON_VI.spend_decrease_ingot;
  if (r.startsWith('waiting_priority')) return REASON_VI.waiting_priority;
  if (r.startsWith('scene_lease_')) return REASON_VI.scene_lease + ' (' + r.slice('scene_lease_'.length) + ')';
  if (r.startsWith('linh_lung_')) return 'Linh Lung: ' + r;
  return r; // unknown / already Vietnamese: keep verbatim
}

/* ---------------- incidents ---------------- */

const SEVERITY_RANK = { critical: 0, warn: 1, info: 2 };
// opts.overBudgetPrev: {actor: count} baseline from the previous poll.
// overBudget is cumulative since tab load, so with a baseline only a
// recent increase is an incident; without one (standalone trace/report)
// the cumulative total is reported as-is.
function buildIncidents(status, opts) {
  const out = [];
  const push = (severity, actor, module, reason, detail, sinceMs, moduleName) => {
    if (out.length >= 200) return;
    const r = str(reason, 200) || 'unknown';
    out.push({
      severity,
      actor: actor === null || actor === undefined ? null : str(actor, 40),
      module: module === null || module === undefined ? null : str(module, 120),
      moduleName: moduleName === null || moduleName === undefined ? null : str(moduleName, 120),
      reason: r,
      reasonVi: reasonVi(r),
      sinceMs: num(sinceMs),
      detail: detail === null || detail === undefined ? null : str(detail, 300),
    });
  };
  try {
    if (isObj(status) && safeGet(status, 'ok') === false) {
      push('critical', null, null, 'status_error', safeGet(status, 'error'));
    }
    const rows = rowsOf(status);
    const latestBuild = isObj(status) ? str(safeGet(status, 'latestBuildId'), 40) : null;
    for (const row of rows) {
      const actor = actorId(row);
      const degraded = str(safeGet(row, 'degraded'), 80);
      if (degraded) push('warn', actor, null, degraded, 'Tab chỉ trả trạng thái nhẹ');
      if (safeGet(row, 'loaded') === false) push('critical', actor, null, 'not_loaded', null);
      if (safeGet(row, 'isDead') === true) push('warn', actor, null, 'dead', null);
      const initErrors = safeGet(row, 'initErrors');
      if (Array.isArray(initErrors)) {
        for (const e of initErrors.slice(0, 10)) push('critical', actor, null, 'init_error', e);
      }
      const buildId = str(safeGet(row, 'buildId'), 40);
      if (buildId && latestBuild && buildId !== latestBuild) {
        push('warn', actor, null, 'old_build', 'tab #' + buildId + ' · đĩa #' + latestBuild);
      }
      const sch = schedulerOfRow(row);
      if (!sch && safeGet(row, 'loaded') === true) {
        push('info', actor, null, 'scheduler_missing', null);
      } else if (sch) {
        if (safeGet(sch, 'enabled') === false) push('warn', actor, null, 'scheduler_off', null);
        const over = num(safeGet(sch, 'overBudget'));
        const prevMap = opts && isObj(opts.overBudgetPrev) ? opts.overBudgetPrev : null;
        if (over !== null && over > 0 && !prevMap) push('warn', actor, null, 'scheduler_over_budget', 'overBudget=' + over);
        else if (over !== null && prevMap && actor !== null && num(prevMap[actor]) !== null && over > num(prevMap[actor]))
          push('warn', actor, null, 'scheduler_over_budget', '+' + (over - num(prevMap[actor])) + ' gần đây (tổng ' + over + ')');
        const p95 = tickP95Of(sch);
        if (p95 !== null && p95 > 33) push('warn', actor, null, 'tick_p95_high', 'p95=' + p95 + 'ms');
      }
      const drift = driftOfRow(row);
      // 35ms is the runtime's own backpressure threshold (runtime-v1.js).
      if (drift !== null && drift > 35) push('warn', actor, null, 'probe_drift_high', 'drift=' + drift + 'ms');
      const fh = safeGet(row, 'freezeHeal');
      if (isObj(fh)) {
        const lastError = str(safeGet(fh, 'lastError'), 200);
        if (lastError) push('warn', actor, 'KVPV_FREEZE_HEAL', 'freeze_heal_error', lastError);
      }
      const hold = str(safeGet(row, 'eventHold'), 120);
      if (hold) push('info', actor, null, 'event_hold', hold);
      const modules = safeGet(row, 'modules');
      if (Array.isArray(modules)) {
        for (const m of modules.slice(0, 400)) {
          if (!isObj(m)) continue;
          const r = str(safeGet(m, 'r') ?? safeGet(m, 'reason'), 300);
          if (!r) continue;
          const mod = str(safeGet(m, 'g') ?? safeGet(m, 'id') ?? safeGet(m, 'k'), 120);
          // Human module name from the same status row: label (k) first,
          // then the profile file, then the global name. Never invented.
          const modName = str(safeGet(m, 'k') ?? safeGet(m, 'file') ?? safeGet(m, 'name'), 120) || mod;
          const since = numOr(safeGet(m, 'sinceMs'), safeGet(m, 'since'), safeGet(m, 'at'));
          if (/spend_decrease|universal_halted|\bhalted\b/i.test(r)) {
            push('critical', actor, mod, r.split(/[\s·]/)[0], r, since, modName);
          } else if (/hồ sơ BẬT, chưa chạy/.test(r)) {
            push('warn', actor, mod, 'module_not_running', r, since, modName);
          } else if (/chưa nạp|build cũ|cần F5|thiếu runManual/i.test(r)) {
            push('warn', actor, mod, 'old_build', r, since, modName);
          } else if (/\berror\b|exception|failed|lỗi/i.test(r)) {
            push('warn', actor, mod, 'module_error', r, since, modName);
          }
          // Ordinary wait reasons and manual-off are not incidents.
        }
      }
    }
    const ops = opsOf(status);
    if (ops) {
      const health = safeGet(ops, 'health');
      if (isObj(health)) {
        const level = str(safeGet(health, 'level'), 20);
        const line = str(safeGet(health, 'line'), 300);
        if (level === 'bad') push('critical', null, null, 'ops_health_bad', line);
        else if (level === 'warn') push('warn', null, null, 'ops_health_warn', line);
      }
      const failed = safeGet(ops, 'failed');
      if (failed) {
        const sha = isObj(failed) ? str(safeGet(failed, 'sha'), 40) : str(failed, 40);
        const why = isObj(failed) ? str(safeGet(failed, 'reason'), 200) : null;
        push('critical', null, null, 'ops_failed', [sha, why].filter(Boolean).join(' · ') || null);
      }
      const spawnError = str(safeGet(ops, 'spawnError'), 200);
      if (spawnError) push('critical', null, null, 'spawn_error', spawnError);
      if (safeGet(ops, 'autoOptIn') === false) push('info', null, null, 'auto_update_off', null);
    }
  } catch (_) { /* defensive: return what was collected */ }
  out.sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]
    || String(a.actor || '').localeCompare(String(b.actor || ''))
    || String(a.module || '').localeCompare(String(b.module || '')));
  // Group duplicates (same actor + severity + reason) into one row with a
  // count and the concrete module names, so 11 "profile ON, not running"
  // modules read as one incident ×11 instead of 11 identical lines.
  // Sum of `count` is the raw incident total; array length is group count.
  const groups = [];
  const byKey = new Map();
  for (const item of out) {
    const key = [item.severity, item.actor || '', item.reason].join('|');
    let group = byKey.get(key);
    if (!group) {
      group = { ...item, count: 0, modules: [] };
      byKey.set(key, group);
      groups.push(group);
    }
    group.count++;
    const name = item.moduleName || item.module;
    if (name && !group.modules.includes(name) && group.modules.length < 30) {
      group.modules.push(name);
    }
    if (item.sinceMs !== null && (group.sinceMs === null || item.sinceMs < group.sinceMs)) {
      group.sinceMs = item.sinceMs;
    }
  }
  for (const group of groups) {
    group.modules.sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
  }
  return groups;
}

/* ---------------- scheduler preset / health / expensive ---------------- */

// Field names and clamps are runtime-v1.js timers.configure():
// scheduler bool, budgetMs 1..16, windowMs 4..33, pumpDelayMs 0..50,
// maxDeferMs 25..5000 or null. smooth = current default (4/8/4).
const SCHEDULER_PRESETS = {
  smooth: { scheduler: true, budgetMs: 4, windowMs: 8, pumpDelayMs: 4, maxDeferMs: null },
  balanced: { scheduler: true, budgetMs: 6, windowMs: 12, pumpDelayMs: 4, maxDeferMs: 400 },
  fast: { scheduler: true, budgetMs: 8, windowMs: 16, pumpDelayMs: 2, maxDeferMs: 250 },
};
function schedulerPreset(name) {
  if (typeof name !== 'string') return null;
  const preset = SCHEDULER_PRESETS[name.trim().toLowerCase()];
  return preset ? { ...preset } : null;
}

function healthSample(status, ts) {
  const rows = rowsOf(status);
  let tickP95 = null, driftMs = null, queueDepth = null, deferred = null;
  const consider = sch => {
    if (!isObj(sch)) return;
    const p95 = tickP95Of(sch);
    if (p95 !== null) tickP95 = tickP95 === null ? p95 : Math.max(tickP95, p95);
    const q = num(safeGet(sch, 'queueDepth'));
    if (q !== null) queueDepth = (queueDepth === null ? 0 : queueDepth) + q;
    const d = num(safeGet(sch, 'deferred'));
    if (d !== null) deferred = (deferred === null ? 0 : deferred) + d;
  };
  if (isObj(status)) consider(safeGet(status, 'scheduler'));
  for (const row of rows) {
    consider(schedulerOfRow(row));
    const drift = driftOfRow(row);
    if (drift !== null) driftMs = driftMs === null ? drift : Math.max(driftMs, drift);
  }
  // Worst tick/drift across actors; queue/deferred summed. Absent stays null
  // (older tabs without queueDepth stay null, never deferred).
  return {
    ts: num(ts) ?? num(isObj(status) ? safeGet(status, 'at') : null) ?? Date.now(),
    tickP95, driftMs, queueDepth, deferred,
  };
}

function topExpensive(status, n) {
  let limit = Number.isSafeInteger(n) ? n : 5;
  if (limit <= 0) return [];
  limit = Math.min(limit, 50);
  const found = [];
  const scan = (list, actor) => {
    if (!Array.isArray(list)) return;
    for (const m of list.slice(0, 1000)) {
      if (!isObj(m)) continue;
      const cost = numOr(safeGet(m, 'costEmaMs'), safeGet(m, 'costEma'), safeGet(m, 'emaMs'));
      if (cost === null) continue;
      found.push({
        actor: actor ?? null,
        module: str(safeGet(m, 'g') ?? safeGet(m, 'id') ?? safeGet(m, 'module') ?? safeGet(m, 'name') ?? safeGet(m, 'k'), 120),
        costEmaMs: cost,
        lastCostMs: num(safeGet(m, 'lastCostMs')),
        band: str(safeGet(m, 'band'), 40),
      });
    }
  };
  try {
    if (isObj(status)) {
      scan(safeGet(status, 'topExpensive'), null);
      const timers = safeGet(status, 'timers');
      if (isObj(timers)) scan(safeGet(timers, 'tasks'), null);
      const sch = safeGet(status, 'scheduler');
      if (isObj(sch)) { scan(safeGet(sch, 'tasks'), null); scan(safeGet(sch, 'topExpensive'), null); }
    }
    for (const row of rowsOf(status)) {
      const actor = actorId(row);
      scan(safeGet(row, 'modules'), actor);
      const timers = safeGet(row, 'timers');
      if (isObj(timers)) scan(safeGet(timers, 'tasks'), actor);
      const sch = schedulerOfRow(row);
      if (isObj(sch)) { scan(safeGet(sch, 'tasks'), actor); scan(safeGet(sch, 'topExpensive'), actor); }
    }
  } catch (_) { /* keep what was found */ }
  found.sort((a, b) => b.costEmaMs - a.costEmaMs);
  return found.slice(0, limit);
}

/* ---------------- red dot center ---------------- */

function redDotEntry(raw, actor) {
  if (typeof raw === 'number' || typeof raw === 'string') {
    return { actor, id: raw, name: null, automatic: null, state: null, reason: null };
  }
  if (!isObj(raw)) return null;
  const id = safeGet(raw, 'id') ?? safeGet(raw, 'redId');
  if (id === null || id === undefined || id === '') return null;
  const handlers = safeGet(raw, 'handlers');
  return {
    actor,
    id: typeof id === 'number' ? id : str(id, 60),
    name: str(safeGet(raw, 'name') ?? safeGet(raw, 'label'), 160),
    automatic: boolOrNull(safeGet(raw, 'automatic')),
    state: str(safeGet(raw, 'state'), 60),
    reason: str(safeGet(raw, 'reason') ?? safeGet(raw, 'route'), 300),
    _handlers: Array.isArray(handlers) ? handlers.length : null,
    _active: boolOrNull(safeGet(raw, 'active')),
  };
}
const AWAITING_TRACE = /chưa trace|chưa xác minh|cần.*trace|needs_verified|thiếu handler|chưa có handler|chưa ánh xạ|unmapped/i;

function redDotCenter(status) {
  const lit = [], automatic = [], manual = [], catalogOnly = [], awaitingTrace = [];
  let available = false;
  const seenLit = new Set();
  const addLit = entry => {
    if (!entry) return;
    const key = String(entry.actor) + '|' + String(entry.id);
    if (seenLit.has(key)) return;
    seenLit.add(key);
    const { _handlers, _active, ...pub } = entry;
    lit.push(pub);
    const isManual = Number(entry.id) === 63
      || entry.reason === 'manual_only'
      || (entry.automatic === false && _handlers !== null && _handlers > 0);
    if (entry.automatic === true) automatic.push(pub);
    else if (isManual) manual.push(pub);
    else if (entry.automatic === false || entry.state) {
      catalogOnly.push(pub);
      if (entry.state === 'needs_verified_mapping' || AWAITING_TRACE.test(String(entry.reason || '') + ' ' + String(entry.name || ''))) {
        awaitingTrace.push(pub);
      }
    }
    // automatic unknown (e.g. only redDotPending ids): lit only, no guessing.
  };
  const consumeCatalog = (list, actor, assumeLit) => {
    if (!Array.isArray(list)) return;
    available = true;
    for (const raw of list.slice(0, 512)) {
      const entry = redDotEntry(raw, actor);
      if (!entry) continue;
      if (entry._active === true || (assumeLit && entry._active !== false)) addLit(entry);
    }
  };
  const consumeObject = (obj, actor) => {
    if (!isObj(obj)) return;
    consumeCatalog(safeGet(obj, 'redDots'), actor, true);
    consumeCatalog(safeGet(obj, 'catalog'), actor, false);
    const missing = safeGet(obj, 'missingHandlers');
    if (Array.isArray(missing)) {
      available = true;
      for (const raw of missing.slice(0, 512)) {
        const entry = redDotEntry(raw, actor);
        if (!entry) continue;
        const { _handlers, _active, ...pub } = entry;
        if (!awaitingTrace.some(e => String(e.actor) === String(pub.actor) && String(e.id) === String(pub.id))) {
          awaitingTrace.push(pub);
        }
      }
    }
    const unknown = safeGet(obj, 'unknownRedDots');
    if (isObj(unknown) && Array.isArray(safeGet(unknown, 'active'))) {
      available = true;
      for (const id of safeGet(unknown, 'active').slice(0, 64)) {
        const entry = redDotEntry({ id, name: 'Chưa ánh xạ', automatic: false, state: 'needs_verified_mapping', reason: 'unmapped_red_dot' }, actor);
        addLit(entry);
      }
    }
    const rw = safeGet(obj, 'remainingWork');
    const slice = isObj(rw) ? safeGet(rw, 'red_dot') : null;
    const items = isObj(slice) ? safeGet(slice, 'items') : null;
    if (Array.isArray(items)) {
      available = true;
      for (const raw of items.slice(0, 512)) {
        if (!isObj(raw)) continue;
        const reason = str(safeGet(raw, 'reason'), 200);
        const state = str(safeGet(raw, 'state'), 40);
        // remainingWork items are lit work; smelt/compose synthetic ids are
        // not red dots, keep only numeric ids here.
        if (!/^\d+$/.test(String(safeGet(raw, 'id') ?? ''))) continue;
        const entry = redDotEntry({
          id: Number(safeGet(raw, 'id')),
          name: safeGet(raw, 'label'),
          automatic: reason === 'lit_automatic_handler' ? true
            : (reason === 'manual_only' || state === 'excluded' || state === 'unknown') ? false : null,
          state, reason,
        }, actor);
        addLit(entry);
      }
    }
  };
  try {
    if (isObj(status)) {
      consumeObject(status, null);
      consumeObject(safeGet(status, 'redDot'), null);
      consumeObject(safeGet(status, 'red_dot'), null);
      consumeObject(safeGet(status, 'redDotStatus'), null);
    }
    for (const row of rowsOf(status)) {
      const actor = actorId(row);
      consumeObject(row, actor);
      consumeObject(safeGet(row, 'redDot'), actor);
      consumeObject(safeGet(row, 'red_dot'), actor);
      consumeObject(safeGet(row, 'redDotStatus'), actor);
      // The one red-dot field /api/status really carries today:
      // redDotPending is a comma-joined string of lit ids (no classification).
      const pending = safeGet(row, 'redDotPending');
      if (typeof pending === 'string' && pending.trim()) {
        available = true;
        for (const part of pending.split(',').slice(0, 256)) {
          const id = part.trim();
          if (id) addLit(redDotEntry({ id: /^\d+$/.test(id) ? Number(id) : id }, actor));
        }
      }
    }
  } catch (_) { /* keep partial */ }
  return { lit, automatic, manual, catalogOnly, awaitingTrace, available };
}

/* ---------------- KNB ledger ---------------- */

function knbLedger(status) {
  let spentToday = null, bySource = null, excused = null;
  let watchdogEnabled = null, watchdogReason = null, halt = null;
  let available = false;
  const consume = obj => {
    if (!isObj(obj)) return;
    const spent = numOr(safeGet(obj, 'spentToday'), safeGet(obj, 'knbSpentToday'), safeGet(obj, 'totalSpentToday'));
    if (spent !== null) { spentToday = spent; available = true; }
    const by = safeGet(obj, 'bySource');
    if (isObj(by)) {
      const clean = {};
      for (const k of safeKeys(by).slice(0, 50)) {
        const v = num(safeGet(by, k));
        if (v !== null && !SECRET_KEY.test(k)) clean[str(k, 60)] = v;
      }
      if (Object.keys(clean).length) { bySource = clean; available = true; }
    }
    const wd = safeGet(obj, 'watchdog');
    if (isObj(wd)) {
      const en = boolOrNull(safeGet(wd, 'enabled'));
      if (en !== null) { watchdogEnabled = en; available = true; }
      const rs = str(safeGet(wd, 'reason'), 200);
      if (rs) watchdogReason = rs;
    }
    if (safeGet(obj, 'disabled') === true && watchdogEnabled === null) {
      // Shape of 02-scene checkSpendWatchdog() while the watchdog is off.
      watchdogEnabled = false;
      watchdogReason = watchdogReason || 'disabled';
      available = true;
    }
    const spendHalt = safeGet(obj, 'spendHalt');
    if (isObj(spendHalt)) {
      available = true;
      halt = redact({
        currency: str(safeGet(spendHalt, 'currency'), 40),
        before: num(safeGet(spendHalt, 'before')),
        after: num(safeGet(spendHalt, 'after')),
        drop: num(safeGet(spendHalt, 'drop')),
        at: num(safeGet(spendHalt, 'at')),
        reason: str(safeGet(spendHalt, 'reason'), 120),
      });
      if (halt.reason) watchdogReason = halt.reason;
    }
    if (safeGet(obj, 'spendHalted') === true) available = true;
    const ex = safeGet(obj, 'spendExcused');
    if (isObj(ex)) {
      available = true;
      excused = {
        manualCount: num(safeGet(ex, 'manualCount')),
        manualTotal: num(safeGet(ex, 'manualTotal')),
        dragonCount: num(safeGet(ex, 'dragonCount')),
        dragonTotal: num(safeGet(ex, 'dragonTotal')),
      };
    }
    const watch = safeGet(obj, 'spendWatch');
    if (isObj(watch) && (safeGet(watch, 'ingotSeen') !== undefined || safeGet(watch, 'xjSeen') !== undefined)) {
      available = true;
    }
  };
  try {
    if (isObj(status)) {
      consume(status);
      consume(safeGet(status, 'knb'));
      consume(safeGet(status, 'spend'));
      consume(safeGet(status, 'noTouch'));
      consume(safeGet(status, 'spendWatchdog'));
    }
    for (const row of rowsOf(status)) {
      consume(safeGet(row, 'knb'));
      consume(safeGet(row, 'spend'));
      consume(safeGet(row, 'noTouch'));
      consume(safeGet(row, 'spendWatchdog'));
    }
  } catch (_) { /* keep partial */ }
  // No ledger exists in the real status today: spentToday/bySource stay
  // null and available stays false unless a caller supplied real fields.
  // Human label so the UI never prints the raw watchdog object. enabled
  // null + no ledger data means the status carries no watchdog control
  // surface at all (read-only panel), not "unknown JSON".
  const watchdogLabel = watchdogEnabled === true
    ? 'BẬT'
    : watchdogEnabled === false
      ? (watchdogReason === 'disabled' ? 'Tắt (đang tắt chủ đích)' : 'Tắt')
      : 'Tắt (chưa có API điều khiển)';
  return {
    spentToday,
    bySource,
    watchdog: { enabled: watchdogEnabled, reason: watchdogReason, label: watchdogLabel },
    halt,
    excused,
    available,
  };
}

/* ---------------- alerts ---------------- */

const ALERT_CHANNELS = ['windows', 'telegram', 'none'];
function validateAlertConfig(cfg) {
  if (cfg === null || cfg === undefined) {
    return { ok: true, errors: [], config: { channel: 'none', enabled: false } };
  }
  if (!isObj(cfg)) return { ok: false, errors: ['config phải là object'], config: null };
  const errors = [];
  const allowed = new Set(['channel', 'enabled', 'chatId', 'minSeverity', 'configured']);
  for (const key of safeKeys(cfg)) {
    if (SECRET_KEY.test(key)) {
      errors.push('không nhận/lưu trường bí mật: ' + key + ' (token phải nằm ở vault/kênh riêng)');
    } else if (!allowed.has(key)) {
      errors.push('trường không hỗ trợ: ' + key);
    }
  }
  const channel = typeof safeGet(cfg, 'channel') === 'string'
    ? safeGet(cfg, 'channel').trim().toLowerCase() : 'none';
  if (!ALERT_CHANNELS.includes(channel)) {
    errors.push('channel chỉ nhận windows|telegram|none');
  }
  const minSeverity = safeGet(cfg, 'minSeverity');
  if (minSeverity !== undefined && !['critical', 'warn', 'info'].includes(minSeverity)) {
    errors.push('minSeverity chỉ nhận critical|warn|info');
  }
  const chatId = safeGet(cfg, 'chatId');
  if (chatId !== undefined && chatId !== null
    && !(typeof chatId === 'string' && /^@?[A-Za-z0-9_-]{1,64}$/.test(chatId))
    && !Number.isSafeInteger(chatId)) {
    errors.push('chatId không hợp lệ');
  }
  if (errors.length) return { ok: false, errors, config: null };
  const config = { channel, enabled: safeGet(cfg, 'enabled') !== false && channel !== 'none' };
  if (chatId !== undefined && chatId !== null) config.chatId = chatId;
  if (minSeverity !== undefined) config.minSeverity = minSeverity;
  if (safeGet(cfg, 'configured') !== undefined) config.configured = safeGet(cfg, 'configured') === true;
  return { ok: true, errors: [], config };
}

function alertCenter(status, config, opts) {
  const validation = validateAlertConfig(config);
  const cfg = validation.ok ? validation.config : { channel: 'none', enabled: false };
  const minRank = SEVERITY_RANK[cfg.minSeverity] ?? SEVERITY_RANK.warn;
  const alerts = buildIncidents(status, opts)
    .filter(i => SEVERITY_RANK[i.severity] <= minRank)
    .map(i => ({
      severity: i.severity, actor: i.actor, module: i.module,
      reason: i.reason, reasonVi: i.reasonVi, sinceMs: i.sinceMs, detail: i.detail,
    }));
  // windows toast needs no secret; telegram is configured only when the
  // caller asserts the secret lives elsewhere (configured:true) — this
  // layer never receives or stores a token.
  const configured = cfg.channel === 'windows'
    ? cfg.enabled === true
    : cfg.channel === 'telegram'
      ? cfg.enabled === true && cfg.configured === true
      : false;
  return {
    channel: cfg.channel,
    configured,
    valid: validation.ok,
    errors: validation.errors,
    alerts,
  };
}

/* ---------------- timeline ---------------- */

function timeline(status) {
  const events = [];
  const reference = num(isObj(status) ? safeGet(status, 'at') : null) ?? Date.now();
  const refDay = new Date(reference);
  const sameDay = at => {
    const d = new Date(at);
    return d.getFullYear() === refDay.getFullYear()
      && d.getMonth() === refDay.getMonth() && d.getDate() === refDay.getDate();
  };
  const add = (at, kind, label, actor) => {
    const ts = num(at) ?? (typeof at === 'string' ? num(Date.parse(at)) : null);
    if (ts === null || ts <= 0 || !sameDay(ts)) return;
    if (events.length >= 500) return;
    events.push({
      at: ts,
      kind: str(kind, 60) || 'event',
      label: str(label, 300) || 'chưa có',
      actor: actor === null || actor === undefined ? null : str(actor, 40),
    });
  };
  try {
    // Caller-supplied log shapes: console-log entries {at,level,text},
    // generic {at|ts|time, kind|type|level, label|message|text}.
    const lists = [];
    if (isObj(status)) {
      for (const key of ['log', 'events', 'history', 'timeline', 'console']) {
        const v = safeGet(status, key);
        if (Array.isArray(v)) lists.push(v);
        else if (isObj(v) && Array.isArray(safeGet(v, 'events'))) lists.push(safeGet(v, 'events'));
      }
    }
    for (const list of lists) {
      for (const e of list.slice(0, 1000)) {
        if (!isObj(e)) continue;
        add(
          safeGet(e, 'at') ?? safeGet(e, 'ts') ?? safeGet(e, 'time'),
          safeGet(e, 'kind') ?? safeGet(e, 'type') ?? safeGet(e, 'level'),
          safeGet(e, 'label') ?? safeGet(e, 'message') ?? safeGet(e, 'text'),
          safeGet(e, 'actor'),
        );
      }
    }
    const ops = opsOf(status);
    if (ops) {
      const git = safeGet(ops, 'lastGitCheck');
      if (isObj(git)) add(safeGet(git, 'at'), 'git_check', 'Kiểm tra Git: ' + (str(safeGet(git, 'status'), 40) || 'chưa có'), null);
      const recovery = safeGet(ops, 'recoveryHistory');
      if (Array.isArray(recovery)) {
        for (const r of recovery.slice(0, 50)) {
          if (isObj(r)) add(safeGet(r, 'at'), 'recovery', 'Hồi phục ' + (num(safeGet(r, 'recoveryMs')) ?? 'chưa có') + 'ms', null);
        }
      }
      const plannerHistory = safeGet(ops, 'plannerHistory');
      if (Array.isArray(plannerHistory)) {
        for (const r of plannerHistory.slice(0, 50)) {
          if (isObj(r)) add(safeGet(r, 'at'), 'planner', 'Planner ' + (safeGet(r, 'enable') === true ? 'đủ điều kiện live' : 'chưa live'), null);
        }
      }
      for (const key of ['pending', 'failed']) {
        const v = safeGet(ops, key);
        if (isObj(v) && safeGet(v, 'at')) {
          add(safeGet(v, 'at'), 'ops_' + key, (key === 'pending' ? 'Update chờ: ' : 'Update quarantine: ') + (str(safeGet(v, 'sha'), 20) || 'chưa có'), null);
        }
      }
    }
    for (const row of rowsOf(status)) {
      const actor = actorId(row);
      const fh = safeGet(row, 'freezeHeal');
      const last = isObj(fh) ? safeGet(fh, 'lastAction') : null;
      if (isObj(last) && safeGet(last, 'at')) {
        add(safeGet(last, 'at'), 'freeze_heal', 'Sửa đơ: ' + (str(safeGet(last, 'action'), 80) || 'chưa có'), actor);
      }
    }
  } catch (_) { /* keep partial */ }
  events.sort((a, b) => a.at - b.at);
  // /api/status carries no event log; without caller-supplied log/ops
  // timestamps this is honestly empty.
  return { available: events.length > 0, events };
}

/* ---------------- trace bundle ---------------- */

function byteLen(value) {
  try {
    const json = JSON.stringify(value);
    return typeof Buffer !== 'undefined' ? Buffer.byteLength(json, 'utf8') : json.length;
  } catch (_) { return Infinity; }
}
function linhLungOf(status, rows) {
  const out = [];
  const pick = (obj, actor) => {
    if (!isObj(obj)) return;
    const entry = safeGet(obj, 'entry');
    out.push(redact({
      actor,
      enabled: boolOrNull(safeGet(obj, 'enabled')),
      on: boolOrNull(safeGet(obj, 'on')),
      reason: str(safeGet(obj, 'reason') ?? safeGet(obj, 'r'), 300),
      manualStopped: boolOrNull(safeGet(obj, 'manualStopped')),
      questFirstDeferred: boolOrNull(safeGet(obj, 'questFirstDeferred')),
      entryDecision: str(safeGet(obj, 'entryDecision'), 80),
      power: num(safeGet(obj, 'power')),
      recommended: num(safeGet(obj, 'recommended')),
      autoArmBlocked: str(safeGet(obj, 'autoArmBlocked'), 120),
      entry: isObj(entry) ? {
        floor: num(safeGet(entry, 'floor')),
        scene: num(safeGet(entry, 'scene')),
        pendingFloor: num(safeGet(entry, 'pendingFloor')),
        pendingAgeMs: num(safeGet(entry, 'pendingAgeMs')),
        attempts: num(safeGet(entry, 'attempts')),
        confirmedEnters: num(safeGet(entry, 'confirmedEnters')),
        reason: str(safeGet(entry, 'reason'), 160),
        argVerified: boolOrNull(safeGet(entry, 'argVerified')),
        allowKNB: boolOrNull(safeGet(entry, 'allowKNB')),
      } : null,
    }));
  };
  if (isObj(status)) pick(safeGet(status, 'linhLung') ?? safeGet(status, 'linh_lung'), null);
  for (const row of rows) {
    const actor = actorId(row);
    const direct = safeGet(row, 'linhLung') ?? safeGet(row, 'linh_lung') ?? safeGet(row, 'll');
    if (isObj(direct)) { pick(direct, actor); continue; }
    const modules = safeGet(row, 'modules');
    if (Array.isArray(modules)) {
      const mod = modules.find(m => isObj(m)
        && (safeGet(m, 'g') === 'KVPV_LINHLUNG_TH' || safeGet(m, 'id') === 'KVPV_LINHLUNG_TH'));
      if (mod) pick({ on: safeGet(mod, 'on'), r: safeGet(mod, 'r') }, actor);
    }
  }
  return out.length ? out : null;
}

function buildTraceBundle(status, opts) {
  const o = isObj(opts) ? opts : {};
  const maxBytes = Math.min(1024 * 1024, Math.max(1024, num(safeGet(o, 'maxBytes')) ?? TRACE_MAX_BYTES));
  const rows = rowsOf(status);
  const scheduler = {};
  let hasScheduler = false;
  for (const row of rows) {
    const sch = schedulerOfRow(row);
    scheduler[actorId(row) || 'unknown'] = sch ? redact(sch) : null;
    if (sch) hasScheduler = true;
  }
  const bundle = {
    generatedAt: new Date(num(safeGet(o, 'now')) ?? Date.now()).toISOString(),
    build: buildOf(status, rows),
    scheduler: rows.length ? scheduler : (isObj(status) && isObj(safeGet(status, 'scheduler')) ? redact(safeGet(status, 'scheduler')) : null),
    ops: opsOf(status) ? redact(opsOf(status)) : null,
    actors: rows.map(row => redact(row)),
    linhLung: linhLungOf(status, rows),
    incidents: buildIncidents(status).slice(0, 50),
    truncated: false,
  };
  if (!hasScheduler && rows.length && !isObj(bundle.scheduler)) bundle.scheduler = null;
  if (byteLen(bundle) <= maxBytes) return bundle;
  bundle.truncated = true;
  // Deterministic shrink: drop bulky projections first, then cap modules,
  // then drop trailing actors. Identity fields survive longest.
  const shrinkSteps = [
    actors => actors.map(a => {
      if (!isObj(a)) return a;
      const { ctx, priority, pkgInfo, skillPackage, skill, ...rest } = a;
      return rest;
    }),
    actors => actors.map(a => (isObj(a) && Array.isArray(a.modules)
      ? { ...a, modules: a.modules.slice(0, 60) } : a)),
    actors => actors.map(a => (isObj(a) && Array.isArray(a.modules)
      ? { ...a, modules: a.modules.slice(0, 20) } : a)),
    actors => actors.map(a => (isObj(a)
      ? { actor: a.actor ?? null, name: a.name ?? null, buildId: a.buildId ?? null, loaded: a.loaded ?? null, isDead: a.isDead ?? null, map: a.map ?? null, scheduler: a.scheduler ?? null, modules: Array.isArray(a.modules) ? a.modules.slice(0, 10) : [] }
      : a)),
  ];
  for (const step of shrinkSteps) {
    bundle.actors = step(bundle.actors);
    if (byteLen(bundle) <= maxBytes) return bundle;
  }
  while (bundle.actors.length > 1 && byteLen(bundle) > maxBytes) bundle.actors.pop();
  if (byteLen(bundle) > maxBytes) {
    bundle.incidents = bundle.incidents.slice(0, 10);
    bundle.ops = bundle.ops ? { at: bundle.ops.at ?? null, health: bundle.ops.health ?? null } : null;
  }
  while (bundle.actors.length > 0 && byteLen(bundle) > maxBytes) bundle.actors.pop();
  return bundle;
}

/* ---------------- daily report ---------------- */

function dailyReport(status, opts) {
  const rows = rowsOf(status);
  const scheduler = {};
  for (const row of rows) {
    const sch = schedulerOfRow(row);
    scheduler[actorId(row) || 'unknown'] = sch ? redact(sch) : null;
  }
  return redact({
    generatedAt: new Date(num(isObj(status) ? safeGet(status, 'at') : null) ?? Date.now()).toISOString(),
    build: buildOf(status, rows),
    actors: rows.map(row => ({
      actor: actorId(row),
      name: str(safeGet(row, 'name'), 80),
      loaded: boolOrNull(safeGet(row, 'loaded')),
      isDead: boolOrNull(safeGet(row, 'isDead')),
      map: str(safeGet(row, 'map'), 120),
      buildId: str(safeGet(row, 'buildId'), 40),
      activeCount: num(safeGet(row, 'activeCount')),
      total: num(safeGet(row, 'total')),
      dailyJob: str(safeGet(row, 'dailyJob'), 120),
      redDotPending: str(safeGet(row, 'redDotPending'), 200),
    })),
    incidents: buildIncidents(status, opts),
    scheduler: rows.length ? scheduler : null,
    health: healthSample(status),
    redDot: redDotCenter(status),
    knb: knbLedger(status),
    ops: opsOf(status) ? redact(opsOf(status)) : null,
    timeline: timeline(status),
    linhLung: linhLungOf(status, rows),
  });
}

function fmtNum(v, suffix = '') {
  return v === null || v === undefined ? 'chưa có' : String(v) + suffix;
}
function dailyReportText(status) {
  const r = dailyReport(status);
  const lines = [];
  lines.push('Báo cáo ngày KVPV — ' + r.generatedAt);
  lines.push('Build: ' + (r.build || 'chưa có'));
  lines.push('Nhân vật: ' + (r.actors.length
    ? r.actors.map(a => (a.name || a.actor || 'chưa có')
      + ' [' + fmtNum(a.activeCount) + '/' + fmtNum(a.total) + ' module'
      + (a.isDead ? ', đã chết' : '') + (a.loaded === false ? ', chưa nạp' : '')
      + ', map ' + (a.map || 'chưa có') + ']').join('; ')
    : 'chưa có'));
  const counts = { critical: 0, warn: 0, info: 0 };
  let rawTotal = 0;
  for (const i of r.incidents) { counts[i.severity] += i.count || 1; rawTotal += i.count || 1; }
  lines.push('Sự cố: ' + rawTotal + ' (' + r.incidents.length + ' nhóm'
    + ', critical ' + counts.critical + ', warn ' + counts.warn + ', info ' + counts.info + ')');
  for (const i of r.incidents.slice(0, 20)) {
    lines.push('- [' + i.severity + '] ' + (i.actor || 'hệ thống')
      + ((i.count || 1) > 1 ? ' ×' + i.count : '')
      + (i.modules && i.modules.length ? ' · ' + i.modules.join(', ') : i.module ? ' · ' + i.module : '')
      + ': ' + i.reasonVi
      + (i.detail && i.detail !== i.reasonVi && (i.count || 1) === 1 ? ' (' + i.detail + ')' : ''));
  }
  lines.push('Sức khỏe lập lịch: tick p95 ' + fmtNum(r.health.tickP95, 'ms')
    + ', drift ' + fmtNum(r.health.driftMs, 'ms')
    + ', hàng đợi ' + fmtNum(r.health.queueDepth)
    + ', hoãn ' + fmtNum(r.health.deferred));
  lines.push(r.redDot.available
    ? 'Chấm đỏ: sáng ' + r.redDot.lit.length
      + ', tự động ' + r.redDot.automatic.length
      + ', thủ công ' + r.redDot.manual.length
      + ', catalog-only ' + r.redDot.catalogOnly.length
      + ', chờ trace ' + r.redDot.awaitingTrace.length
    : 'Chấm đỏ: chưa có dữ liệu');
  lines.push(r.knb.available
    ? 'KNB: đã tiêu hôm nay ' + fmtNum(r.knb.spentToday)
      + ', watchdog ' + r.knb.watchdog.label
      + (r.knb.watchdog.reason && r.knb.watchdog.reason !== 'disabled' ? ' (' + r.knb.watchdog.reason + ')' : '')
    : 'KNB: chưa có dữ liệu (status hiện tại không có sổ KNB)');
  const opsHealth = r.ops && isObj(r.ops.health) ? r.ops.health : null;
  lines.push('Ops: ' + (opsHealth
    ? (opsHealth.level || 'chưa có') + ' — ' + (opsHealth.line || 'chưa có')
    : r.ops ? 'có snapshot, chưa có health' : 'chưa có'));
  lines.push(r.timeline.available
    ? 'Dòng thời gian hôm nay: ' + r.timeline.events.length + ' sự kiện'
    : 'Dòng thời gian hôm nay: chưa có dữ liệu log');
  if (Array.isArray(r.linhLung) && r.linhLung.length) {
    for (const ll of r.linhLung) {
      lines.push('Linh Lung' + (ll.actor ? ' (' + ll.actor + ')' : '') + ': '
        + (ll.reason ? reasonVi(ll.reason) : 'chưa có lý do')
        + (ll.entry && ll.entry.argVerified === false ? ' · arg2 chưa xác minh, giữ fail-closed' : ''));
    }
  }
  return lines.join('\n');
}

module.exports = {
  redact,
  buildIncidents,
  buildTraceBundle,
  schedulerPreset,
  healthSample,
  topExpensive,
  redDotCenter,
  knbLedger,
  alertCenter,
  validateAlertConfig,
  timeline,
  dailyReport,
  dailyReportText,
};
