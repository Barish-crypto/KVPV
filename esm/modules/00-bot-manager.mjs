/* KVPV V1 - internal manager bot.
 * Chuyên gia đăng ký vai trò hẹp; manager chỉ phân việc và chống quá tải.
 * Không gọi combat(), selectSkill(), moveTo(), RPC, không chọn target, không giữ lane.
 * Không tạo timer; hết hạn được dọn lazily khi delegate/status/finish được gọi.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Tiện ích nhỏ: clampInt, kindOf, ownsOf, snapshot, record, expireStale
 *   2. Bảng tier / rank / priority (tierOf, orderByTier, effectivePriority)
 *   3. Lập kế hoạch việc (planJobs)
 *   4. Việc còn lại + trọng tài (shadowRemainingWork, arbitrateWork, liveRemainingWork)
 *   5. Theo dõi hoàn tất (observeWorkCompletion, observeWorkItems)
 *   6. contextSummary + xác nhận quyết định planner
 *   7. Khóa / lease (liveReservation, acquire, release, canRun, leaseStatus)
 *   8. Attribution + reward guard
 *   9. API bot: register, delegate, finish, revoke
 *   10. Sức khỏe: registerHealth, heartbeat, netStatus, sweepNet, sweepGameClock
 *   11. status + stop
 *   12. Planner: registerPlanner, planNext, plannerStatus
 *   13. initialize + KVPV_ATTRIBUTION / KVPV_BOT_MANAGER
 */
'use strict';
const W = globalThis;
const MAX_ROLES = 24;
const MAX_HISTORY = 24;
const STALE_MS = 30000;
const MAX_OWNS = 12;
const MAX_KIND = 160;
const registry = new Map();
const inflight = new Map();
const counters = {accepted: 0, rejected: 0, completed: 0, failed: 0, stale: 0};
let seq = 0;
let history = [];
const plannerDecisions = [];
const workPending = new Map();
const workEstimates = new Map();
try {
  const saved = JSON.parse(W.localStorage?.getItem('kvpv.planner.work.v1') || '[]');
  if (Array.isArray(saved)) for (const [key, est] of saved.slice(0, 256)) {
    const n = Math.floor(Number(est?.n)), d = Number(est?.durationMs);
    if (typeof key === 'string' && key && n > 0 && n <= 10000 && d > 0 && d <= 86400000)
      workEstimates.set(key.slice(0, 100),
        {n, durationMs: d, expectedValue: Number(est.expectedValue) || 1});
  }
} catch (_) {}
/* ---- [1] Tiện ích nhỏ: clampInt, kindOf, ownsOf, snapshot, record, expireStale ---- */
function clampInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(n)));
}
function kindOf(task) {
  const kind = typeof task === 'string' ? task : task?.kind;
  return typeof kind === 'string' && kind.trim() ? kind.trim().slice(0, MAX_KIND) : '';
}
function ownsOf(spec) {
  if (!Array.isArray(spec.owns)) return [];
  const out = [];
  for (const value of spec.owns) {
    if (typeof value === 'string' && value.trim()) {
      out.push(value.trim().slice(0, MAX_KIND));
      if (out.length >= MAX_OWNS) break;
    }
  }
  return out;
}
function snapshot(spec) {
  return {id: spec.id, role: spec.role, owns: [...spec.owns], capacity: spec.capacity,
    minIntervalMs: spec.minIntervalMs, active: spec.active, done: spec.done,
    failed: spec.failed, rejected: spec.rejected, registeredAt: spec.registeredAt};
}
function record(entry) {
  history.push({at: Date.now(), ...entry});
  if (history.length > MAX_HISTORY) history.splice(0,history.length-MAX_HISTORY);
}
function expireStale(now) {
  for (const [taskId, item] of inflight) {
    if (item.startedAt > now) item.startedAt = now;
    if (now - item.startedAt < STALE_MS) continue;
    const spec = registry.get(item.id);
    if (spec) spec.active = Math.max(0, spec.active - 1);
    inflight.delete(taskId);
    counters.stale = Math.min(counters.stale + 1, 1e9);
    record({taskId, by: item.id, role: item.role, kind: item.kind, ok: false, reason: 'stale'});
  }
}
// --- Module priority: everything is P1 (Abigail, 2026-12-20) --------------
// "tao muốn để tất cả P1": no module or job sits in P2/P3 anymore. Order
// inside P1 comes from MODULE_RANK below (safety 0 < timed/popup 10 <
// cast 20 < daily/quest 30 < red-dot 35 < farm 40 < supervisors 45 <
// misc 50) plus aging/EDF boosts, so daily/quest still runs before
// red-dot and timed events still preempt both. Unknown files are P1 at
// the misc rank. Manual profile off always wins: priority orders work,
// it never starts a module the user turned off, and the seven no-touch
// systems stay locked in their own handlers regardless of rank. The
// empty 2/3 lists keep the tiers()/status shape monitors already read.
const MODULE_TIERS = Object.freeze({
  1: Object.freeze([
    '00-account-policy.js','00-boss-recovery.js','00-bot-manager.js','00-daily-clock.js','00-native-adapter.js',
    '00-far-scope.js','00-manual-entry-policy.js','00-material-reserve.js','00-preflight.js',
    '00-skill-async-observer.js','00-skill-pacing.js','00-spending-policy.js','00-thienquan-scope.js',
    '00-tq-basic-profile.js','01-parallel-actions.js','01-quest-priority.js','02-scene.js','03-daily-core.js','06-range.js',
    '07-hitrun-compat.js','07-tuyet-hoc.js','08-range-evidence.js','09-combat-engine.js',
    '09-modes.js','09-range-keeper310.js','09-tq-ma-than.js','11-auto-tianquan.js',
    '12-basic-outside.js','13-transform-skills.js','16-phu-van-th.js','17-linh-lung-th.js','20-daily-trial.js',
    '18-supervisors.js','22-confirm-popups.js','32-combat-stall.js','32-xa-menh-lv2-cd0.js',
    '43-context-brain.js','44-red-navigator.js','50-companion-combat.js','51-demon-king-recovery.js','59-road-cadence.js',
    '62-event-priority.js','71-kiem-khieu-basic.js','86-xianfu-tasks.js','88-lilian-team-rewards.js','71-kiem-khieu.js','72-desktop-control.js',
    '73-frame-click.js','74-tien-ton-native-auto.js','75-dragon-boat-auto.js','79-mathan-rage.js',
    '82-move-visual99.js','83-movement-observer.js','84-basic310-universal.js','86-dinh-cao-basic-combo.js',
    '90-self-invincibility.js','93-freeze-heal.js','99-manual-entry.js',
    // Daily activities are P1 (Abigail 2026-12-19): everything that
    // resets/runs daily outranks background upgrades and scans.
    '14-eight-floor.js','15-honor-targets.js','16-strongest-team.js','23-beast-island.js',
    '24-summon-boss.js','25-rune-boss.js','34-co-bao-native.js','48-guild-boss.js',
    '49-adventure.js','55-crystal-capture.js','58-idle-daily.js','63-peak-completion.js',
    '65-marry-arena.js','79-honghoang-map-ready.js','80-diet-tho-hao-auto.js','85-le-hoi-khu-thu-boss.js',
    '86-tien-duyen-dai-chien.js','99-z-pb-boss-daily.js','31-cuu-tieu-lenh.js','41-season-rewards.js',
    '56-free-treasure.js','57-free-daily-bag.js','60-quiz-auto.js','61-peak-chest.js',
    '64-eight-chest.js','66-pet-travel.js','67-login-streak.js','68-festival-free.js',
    '69-marry-rewards.js','70-four-worship.js','89-free-daily-sign.js','91-free-tq-rewards.js',
    // Former P2/P3, now P1 like everything else (Abigail, 2026-12-20);
    // their in-P1 order is MODULE_RANK / misc rank 50.
    '03-timeline.js','00-learning.js',
    '04-engine.js','05-event-manager.js','09-boss-unified.js',
    '38-reborn-executors.js',
    '45-monster-plate.js','46-team-coordinator.js','47-boss-team.js',
    '62-resume-stage.js',
    '01-red-dot-module.js',
    '00-boss-session.js','00-combat-metrics.js','00-territory-loot.js','10-experimental-boost.js',
    '19-account-features.js','21-quick-use.js','26-fabao-fast.js','27-craft-low.js',
    '28-appearance-auto.js','29-quest-goals.js','30-tienvi-goals.js',
    '31-four-async-scans.js','31-map-task-radar.js','31-skill-rewards.js','33-progress-planner.js',
    '34-fabao-treasure.js','35-equipment-treasure.js','37-reborn-goals.js','40-soul-stone-fast.js',
    '42-world-eye.js','52-item-trace.js',
    '72-bag-open-session.js','87-crossserver-achievements.js',
    '00-module-scenarios.js',
  ]),
  2: Object.freeze([]),
  3: Object.freeze([]),
});
const TIER_OF = new Map();
for (const [tier, files] of Object.entries(MODULE_TIERS))
  for (const file of files) TIER_OF.set(file, Number(tier));
/* ---- [2] Bảng tier / rank / priority ---- */
function tierOf(file) {
  return TIER_OF.get(String(file ?? '')) ?? 1; // all P1, unknown included
}
// Rank inside P1 (the only ordering now that everything is P1):
// quest-first is a hard gate, so its owners must outrank the far-ring/farm
// scene holders they gate (live: farm once held ~12min).
// Rank bands: safety/context 0 < big timed events 5 < daily trial 6
// (Abigail 2026-12-21: thi luyen ngay uu tien len dau; only a timed big
// event that would be lost by waiting stays above it) < popup 10 <
// cast 08/50 20 < remaining-work owners quest/daily/mail/parallel/88/04/team 30
// < red-dot 35 (daily/quest before red-dot, Abigail 2026-12-20)
// < far-ring/farm 40 < supervisors 45 < misc 50. 59 before 12, 83 before 82.
// Timed events still preempt quest/daily/red-dot. 08/50 always-on.
const MODULE_RANK = new Map([
  ['43-context-brain.js', 0], ['02-scene.js', 0], ['72-desktop-control.js', 0],
  ['22-confirm-popups.js', 10], ['00-spending-policy.js', 0],
  ['00-account-policy.js', 0], ['00-preflight.js', 0],
  // Big timed events first (Abigail, 2026-12-20: "sự kiện lớn phải ưu
  // tiên hàng đầu, hơn cả train"): event reservation/executors sit at
  // rank 5, above popup/cast/daily/red-dot/far-ring train/farm. Only
  // safety/context/spending (0) stays above them.
  ['62-event-priority.js', 5], ['03-timeline.js', 5],
['75-dragon-boat-auto.js', 5],
  ['74-tien-ton-native-auto.js', 5], ['60-quiz-auto.js', 5],
  ['86-tien-duyen-dai-chien.js', 5], ['85-le-hoi-khu-thu-boss.js', 5],
  ['14-eight-floor.js', 5], ['71-kiem-khieu.js', 5],
  ['08-range-evidence.js', 20], ['50-companion-combat.js', 20],
  ['01-quest-priority.js', 30], ['03-daily-core.js', 30],
  ['20-daily-trial.js', 6], ['01-red-dot-module.js', 35], // trial rank6 Abigail 2026-12-21
  ['44-red-navigator.js', 30], ['01-parallel-actions.js', 30],
  ['88-lilian-team-rewards.js', 30], ['86-xianfu-tasks.js', 30], ['04-engine.js', 30],
  ['46-team-coordinator.js', 30],
  ['15-honor-targets.js', 30], ['16-strongest-team.js', 30],
  ['23-beast-island.js', 30], ['24-summon-boss.js', 30], ['25-rune-boss.js', 30],
  ['34-co-bao-native.js', 30], ['48-guild-boss.js', 30], ['49-adventure.js', 30],
  ['55-crystal-capture.js', 30], ['58-idle-daily.js', 30], ['63-peak-completion.js', 30],
  ['65-marry-arena.js', 30], ['79-honghoang-map-ready.js', 30], ['80-diet-tho-hao-auto.js', 30],
  ['99-z-pb-boss-daily.js', 30],
  ['31-cuu-tieu-lenh.js', 30], ['41-season-rewards.js', 30], ['56-free-treasure.js', 30],
  ['57-free-daily-bag.js', 30], ['61-peak-chest.js', 30],
  ['64-eight-chest.js', 30], ['66-pet-travel.js', 30], ['67-login-streak.js', 30],
  ['68-festival-free.js', 30], ['69-marry-rewards.js', 30], ['70-four-worship.js', 30],
  ['89-free-daily-sign.js', 30], ['91-free-tq-rewards.js', 30],
  ['59-road-cadence.js', 39],
  ['11-auto-tianquan.js', 40], ['12-basic-outside.js', 40],
  ['16-phu-van-th.js', 40], ['17-linh-lung-th.js', 40],
  ['18-supervisors.js', 45],
  ['83-movement-observer.js', 49], ['82-move-visual99.js', 50],
  ['07-tuyet-hoc.js', 50], ['09-combat-engine.js', 50],
  ['09-range-keeper310.js', 50], ['84-basic310-universal.js', 50],
  // Misc sub-bands by taxonomy layer (lane11 round 12): the 58 modules
  // without an explicit rank shared misc 50. Sub-band 50+L0..57+L7
  // orders infra/core before goal/scan inside misc without touching
  // any existing band (all stay below supervisors 45 in priority).
  ['00-boss-recovery.js', 53],
  ['00-boss-session.js', 53],
  ['00-bot-manager.js', 51],
  ['00-combat-metrics.js', 53],
  ['00-daily-clock.js', 51],
  ['00-far-scope.js', 52],
  ['00-learning.js', 51],
  ['00-manual-entry-policy.js', 50],
  ['00-material-reserve.js', 50],
  ['00-module-scenarios.js', 51],
  ['00-native-adapter.js', 51],
  ['00-skill-async-observer.js', 53],
  ['00-skill-pacing.js', 53],
  ['00-territory-loot.js', 52],
  ['00-thienquan-scope.js', 52],
  ['00-tq-basic-profile.js', 52],
  ['05-event-manager.js', 51],
  ['06-range.js', 52],
  ['07-hitrun-compat.js', 53],
  ['09-boss-unified.js', 53],
  ['09-modes.js', 55],
  ['09-tq-ma-than.js', 53],
  ['10-experimental-boost.js', 53],
  ['13-transform-skills.js', 53],
  ['19-account-features.js', 50],
  ['21-quick-use.js', 56],
  ['26-fabao-fast.js', 55],
  ['27-craft-low.js', 55],
  ['28-appearance-auto.js', 55],
  ['29-quest-goals.js', 55],
  ['30-tienvi-goals.js', 55],
  ['31-four-async-scans.js', 55],
  ['31-map-task-radar.js', 52],
  ['31-skill-rewards.js', 53],
  ['32-combat-stall.js', 53],
  ['32-xa-menh-lv2-cd0.js', 53],
  ['33-progress-planner.js', 51],
  ['34-fabao-treasure.js', 55],
  ['35-equipment-treasure.js', 55],
  ['37-reborn-goals.js', 55],
  ['38-reborn-executors.js', 55],
  ['40-soul-stone-fast.js', 55],
  ['42-world-eye.js', 52],
  ['45-monster-plate.js', 55],
  ['47-boss-team.js', 53],
  ['51-demon-king-recovery.js', 55],
  ['52-item-trace.js', 56],
  ['62-resume-stage.js', 52],
  ['71-kiem-khieu-basic.js', 53],
  ['71-kiem-khieu.js', 53],
  ['72-bag-open-session.js', 56],
  ['73-frame-click.js', 50],
  ['79-mathan-rage.js', 53],
  ['86-dinh-cao-basic-combo.js', 53],
  ['87-crossserver-achievements.js', 57],
  ['90-self-invincibility.js', 53],
  ['93-freeze-heal.js', 51],
  ['99-manual-entry.js', 50],
]);
function rankOf(file) {
  return MODULE_RANK.get(String(file ?? '')) ?? 50;
}
const PRIORITY_CACHE = new Map();
function priorityOf(file) {
  const name = String(file ?? '');
  let value = PRIORITY_CACHE.get(name);
  if (value === undefined) {
    value = tierOf(name) * 100 + rankOf(name);
    if (PRIORITY_CACHE.size < 512) PRIORITY_CACHE.set(name, value);
  }
  return value;
}
function tiers() {
  return {1: [...MODULE_TIERS[1]], 2: [...MODULE_TIERS[2]], 3: [...MODULE_TIERS[3]]};
}
// Stable P1 rank ordering for start (best rank first) / stop (reverse).
function orderByTier(files, descending = false) {
  // Stop order must be the exact reverse of start order, ties included:
  // a stable descending sort kept same-priority modules in start order,
  // so a dependent started later stopped after its dependency.
  // Deterministic tie-break (lane11 round 11): 58/125 modules share the
  // misc rank 50, so start order among them depended on schema key
  // order. Filename tie-break makes every permutation of the same set
  // start identically; stop remains the exact reverse.
  const prio = new Map();
  for (const file of files) if (!prio.has(file)) prio.set(file, priorityOf(file));
  const ordered = [...files].sort((a, b) =>
    prio.get(a) - prio.get(b) || String(a).localeCompare(String(b)));
  return descending ? ordered.reverse() : ordered;
}
// Shared-resource leases: one holder per resource ('scene', 'movement',
// 'ui', 'progression', ...). A better P1 rank preempts a worse-rank
// holder; same rank is first-come until expiry. No timer: lazy expiry,
// matching the rest of this manager.
// Aging + EDF (Abigail 2026-12-19): a waiter denied a lease gains
// effective priority the longer it waits (-5 per minute, capped -35), so no
// daily module starves behind same-rank peers. A caller with a deadline
// (timed event/expiring reward) passes deadlineMs; the closer the deadline,
// the larger the EDF boost (up to -30 inside 10 minutes). Boosts only
// reorder the queue; nothing is blocked or throttled. The boost floor is
// 111 for modules below the timed band (rank 10 = priority 110), so an aged
// or near-deadline daily can preempt cast/same-rank holders but never a
// timed-event or safety holder; safety/timed modules keep their own base
// priority as floor (never raised). Aging credit needs continuous waiting:
// a waiter that stops polling for over 2 minutes loses its credit instead
// of returning hours later with a full boost.
const waiters = new Map();
const WAITER_CREDIT_MS = 120000;
function waiterKey(resource, file) {
  return String(resource ?? '').trim().slice(0, 64) + '|' + String(file ?? '').trim().slice(0, 80);
}
// Default EDF deadline (lane11 orchestration round 4): EDF shipped with
// no production caller passing deadlineMs, so the boost never fired.
// The one deadline every daily/quest module shares is the 05:00
// Asia/Saigon reset -- work not finished by then is lost. Derive it
// centrally for P1 rank-30 (daily/quest/trial/parallel/navigator)
// files when the caller passes none; explicit deadlineMs always wins,
// red-dot (rank 35) and cast/safety bands are untouched.
function defaultDeadlineMs(file, now) {
  const name = String(file ?? '').trim();
  if (rankOf(name) !== 30 || tierOf(name) !== 1) return null;
  try {
    const at = Number(W.KVPV_DAILY_CLOCK?.nextResetAt?.(now));
    if (Number.isFinite(at) && at > now) return at;
  } catch (_) {}
  const DAY = 86400000, OFFSET = 2 * 3600000;
  return (Math.floor((now + OFFSET) / DAY) + 1) * DAY - OFFSET;
}
function effectivePriority(file, resource = 'scene', deadlineMs = null, now = Date.now()) {
  const base = priorityOf(String(file ?? '').trim());
  let priority = base;
  const key = waiterKey(resource, file);
  const waiter = waiters.get(key);
  if (waiter) {
    if (waiter.lastSeen > now) waiter.lastSeen = now;
    if (now - waiter.lastSeen > WAITER_CREDIT_MS) waiters.delete(key);
    else priority -= Math.max(0, Math.min(35, Math.floor((now - waiter.since) / 60000) * 5));
  }
  const deadlineNum = Number(deadlineMs);
  const deadline = deadlineNum > 0 ? deadlineNum : defaultDeadlineMs(file, now);
  if (Number.isFinite(deadline) && deadline > 0) {
    const minutesLeft = (deadline - now) / 60000;
    if (minutesLeft >= 0 && minutesLeft <= 10)
      priority -= Math.max(0, Math.round(30 - minutesLeft * 3));
  }
  return Math.max(base <= 110 ? base : 111, priority);
}
function noteWaiting(resource, file, now) {
  const key = waiterKey(resource, file);
  const waiter = waiters.get(key);
  if (waiter && now - waiter.lastSeen <= WAITER_CREDIT_MS) waiter.lastSeen = now;
  else waiters.set(key, {since: now, lastSeen: now});
  if (waiters.size > 512) {
    // Expired waiters first (no sort); sort only if still over cap.
    for (const [k, w] of waiters) if (now - w.lastSeen > WAITER_CREDIT_MS) waiters.delete(k);
    if (waiters.size > 512) {
      const oldest = [...waiters.entries()].sort((a, b) => a[1].lastSeen - b[1].lastSeen);
      for (const [k] of oldest.slice(0, 256)) waiters.delete(k);
    }
  }
}
function clearWaiting(resource, file) { waiters.delete(waiterKey(resource, file)); }
// Event-first global bands by work source, shared by shadowRemainingWork
// and contextSummary: big timed event/boss/Thien Quan 1 < smelt 2 <
// daily trial 6 < timed/popup 10 < cast 20 < quest/daily 30 <
// red-dot/mail 35 < farm 40 < supervisors 45 (Abigail 2026-12-24).
const EVENT_SOURCES = new Set(['event', 'boss', 'thien_quan']);
const SMELT_SOURCES = new Set(['smelt', 'smelt_bag_full']);
const EXP_SOURCES = new Set(['exp', 'exp_daily']); // Abigail 2026-12-26: EXP pb ngay rank 3
const RANK_BY_SOURCE = {daily_trial: 6, trial: 6, smelt_bag_full: 2, smelt: 2, exp: 3, exp_daily: 3,
  quest: 30, daily: 30, parallel: 30, lilian: 30,
  context: 0, safety: 0, event: 1, boss: 1, thien_quan: 1,
  timed: 10, popup: 10, cast: 20,
  mail: 35, red_dot: 35, farm: 40, supervisor: 45};
// Interdisciplinary shadow planner (lane 21): exact subset DP for small
// deadline sets, EDF + expected-value density + bounded aging + travel time
// otherwise. Pure/read-only: it ranks candidate jobs for
// the owning module and never acquires a lease, casts, moves, or spends.
// Hard order is policy first, then P1 rank (daily/quest rank 30 always
// beats red-dot rank 35; every job is tier P1), then
// feasible-before-infeasible; inside a rank, jobs whose slack is inside
// the urgent window go by slack, the rest by expected value per minute with
// at most +50% aging credit after an hour of waiting. Deadlines and `now`
// are caller-supplied so event planning can anchor to server time.
/* ---- [3] Lập kế hoạch việc (planJobs) ---- */
function planJobs(jobs, options = {}) {
  const now = Number.isFinite(Number(options.now)) ? Number(options.now) : Date.now();
  const urgentSlackMs = clampInt(options.urgentSlackMs, 0, 86400000, 900000);
  const excluded = [];
  const pool = [];
  // Cap after rank sort so a flood cannot push safety/trial out.
  const allowed = [];
  for (const raw of (Array.isArray(jobs) ? jobs : [])) {
    if (raw?.policyAllowed === false) {
      if (excluded.length < 256)
        excluded.push({id: String(raw.id ?? '').trim().slice(0, 80), reason: 'policy_forbidden'});
    } else allowed.push(raw);
  }
  const rawJobs = allowed
    .sort((a, b) => (Number.isFinite(Number(a?.rank)) ? Number(a.rank) : 50) - (Number.isFinite(Number(b?.rank)) ? Number(b.rank) : 50))
    .slice(0, 256);
  for (const raw of rawJobs) {
    const id = String(raw?.id ?? '').trim().slice(0, 80);
    if (!id) continue;
    const durationMs = Math.max(1, Math.min(86400000, Number(raw.durationMs) || 0));
    const travelMs = Math.max(0, Math.min(86400000, Number(raw.travelMs) || 0));
    const deadlineMs = Number(raw.deadlineMs);
    const waitingSince = Number(raw.waitingSince);
    // Scenario: an already-impossible job (window closed) must not
    // block salvageable work through its rank band.
    const impossible = Number.isFinite(deadlineMs) && deadlineMs > 0 &&
      Math.max(now, Number(raw.releaseMs) || now) + durationMs + travelMs > deadlineMs;
    const expectedValue = Math.max(0, Math.min(1e12, Number(raw.expectedValue) || 0));
    const waitingMs = Number.isFinite(waitingSince) ? Math.max(0, now - waitingSince) : 0;
    const costMs = durationMs + travelMs;
    pool.push({
      id,
      tier: 1, // all jobs P1 (Abigail, 2026-12-20); rank orders inside P1
      rank: impossible && clampInt(raw.rank, 0, 100, 50) > 0 ? 50 : clampInt(raw.rank, 0, 100, 50),
      durationMs,
      travelMs,
      costMs,
      deadlineMs: Number.isFinite(deadlineMs) && deadlineMs > 0 ? deadlineMs : null,
      expectedValue,
      waitingMs,
      // Value density x aging, computed once: sort comparators below
      // read it instead of recomputing per comparison.
      score: expectedValue / (costMs / 60000) *
        (1 + Math.min(waitingMs, 3600000) / 7200000),
      planned: false,
      releaseMs: Number.isFinite(Number(raw.releaseMs)) ? Number(raw.releaseMs) : null,
    });
  }
  // Scenario: two owners report the same job id; keep the stricter
  // rank / higher EV copy so plan ids stay unique.
  const deduped = new Map();
  for (const job of pool) {
    const prev = deduped.get(job.id);
    if (!prev || job.rank < prev.rank ||
        (job.rank === prev.rank && job.expectedValue > prev.expectedValue))
      deduped.set(job.id, job);
  }
  pool.length = 0; pool.push(...deduped.values());
  const plan = [];
  let cursor = now;
  let exactTiers = 0;
  const exactLimit = clampInt(options.exactLimit, 0, 16, 14);
  const densityOf = job => job.expectedValue / (job.costMs / 60000);
  const agingOf = job => 1 + Math.min(job.waitingMs, 3600000) / 7200000;
  const scoreOf = job => job.score;
  const append = (job, reason) => {
    job.planned = true;
    pool.splice(pool.indexOf(job), 1);
    const startMs = Math.max(cursor, job.releaseMs ?? cursor);
    cursor = startMs + job.costMs;
    plan.push({id: job.id, tier: job.tier, rank: job.rank, startMs, finishMs: cursor, releaseMs: job.releaseMs ?? null,
      deadlineMs: job.deadlineMs,
      slackMs: job.deadlineMs === null ? null : job.deadlineMs - cursor,
      expectedValue: job.expectedValue,
      valuePerMinute: Math.round(densityOf(job) * 1000) / 1000,
      agingFactor: Math.round(agingOf(job) * 1000) / 1000,
      onTime: job.deadlineMs === null || cursor <= job.deadlineMs,
      reason});
  };
  while (pool.length) {
    let tier = Infinity;
    for (const job of pool) if (job.tier < tier) tier = job.tier;
    // All jobs P1 (tier normalized to 1 above); rank bands (big event 5 < trial 6 < smelt-full 7 <
    // daily/quest 30 < red-dot 35 < farm 40) order inside a tier.
    let rank = Infinity;
    const sameTier = [];
    for (const job of pool) {
      if (job.tier !== tier) continue;
      if (job.rank < rank) { rank = job.rank; sameTier.length = 0; sameTier.push(job); }
      else if (job.rank === rank) sameTier.push(job);
    }
    // Scenario: higher-rank job releases later; fill idle gap with
    // lower-rank work that finishes before that release.
    let earliestRelease = Infinity;
    for (const job of sameTier) {
      const release = job.releaseMs ?? cursor;
      if (release < earliestRelease) earliestRelease = release;
    }
    if (earliestRelease > cursor) {
      let filler = null;
      for (const job of pool) {
        if (job.tier !== tier || job.rank <= rank ||
            Math.max(cursor, job.releaseMs ?? cursor) + job.costMs > earliestRelease) continue;
        if (!filler || job.rank < filler.rank ||
            (job.rank === filler.rank && scoreOf(job) > scoreOf(filler))) filler = job;
      }
      if (filler) { append(filler, 'gap_fill'); continue; }
    }
    const deadlineJobs = sameTier.filter(job => job.deadlineMs !== null)
      .sort((a, b) => scoreOf(b) - scoreOf(a) || a.id.localeCompare(b.id));
    // Exact subset DP for a small same-rank deadline set: greedy EDF/density
    // can strand two medium jobs behind one urgent job. DP state is the set
    // already scheduled on time; value is maximized, then job count, then
    // earliest finish. Larger sets keep the bounded greedy path below.
    if (deadlineJobs.length && deadlineJobs.length <= exactLimit) {
      exactTiers++;
      const n = deadlineJobs.length, size = 1 << n, full = size - 1;
      const finish = new Float64Array(size).fill(Infinity);
      const value = new Float64Array(size);
      const popcnt = new Uint8Array(size);
      const prevMask = new Int32Array(size).fill(-1);
      const prevJob = new Int32Array(size).fill(-1);
      const cost = new Float64Array(n), release = new Float64Array(n),
        deadline = new Float64Array(n), ev = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        const job = deadlineJobs[i];
        cost[i] = job.costMs;
        release[i] = job.releaseMs ?? -Infinity;
        deadline[i] = job.deadlineMs;
        ev[i] = job.expectedValue;
      }
      finish[0] = cursor;
      // One ascending pass: predecessors of a mask are numerically
      // smaller, so value/popcnt/finish[mask] are final when reached
      // and the best-subset pick can ride the same loop.
      let best = 0;
      for (let mask = 0; mask < size; mask++) {
        if (mask) {
          const bit = mask & -mask, i = 31 - Math.clz32(bit), rest = mask ^ bit;
          value[mask] = value[rest] + ev[i];
          popcnt[mask] = popcnt[rest] + 1;
        }
        const start = finish[mask];
        if (!Number.isFinite(start)) continue;
        if (mask && (value[mask] > value[best] ||
            (value[mask] === value[best] && popcnt[mask] > popcnt[best]) ||
            (value[mask] === value[best] && popcnt[mask] === popcnt[best] &&
             start < finish[best]))) best = mask;
        let remaining = full ^ mask;
        while (remaining) {
          const bit = remaining & -remaining, i = 31 - Math.clz32(bit);
          remaining ^= bit;
          const next = mask | bit;
          const nextFinish = Math.max(start, release[i]) + cost[i];
          if (nextFinish <= deadline[i] && nextFinish < finish[next]) {
            finish[next] = nextFinish;
            prevMask[next] = mask;
            prevJob[next] = i;
          }
        }
      }
      const exactOrder = [];
      for (let mask = best; mask; mask = prevMask[mask]) exactOrder.push(deadlineJobs[prevJob[mask]]);
      exactOrder.reverse().forEach(job => append(job, 'exact_dp'));
      sameTier.filter(job => job.deadlineMs === null && !job.planned)
        .sort((a, b) => scoreOf(b) - scoreOf(a) || a.id.localeCompare(b.id))
        .forEach(job => append(job, 'value_density'));
      deadlineJobs.filter(job => !job.planned)
        .forEach(job => append(job, 'infeasible_escalate'));
      continue;
    }
    const feasible = [], released = [];
    for (const job of sameTier) {
      if (job.deadlineMs !== null &&
          Math.max(cursor, job.releaseMs ?? cursor) + job.costMs > job.deadlineMs) continue;
      feasible.push(job);
      // Scenario: a future-release urgent job must not idle the bot while
      // released work can fill the gap (greedy path, >exactLimit jobs).
      if ((job.releaseMs ?? cursor) <= cursor) released.push(job);
    }
    const candidates = released.length ? released
      : feasible.length ? feasible : sameTier;
    // Urgent (slack inside the window) wins by tightest slack, then
    // score, then id; otherwise score, then slack, then id. Strict
    // comparisons keep the earliest candidate on a full tie, matching
    // the previous stable sort.
    let chosen = null, chosenSlack = null, chosenUrgent = false;
    let best = null, bestSlack = null;
    for (const job of candidates) {
      const slackMs = job.deadlineMs === null ? null :
        job.deadlineMs - Math.max(cursor, job.releaseMs ?? cursor) - job.costMs;
      if (!best || scoreOf(job) > scoreOf(best) ||
          (scoreOf(job) === scoreOf(best) &&
           ((slackMs ?? Infinity) < (bestSlack ?? Infinity) ||
            ((slackMs ?? Infinity) === (bestSlack ?? Infinity) &&
             job.id.localeCompare(best.id) < 0)))) {
        best = job; bestSlack = slackMs;
      }
      if (slackMs === null || slackMs < 0 || slackMs > urgentSlackMs) continue;
      if (!chosen || slackMs < chosenSlack ||
          (slackMs === chosenSlack &&
           (scoreOf(job) > scoreOf(chosen) ||
            (scoreOf(job) === scoreOf(chosen) &&
             job.id.localeCompare(chosen.id) < 0)))) {
        chosen = job; chosenSlack = slackMs; chosenUrgent = true;
      }
    }
    if (!chosen) chosen = best;
    append(chosen, chosenUrgent ? 'urgent_slack' :
      feasible.length ? 'value_density' : 'infeasible_escalate');
  }
  let expectedValueOnTime = 0, lateCount = 0;
  for (const job of plan) {
    if (job.onTime) expectedValueOnTime += job.expectedValue;
    else lateCount++;
  }
  return {now, plan, excluded, exactTiers, expectedValueOnTime, lateCount,
    finishMs: cursor};
}
// Shadow consumer for the real remainingWork() shape (lane 21 round 6):
// maps blocking/deferred/excluded items into planJobs without changing any
// live order. Owners may pass estimates keyed "source:id" or "id" with
// durationMs/expectedValue/deadlineMs/travelMs; missing estimates are
// counted as coverage gaps instead of being silently invented. Deferred
// nextAt becomes releaseMs. Divergence from input order is reported as an
// inversion count so a future live switch can be judged on measured change.
/* ---- [4] Việc còn lại + trọng tài (shadowRemainingWork, arbitrateWork, liveRemainingWork) ---- */
function shadowRemainingWork(remaining, options = {}) {
  const now = Number.isFinite(Number(options.now)) ? Number(options.now) : Date.now();
  const estimates = options.estimates && typeof options.estimates === 'object'
    ? options.estimates : {};
  // Rank bands by source live in RANK_BY_SOURCE (shared, module scope).
  // Event-first is global (Abigail 2026-12-24): a big timed event
  // always precedes smelt here, in arbitrateWork and in
  // contextSummary, even if an owner item carries a stale rank.
  // lilian (Lịch Luyện rewards) stays daily band 30; its items carry
  // their own rank which shadowRemainingWork honors first.
  const jobs = [];
  const jobByKey = new Map();
  let estimated = 0;
  const addItems = (items, state) => {
    for (const item of (Array.isArray(items) ? items.slice(0, 120) : [])) {
      // Round 81: late ACK, server already confirmed done; never
      // replan finished work even if a stale bucket still lists it.
      const itemState = String(item?.state ?? '').toLowerCase();
      if (itemState === 'done' || itemState === 'completed') continue;
      const source = String(item?.source ?? item?.owner ?? 'unknown').trim().toLowerCase().slice(0, 40) || 'unknown';
      const id = String(item?.id ?? source).trim().slice(0, 80) || source;
      // Round 49: owner items may carry their own durationMs/
      // expectedValue; that counts as a real estimate (coverage).
      const estimate = estimates[`${source}:${id}`] ?? estimates[id] ??
        ((Number(item?.durationMs) > 0 || Number(item?.expectedValue) > 0 || Number(item?.travelMs) > 0 || Number(item?.deadlineMs) > 0)
          ? {durationMs: item.durationMs, expectedValue: item.expectedValue,
             deadlineMs: item.deadlineMs, travelMs: item.travelMs}
          : null);
      // Scenario round 55: same source:id reported by two owners /
      // buckets must be one job (blocking wins, added first), else
      // the plan double-books the same work.
      const key = `${source}:${id}`;
      if (jobByKey.has(key)) {
        // Round 75: second tab/owner report may carry the tighter
        // deadline / real estimate; merge it instead of dropping.
        const kept = jobByKey.get(key);
        // Round 76: excluded (manual-only/safety) copy wins over a
        // deferred/blocking copy of the same job.
        if (kept && ((state === 'excluded' && kept.releaseMs !== null) || (item?.policyAllowed === false || item?.policyAllowed === 'false') || (item?.attemptsLeft != null && Number(item.attemptsLeft) <= 0))) kept.policyAllowed = false;
        if (kept && typeof item?.rank === 'number' && Number.isFinite(item.rank))
          kept.rank = Math.min(kept.rank, Math.max(0, Math.min(50, item.rank)));
        if (kept && estimate) {
          if (Number(estimate.deadlineMs) > 0 &&
              (kept.deadlineMs === null || estimate.deadlineMs < kept.deadlineMs))
            kept.deadlineMs = Number(estimate.deadlineMs);
          if (Number(estimate.expectedValue) > 0)
            kept.expectedValue = Number(estimate.expectedValue);
          if (Number(estimate.durationMs) > 0)
            kept.durationMs = Number(estimate.durationMs);
          if (Number(estimate.travelMs) > 0)
            kept.travelMs = Number(estimate.travelMs);
        }
        continue;
      }
      if (estimate) estimated++;
      const rawRank = item?.rank ?? estimate?.rank;
      // Event-first global: big-event and smelt bands are policy, not
      // owner opinion; a stale owner rank must not invert them.
      const jobRank = EVENT_SOURCES.has(source) ? 1
        : SMELT_SOURCES.has(source) ? 2
        : (EXP_SOURCES.has(source) || EXP_SOURCES.has(id)) ? 3
        : (typeof rawRank === 'number' && Number.isFinite(rawRank))
        ? Math.max(0, Math.min(50, rawRank)) : (RANK_BY_SOURCE[source] ?? 50);
      const job = {
        id: key,
        tier: 1, rank: jobRank,
        durationMs: Number(estimate?.durationMs) || 300000,
        travelMs: Number(estimate?.travelMs) || 0,
        expectedValue: Number(estimate?.expectedValue) || 1,
        // Live planner round 48: daily/quest jobs default to the
        // 05:00 VN reset deadline so EDF urgency is real, not null.
        deadlineMs: Number(estimate?.deadlineMs) ||
          (jobRank === 30
            ? (Math.floor((now + 7200000) / 86400000) + 1) * 86400000 - 7200000
            : null),
        releaseMs: state === 'deferred' ? Number(item?.nextAt) || null : null,
        policyAllowed: state !== 'excluded' && item?.policyAllowed !== false && item?.policyAllowed !== 'false' &&
          !(item?.attemptsLeft != null && Number(item.attemptsLeft) <= 0),
      };
      jobs.push(job);
      jobByKey.set(key, job);
    }
  };
  addItems(remaining?.blocking, 'blocking');
  addItems(remaining?.deferred, 'deferred');
  addItems(remaining?.excluded, 'excluded');
  const result = planJobs(jobs, {now});
  const inputOrder = jobs.filter(job => job.policyAllowed).map(job => job.id);
  const plannedOrder = result.plan.map(job => job.id);
  const rank = new Map(plannedOrder.map((id, index) => [id, index]));
  // Inversion count via Fenwick tree: O(n log n) instead of O(n^2)
  // pairwise compares on every remainingWork poll.
  const bit = new Int32Array(plannedOrder.length + 2);
  let inversions = 0;
  for (let i = 0; i < inputOrder.length; i++) {
    const r = rank.get(inputOrder[i]) + 1;
    let seenLe = 0;
    for (let x = r; x > 0; x -= x & -x) seenLe += bit[x];
    inversions += i - seenLe;
    for (let x = r; x < bit.length; x += x & -x) bit[x]++;
  }
  return {...result, inputOrder, plannedOrder, inversions,
    coverage: {jobs: jobs.length, estimated,
      ratio: jobs.length ? Math.round(estimated / jobs.length * 1000) / 1000 : 1}};
}
// LIVE planner consumer (Abigail 2026-12-21: planner shadow -> live, and
// "bot van hay bo bai"): the global brain arbitrates the current farm/train
// spot against candidate work. Farm is rank 40 inside P1. While a target
// exists and real progress (target HP dropping / kill / target change) is
// fresher than the 30s stall window, ONLY strictly higher-rank real work
// preempts (event 5, daily trial 6, quest/daily/scene/beast-reward 30, red-dot 35).
// Weak/upcoming signals (boss ETA, ui lease, mandatory farm rest) never
// pull a progressing bot off its bai. No target, or >=30s without
// progress, yields/rest as before. Panel/user-UI pause in place (user
// owns the screen) but do not count as leaving the spot.
const FARM_SIGNAL_RANK={event:1,daily_trial:6,smelt:2,smelt_bag_full:2,exp:3,exp_daily:3,quest:30,daily:30,scene_lease:30,
  beast_reward:30,red_dot:35,beast_eta:45,team_eta:45,ui_lease:50,
  farm_rest:40,panel:0,user_ui:0};
const KIND_RANK={thien_quan:1,event:1,boss:1,daily_trial:6,smelt:2,smelt_bag_full:2,exp:3,exp_daily:3,pair:30,farm:40};
let plannerLive={decisions:0,holds:0,yields:0,last:null,holdBySignal:{}};
function arbitrateWork(input={}){
  const signal=String(input.signal??'').slice(0,40);
  const stallMs=clampInt(input.stallMs,1000,30000,30000);
  const progressAgeMs=Number(input.progressAgeMs);
  const hasTarget=input.hasTarget===true;
  const progressing=hasTarget&&Number.isFinite(progressAgeMs)&&progressAgeMs<stallMs;
  const rank=FARM_SIGNAL_RANK[signal]??50;
  // Far-ring timed content (Thien Quan inside, casting, progressing)
  // passes its real rank (5) so daily30/red-dot35 cannot pull it out.
  const currentRank=Number.isFinite(Number(input.currentRank))?clampInt(input.currentRank,0,50,40):(KIND_RANK[String(input.currentKind??'')]??40);
  let action,reason;
  if(!signal){action='hold';reason='no_candidate_work';}
  else if(signal==='panel'||signal==='user_ui'){action='yield';reason='user_owns_screen_pause_in_place';}
  else if(progressing&&rank<currentRank){action='yield';reason='higher_rank_real_work';}
  else if(progressing){action='hold';reason='progressing_target_hold_bai';}
  else if(hasTarget){action='yield';reason='stall_30s_no_progress';}
  else{action='yield';reason='no_target';}
  plannerLive.decisions++;
  if(action==='hold'){plannerLive.holds++;
    plannerLive.holdBySignal[signal]=(plannerLive.holdBySignal[signal]||0)+1;}
  else plannerLive.yields++;
  plannerLive.last={signal,rank,currentRank,hasTarget,progressing,
    progressAgeMs:Number.isFinite(progressAgeMs)?Math.round(progressAgeMs):null,
    stallMs,action,reason,at:Date.now()};
  return {...plannerLive.last,planner:'live'};
}
// Live order for remainingWork(): same mapping as shadow, but the planned
// order is now the consumer-facing order (mode:'live'), not a measurement.
function livePlanRemainingWork(remaining,options={}){
  return {...shadowRemainingWork(remaining,options),mode:'live'};
}
function plannerLiveStatus(){return {mode:'live',decisions:plannerLive.decisions,
  holds:plannerLive.holds,yields:plannerLive.yields,
  holdBySignal:{...plannerLive.holdBySignal},last:plannerLive.last};}
// Live planner consumer (Abigail 2026-12-21: planner shadow -> live).
// Same math as shadowRemainingWork; the live surface adds the next job
// to run now. Excluded/policy jobs never appear in plan/next. Owners
// still execute their own work; this only orders what runs first.
function planRemainingWork(remaining, options = {}) {
  const result = shadowRemainingWork(remaining, options);
  // Scenario round 55: all work deferred to the future -> next is
  // null (wait), never a job whose release has not arrived.
  const nowMs = Number.isFinite(Number(options.now)) ? Number(options.now) : Date.now();
  // Round 74: a late rank-5 job scheduled first must not hide an
  // on-time daily behind it; due means released, not startMs<=now
  // (startMs is after the late job's duration in the plan).
  const due = result.plan.filter(job => (job.releaseMs ?? nowMs) <= nowMs);
  const next = due.find(job => job.onTime) ?? due[0] ?? null;
  return {...result, live: true, next: next ? next.id : null,
    nextOnTime: next ? next.onTime === true : false};
}
// Live remainingWork consumer (lane 21 round 48): planner order is used
// only when estimate coverage >= 0.5 and no unknown blocking item exists;
// otherwise the owner's input order stands. Returns the next job for the
// owning module to execute; never sends anything itself.
/* ---- [5] Theo dõi hoàn tất (observeWorkCompletion, observeWorkItems) ---- */
function observeWorkCompletion(key, durationMs, confirmed, expectedValue, atMs = Date.now()) {
  if (confirmed !== true) return false;
  const id = String(key || '').slice(0, 100), duration = Number(durationMs);
  if (!id || !(duration > 0) || duration > 86400000) return false;
  const prev = workEstimates.get(id);
  const error = prev ? Math.abs(duration - prev.durationMs) : 0;
  workEstimates.set(id, prev
    ? {n: prev.n + 1, durationMs: prev.durationMs + 0.35 * (duration - prev.durationMs),
       maeMs: prev.maeN ? prev.maeMs + 0.35 * (error - prev.maeMs) : error,
       maeN: (prev.maeN || 0) + 1, at: atMs,
       expectedValue: Number.isFinite(Number(expectedValue)) ? Number(expectedValue) : prev.expectedValue}
    : {n: 1, durationMs: duration, maeMs: 0, maeN: 0, at: atMs,
       expectedValue: Number.isFinite(Number(expectedValue)) ? Number(expectedValue) : 1});
  if (workEstimates.size > 256)
    workEstimates.delete(workEstimates.keys().next().value);
  try { W.localStorage?.setItem('kvpv.planner.work.v1',
    JSON.stringify([...workEstimates.entries()])); } catch (_) {}
  return true;
}
// Producer: owner slice actionable -> done is a confirmed completion
// (aggregator drops done items, so owners pass their slice items here).
function observeWorkItems(items, atMs = Date.now()) {
  if (!Array.isArray(items)) return 0;
  let learned = 0, seen = 0;
  for (const item of items) {
    if (++seen > 240) break;
    const source = String(item?.source ?? item?.owner ?? 'unknown').slice(0, 40);
    const key = `${source}:${String(item?.id ?? source).slice(0, 80)}`;
    if (item?.state === 'actionable') {
      if (!workPending.has(key)) workPending.set(key, atMs);
    } else if (item?.state === 'done' && workPending.has(key)) {
      const durationMs = atMs - workPending.get(key);
      workPending.delete(key);
      if (durationMs >= 1000 && durationMs <= 7200000 &&
          observeWorkCompletion(key, durationMs, true,
            Number(item?.expectedValue))) learned++;
    } else if (item?.state === 'excluded' || item?.state === 'unknown') {
      workPending.delete(key);
    }
  }
  if (workPending.size > 512) {
    let pruned = 0;
    for (const key of workPending.keys()) {
      if (++pruned > 256) break;
      workPending.delete(key);
    }
  }
  return learned;
}
// Global context 7 layers (Abigail 2026-12-22): character, map, time,
// remainingWork, team/alt, spending risk, learning. Pure summary for
// planner + panel: what is present, what is missing, next work.
const CONTEXT_LAYERS=['character','map','time','remainingWork','team','risk','learning'];
/* ---- [6] contextSummary + xác nhận quyết định planner ---- */
function contextSummary(ctx={}){try{
  const present=[], missing=[];
  for (const k of CONTEXT_LAYERS)
    (ctx[k]!=null&&ctx[k]!==false?present:missing).push(k);
  const work=(Array.isArray(ctx.remainingWork)?ctx.remainingWork:[])
    .filter(w=>{try{return !!w&&w.id!=null;}catch(e){return false;}});
  const halt=!!(ctx.risk&&ctx.risk.spendHalt);
  const altOff=ctx.team&&(ctx.team.altOnline===false||ctx.team.mainOnline===false);
  const dead=ctx.character&&(ctx.character.dead||ctx.character.hp===0);
  const mapUnknown=ctx.map&&(ctx.map.known===false||ctx.map.unknown);
  const nowFinite=Number.isFinite(ctx.now);
  // Event-first global, same bands as arbitrateWork/shadow: big
  // timed event/boss/Thien Quan 1 < smelt 2, whatever rank the
  // owner item carries.
  const workRank=w=>{const k=String(w?.source??w?.id??'').trim().toLowerCase();
    const i=String(w?.id??'').trim().toLowerCase();
    return EVENT_SOURCES.has(k)?1:SMELT_SOURCES.has(k)?2
      :(EXP_SOURCES.has(k)||EXP_SOURCES.has(i))?3
      :Number.isFinite(w?.rank)?Math.max(0,Math.min(50,w.rank)):50;};
  let actionableCount=0, waitingCount=0, evSum=0;
  let next=null, nextRank=0, nextEv=0;
  const waiting=[];
  for (const w of work) {
    if (w.actionable===false) {
      waitingCount++;
      if (waiting.length<8) waiting.push({id:w.id==null?null:String(w.id).slice(0,64),
        reason:String(w.reason??'waiting').slice(0,64)});
    }
    if (dead||w.actionable===false||w.policyAllowed===false||(halt&&w.cost>0)||
        (altOff&&w.needsPair)||(mapUnknown&&w.id==='farm')||
        (Number.isFinite(w.attemptsLeft)&&w.attemptsLeft<=0)||
        (Number.isFinite(w.releaseMs)&&nowFinite&&w.releaseMs>ctx.now)||
        (Number.isFinite(w.deadlineMs)&&nowFinite&&w.deadlineMs<ctx.now)||
        w.manualOnly||w.noTouch) continue;
    actionableCount++;
    const ev=Number.isFinite(w.ev)?w.ev:0;
    evSum+=ev;
    const r=workRank(w);
    if (!next||r<nextRank||(r===nextRank&&ev>nextEv)) {next=w;nextRank=r;nextEv=ev;}
  }
  const evTotal=Math.round(evSum*100)/100;
  const hasAge=Number.isFinite(ctx.capturedAt)&&nowFinite;
  const ageMs=hasAge?ctx.now-ctx.capturedAt:null;
  const trust=present.length===7&&hasAge&&ageMs>=0&&ageMs<=60000?'high':'low';
  return {layers:[...CONTEXT_LAYERS],layerCount:CONTEXT_LAYERS.length,present,
    presentCount:present.length,missing,missingCount:missing.length,
    complete:missing.length===0,
    coverage:Math.round(present.length/CONTEXT_LAYERS.length*100)/100,
    workState:Array.isArray(ctx.remainingWork)?(ctx.remainingWork.length?'known':'empty'):'unknown',
    ageMs, stale:hasAge?(ageMs<0||ageMs>60000):null,
    actionableCount, waitingCount, evTotal,
    learningOk:ctx.learning?((ctx.learning.confirmed||0)>0):null, trust,
    next:next?{id:next.id??null,rank:nextRank,ev:next.ev??null}:null,
    summary:`ctx ${present.length}/7 next=${next?String(next.id).slice(0,32):'none'} act=${actionableCount} wait=${waitingCount} ev=${evTotal} miss=${missing.length} age=${hasAge?ageMs:'?'} trust=${trust}`.slice(0,120),
    waiting};
}catch(e){return{layers:[...CONTEXT_LAYERS],layerCount:CONTEXT_LAYERS.length,present:[],presentCount:0,missing:[...CONTEXT_LAYERS],missingCount:CONTEXT_LAYERS.length,complete:false,coverage:0,workState:'unknown',stale:null,learningOk:null,trust:'low',next:null,ageMs:null,actionableCount:0,waitingCount:0,evTotal:0,summary:'ctx 0/7 next=none act=0 wait=0 ev=0 miss=7 age=? trust=low',waiting:[]};}
}

function liveRemainingWork(remaining, options = {}) {
  const learned = {};
  const nowMs = Number.isFinite(Number(options.now)) ? Number(options.now) : Date.now();
  for (const [key, est] of workEstimates) {
    // Scenario: meta change makes old estimates stale; past 14 days
    // they no longer count toward coverage.
    if (est.at && nowMs - est.at > 14 * 86400000) continue;
    learned[key] = {durationMs: est.durationMs, expectedValue: est.expectedValue};
  }
  const shadow = shadowRemainingWork(remaining,
    {...options, estimates: {...learned, ...(options.estimates || {})}});
  const blocking = Array.isArray(remaining?.blocking) ? remaining.blocking : [];
  const unknown = blocking.some(item => item?.state === 'unknown');
  const maeHigh = blocking.some(item => {
      const est = workEstimates.get(
        `${item?.source ?? item?.owner ?? 'unknown'}:${item?.id ?? ''}`);
      return est && est.maeN >= 2 && est.maeMs > 600000;
    });
  const usePlanner = !unknown && !maeHigh && shadow.coverage.ratio >= 0.5;
  const order = usePlanner ? shadow.plannedOrder : shadow.inputOrder;
  const mode = usePlanner ? 'planner_live' : 'fallback_input';
  const next = order[0] ?? null;
  const at = nowMs;
  const last = plannerDecisions[plannerDecisions.length - 1];
  if (next && !(last && last.next === next && last.mode === mode &&
      at - last.at < 60000)) {
    plannerDecisions.push({at, next, mode, coverage: shadow.coverage.ratio,
      inversions: shadow.inversions, confirmed: false,
      actualMs: null, onTime: null});
    if (plannerDecisions.length > 64)
      plannerDecisions.splice(0, plannerDecisions.length - 64);
  }
  return {...shadow, mode,
    fallbackReason: usePlanner ? null : unknown ? 'unknown_blocking' : maeHigh ? 'mae_high' : 'coverage<0.5',
    order, next};
}
function confirmPlannerDecision(next, actualMs, onTime) {
  let entry = null;
  for (let i = plannerDecisions.length - 1; i >= 0; i--) {
    if (plannerDecisions[i].next === next && !plannerDecisions[i].confirmed) {
      entry = plannerDecisions[i]; break;
    }
  }
  if (!entry) return false;
  entry.confirmed = true;
  entry.actualMs = Math.max(0, Number(actualMs) || 0);
  entry.onTime = onTime === true;
  return true;
}
function plannerDecisionLog() {
  return plannerDecisions.map(item => ({...item}));
}
// Decision-math primitives feeding planJobs (lane 21, from client audit):
// expected value from a config probability table (never assume uniform),
// uniform integer without the native getRandomInt endpoint bias, squared
// radius checks like native testDistance, and path travel time from segment
// deltas (native calcPathDistance adds an offset per segment, so it is not
// reused for estimates). All pure; callers own any resulting action.
const CFG_SOURCE_INDEX = {4:6,1:10,5:14,10:15,11:15,13:13,7:7,8:12,2:10,9:10,12:11,3:10,6:10,14:10};
const MONEY_INDEX = {90140001:6,90240001:7,90330001:8,90530001:9,90430001:5,92340001:11,93430001:10};
const MONEY_KIND_SPECIAL = {91830001:'typeInfos0',91930001:'typeInfos1',
  94150001:'curXjNum',94840001:'teamMoney',95650001:'dragonBoatCoin',
  96640001:'wxShopIntegral',96850001:'goodLuckMoney'};
const VALUE_NOTIFY = {level:5046,exp:5047,contri:5048,money:5049,zq:5051,
  ttHonor:5053,fight:5054,wearEup:5057,wearEups:5058,era:5060,
  hp:5061,dead:5062,maxHp:5063,pkMode:5065,occ:5068,xj:5645};
const BAG_ID = {5:1,4:2,6:3,7:5,8:8,10:10,11:11,12:12,13:13,14:14};
const QUALITY_NAMES = ['Trắng','Lục','Lam','Tím','Cam','Đỏ','Hồng','Màu'];
const QUALITY_COLORS = ['#a8b6c3','#58ae00','#18a5e3','#bd57ff','#ed8414','#db2327','#ff28ac','#e123dc'];
const QUALITY_COLS = {1:21,2:21,3:21,6:21,9:21,13:21,5:23,4:15,7:12,
  8:24,10:24,11:24,12:20,14:19};
const BASE_ATTR_INDEX = {roleName:0,occ:1,eraLevel:2,eraNum:3,level:4,exp:5,
  ingot:6,money9024:7,copper:8,zq:9,contri:10,ttHonor:11};
const decision = Object.freeze({
  expectedValue(outcomes) {
    let ev = 0, totalProbability = 0;
    for (const item of (Array.isArray(outcomes) ? outcomes.slice(0, 256) : [])) {
      const probability = Math.max(0, Number(item?.probability) || 0);
      const value = Math.max(-1e12, Math.min(1e12, Number(item?.value) || 0));
      ev += probability * value;
      totalProbability += probability;
    }
    return {expectedValue: totalProbability > 0 ? ev / totalProbability : 0,
      totalProbability};
  },
  // Client cfg shape (e.g. 15503): parallel value/probability arrays.
  expectedValueCfgRow(row, valuesIndex = 2, probsIndex = 3) {
    const values = Array.isArray(row?.[valuesIndex]) ? row[valuesIndex] : [];
    const probs = Array.isArray(row?.[probsIndex]) ? row[probsIndex] : [];
    let ev = 0, totalProbability = 0;
    for (let i = 0; i < Math.min(values.length, probs.length, 256); i++) {
      const probability = Math.max(0, Number(probs[i]) || 0);
      const value = Math.max(-1e12, Math.min(1e12, Number(values[i]) || 0));
      ev += probability * value;
      totalProbability += probability;
    }
    return {expectedValue: totalProbability > 0 ? ev / totalProbability : 0,
      totalProbability};
  },
  // Native getCfgById remaps ids ending in 0; always read through it.
  expectedValueCfgById(id, reader, valuesIndex = 2, probsIndex = 3) {
    let row = null;
    try { row = typeof reader === 'function' ? reader(id) : null; } catch (_) {}
    return this.expectedValueCfgRow(row, valuesIndex, probsIndex);
  },
  // Native remap: id%10==0 and prefix 90/91/13 -> id + occupation.
  realCfgId(id, occ = 0) {
    const n = Number(id);
    if (!Number.isFinite(n) || n % 10 !== 0) return id;
    const prefix = Math.floor(n / 1000);
    return (prefix === 90 || prefix === 91 || prefix === 13)
      ? n + (Number(occ) || 0) : id;
  },
  // Native item type = floor(id/1e7); source index by type, -1 unknown
  // (native throws; bot degrades instead of dying on one bad id).
  itemType(id) { const n = Number(id); return Number.isFinite(n) ? Math.floor(n / 1e7) : -1; },
  cfgSourceIndex(id) {
    return CFG_SOURCE_INDEX[this.itemType(id)] ?? -1;
  },
  // Native getItemSIdById: skill column by item type, occ added to
  // 90/91/13-prefixed skill ids (no %10 condition here).
  itemSkillIds(row, id, occ = 0) {
    const type = this.itemType(id);
    const col = type === 5 ? 16 : type === 4 ? 9 : 15;
    const list = Array.isArray(row?.[col]) ? row[col] : [];
    return list.slice(0, 256).map(sid => {
      const prefix = Math.floor(Number(sid) / 1000);
      return (prefix === 90 || prefix === 91 || prefix === 13)
        ? Number(sid) + (Number(occ) || 0) : sid;
    });
  },
  // Native columns shift by item type: moveState 17/10/16,
  // modelType 18/11/17 for type 5/4/other.
  itemColumn(row, id, kind) {
    const type = this.itemType(id);
    const col = kind === 'model'
      ? (type === 5 ? 18 : type === 4 ? 11 : 17)
      : (type === 5 ? 17 : type === 4 ? 10 : 16);
    return row?.[col] ?? [];
  },
  // getCfgByItemId is a direct table hit (no occ remap); svip limit
  // is row[2] or 0. Money ids map to fixed wallet slots.
  svipLimit(row) { return Number(row?.[2]) || 0; },
  moneyIndex(id) {
    return MONEY_INDEX[Number(id)] ?? -1;
  },
  // Other money ids read live models, not wallet slots.
  moneyKind(id) {
    if (this.moneyIndex(id) >= 0) return 'wallet';
    return MONEY_KIND_SPECIAL[Number(id)] ?? 'unknown';
  },
  // _Sa.notify value-change ids: sample on event, not poll.
  valueNotify(name) {
    return VALUE_NOTIFY[name] ?? -1;
  },
  // Item id digits encode stage/star/stnType/dId natively.
  itemDecode(id) {
    const n = Number(id) || 0;
    return {stage: Math.floor(n / 1e5) % 100,
      star: Math.floor(n / 1e3) % 10 - 1,
      stnType: Math.floor(n / 1e5) % 100,
      dId: Math.floor(n / 1e4) * 1e4};
  },
  fwLevel(id) { return (Number(id) || 0) % 10000; },
  bagId(id) {
    return BAG_ID[this.itemType(id)] ?? 0;
  },
  qualityName(q) {
    return QUALITY_NAMES[q] ?? '';
  },
  qualityColor(q) {
    return QUALITY_COLORS[q] ?? '';
  },
  qualityOf(row, id) {
    if (!row) return Math.floor((Number(id) || 0) / 1e4) % 10;
    const col = QUALITY_COLS[this.itemType(id)];
    return col === undefined ? 0 : (Number(row[col]) || 0);
  },
  // Native getDayNum mixes svrTime seconds with ms divisor; keep
  // units explicit here so age is real days, minimum 1.
  accountAgeDays(creMs, svrSec) {
    const diffMs = (Number(svrSec) || 0) * 1000 - (Number(creMs) || 0);
    return Math.max(1, Math.ceil(diffMs / 86400000));
  },
  gameDayIndex(atMs, offsetMin = 420) {
    return Math.floor(((Number(atMs) || 0) + offsetMin * 60000
      - 5 * 3600000) / 86400000);
  },
  msToReset(atMs, offsetMin = 420) {
    const day = this.gameDayIndex(atMs, offsetMin);
    const next = (day + 1) * 86400000 + 5 * 3600000 - offsetMin * 60000;
    return Math.max(0, next - (Number(atMs) || 0));
  },
  bornLevDecode(v) {
    const n = Number(v) || 0;
    return {eraLevel: Math.floor(n / 100), eraNum: n % 100,
      earLv: Number(String(n).slice(0, 1)) || 0};
  },
  baseAttrIndex(name) {
    return BASE_ATTR_INDEX[name] ?? -1;
  },
  baseAttrRead(arr, name) {
    const i = this.baseAttrIndex(name);
    return i < 0 || !Array.isArray(arr) ? null : (arr[i] ?? null);
  },
  fightDelta(oldV, newV) {
    const o = Number(oldV) || 0, n = Number(newV) || 0;
    return {delta: n - o, pct: o > 0 ? (n - o) / o : null};
  },
  attrName(row) { return row?.[1] ?? ''; },
  attrValStr(row, v) {
    const n = Number(v) || 0;
    return row?.[2] ? `${100 * n}%` : String(n);
  },
  padNum(v, len) {
    return String(Math.round(Number(v) || 0)).padStart(len, '0');
  },
  roundTo(v, digits = 2) {
    return Number((Number(v) || 0).toFixed(digits));
  },
  uniformInt(min, max, random = Math.random) {
    const lo = Math.ceil(Number(min)), hi = Math.floor(Number(max));
    if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi < lo) return null;
    const roll = Math.max(0, Math.min(0.999999999999, Number(random()) || 0));
    return lo + Math.floor(roll * (hi - lo + 1));
  },
  withinRadius(x1, y1, x2, y2, radius) {
    const dx = Number(x2) - Number(x1), dy = Number(y2) - Number(y1);
    const r = Number(radius);
    return Number.isFinite(dx) && Number.isFinite(dy) && Number.isFinite(r) &&
      dx * dx + dy * dy <= r * r;
  },
  pathTravelMs(points, options = {}) {
    const cellWidth = Math.max(0, Number(options.cellWidth) || 1);
    const cellHeight = Math.max(0, Number(options.cellHeight) || 1);
    const speed = Number(options.speedUnitsPerSecond);
    if (!Array.isArray(points) || points.length < 2 || !(speed > 0)) return null;
    let distance = 0;
    for (let i = 1; i < Math.min(points.length, 1024); i++) {
      const dx = (Number(points[i]?.x) - Number(points[i - 1]?.x)) * cellWidth;
      const dy = (Number(points[i]?.y) - Number(points[i - 1]?.y)) * cellHeight;
      if (!Number.isFinite(dx) || !Number.isFinite(dy)) return null;
      distance += Math.sqrt(dx * dx + dy * dy);
    }
    return distance / speed * 1000;
  },
});
const leases = new Map();
// canRun reservations (lane11 round 8): canRun ok reserved nothing, so
// two modules polling in the same tick both saw ok and both acted.
// An ok now records a 1500ms reservation at the caller's effective
// priority; a peer at equal/lower priority sees reserved_by_<file>,
// a higher-priority peer preempts it, acquire() by the reserver
// consumes it and acquire() by a peer must respect it. Polling
// renews it; stopping polling frees it within 1.5s.
const reservations = new Map();
let reservationsDenied = 0;
/* ---- [7] Khóa / lease (liveReservation, acquire, release, canRun, leaseStatus) ---- */
function liveReservation(name, now) {
  const r = reservations.get(name);
  if (!r) return null;
  if (r.until <= now) { reservations.delete(name); return null; }
  return r;
}
const LEASE_RESOURCES = new Set(['scene', 'ui', 'progression', 'movement', 'cast']);
let leaseGeneration = 0;
function liveLease(resource, now) {
  const lease = leases.get(resource);
  if (!lease) return null;
  if (lease.until <= now || lease.until - now > 300000) { leases.delete(resource); return null; }
  return lease;
}
function acquire(resource, file, ttlMs = 15000, deadlineMs = null) {
  const name = String(resource ?? '').trim().slice(0, 64);
  const owner = String(file ?? '').trim().slice(0, 80);
  if (!LEASE_RESOURCES.has(name) || !owner) return {ok: false, reason: 'invalid-resource'};
  const now = Date.now();
  // Scenario round 56: holder dies mid-lease; a 300s TTL would wedge
  // every peer for 5 minutes. Real callers use <=30s; cap at 60s so
  // a dead holder self-frees within a minute, renewals extend live work.
  const ttl = clampInt(ttlMs, 250, 60000, 15000);
  const current = liveLease(name, now);
  // Resolve the boosted priority before clearing the waiter entry, and
  // store that boosted value in the lease: clearing first lost the aging
  // credit (holder stored at base rank, stealable back within a minute),
  // while an EDF boost frozen below the timed band blocked timed reclaim.
  const eff = effectivePriority(owner, name, deadlineMs, now);
  const reservation = liveReservation(name, now);
  const tier = tierOf(owner);
  if (reservation && reservation.file !== owner && eff >= reservation.priority &&
      (!current || current.file === reservation.file)) {
    noteWaiting(name, owner, now); reservationsDenied++;
    return {ok: false, reason: `waiting_reservation_${reservation.file}`,
      holder: reservation.file, tier};
  }
  if (reservation && reservation.file === owner) reservations.delete(name);
  if (current && current.file !== owner && eff >= (current.priority ?? current.tier * 100 + 50)) {
    noteWaiting(name, owner, now);
    return {ok: false, reason: `waiting_priority_tier${current.tier}_${current.file}`,
      holder: current.file, tier: current.tier};
  }
  clearWaiting(name, owner);
  const preempted = current && current.file !== owner ? current.file : null;
  const renewing = current && current.file === owner;
  const generation = renewing ? current.generation : (leaseGeneration = leaseGeneration >= 1e9 ? 1 : leaseGeneration + 1);
  // Boost window (lane11 orchestration): an aging/EDF boost is a queue
  // turn, not a permanent rank. Keeping min(old,eff) on every renew froze
  // the boosted priority forever, so a peer aging to the same cap could
  // never preempt a renewing holder (starvation). The holder keeps its
  // boost for one window to finish its turn, then renewals fall back to
  // the current effective priority and the queue rotates again.
  const boostUntil = renewing ? (current.boostUntil ?? now) : now + Math.max(ttl, 60000);
  const priority = renewing && now < boostUntil
    ? Math.min(current.priority ?? eff, eff) : eff;
  leases.set(name, {file: owner, tier, priority, until: now + ttl, generation, boostUntil, lastAcquireAt: now});
  // Renewals are the hot path (bench x100k = 1.18s, mostly attribution
  // ring writes); only first acquire / preempt are events worth recording.
  if(!renewing){try{attrRecord({kind:'lease.acquire',module:owner,reason:preempted?'preempt_'+preempted:'acquire',target:name,result:'ok'});}catch(_){}}
  return {ok: true, resource: name, file: owner, tier, preempted, generation};
}
function release(resource, file, generation = null) {
  const name = String(resource ?? '').trim();
  const current = liveLease(name, Date.now());
  if (!current || current.file !== String(file ?? '').trim()) return false;
  // Generation fencing: a late release from an older lease of the same
  // file must not drop the lease it acquired since. Callers that do not
  // pass a generation keep the legacy file-only behavior.
  if (generation !== null && generation !== undefined && generation !== current.generation)
    return false;
  leases.delete(name);
  try{attrRecord({kind:'lease.release',module:current.file,reason:'release',target:name,result:'ok'});}catch(_){}
  return true;
}
function holder(resource) {
  const now = Date.now();
  const current = liveLease(String(resource ?? '').trim(), now);
  return current ? {...current, expiresInMs: Math.min(Math.max(0, current.until - now), 86400000)} : null;
}
// May `file` act on `resource` now? Yes when free, held by itself, or its
// P1 rank outranks the holder (it will preempt on acquire). Otherwise the
// caller yields with a named reason instead of fighting the holder.
function canRun(file, resource = 'scene', deadlineMs = null) {
  const name = String(resource ?? '').trim();
  const owner = String(file ?? '').trim();
  if (!LEASE_RESOURCES.has(name))
    return {ok: false, reason: 'invalid-resource', tier: tierOf(owner)};
  const now = Date.now();
  const tier = tierOf(owner);
  const eff = effectivePriority(owner, name, deadlineMs, now);
  const reservation = liveReservation(name, now);
  if (reservation && reservation.file !== owner && eff >= reservation.priority) {
    noteWaiting(name, owner, now); reservationsDenied++;
    return {ok: false, tier, holder: reservation.file,
      holderTier: tierOf(reservation.file), reason: `reserved_by_${reservation.file}`};
  }
  const current = liveLease(name, now);
  const currentPriority = current ? (current.priority ?? current.tier * 100 + 50) : null;
  const ok = !current || current.file === owner || eff < currentPriority;
  if (!ok) {
    noteWaiting(name, owner, now);
    return {ok: false, tier, holder: current.file, holderTier: current.tier,
      reason: `waiting_priority_tier${current.tier}_${current.file}`};
  }
  if (!current || current.file === owner) clearWaiting(name, owner);
  else if (priorityOf(owner) >= currentPriority)
    noteWaiting(name, owner, now);
  reservations.set(name, {file: owner, priority: eff, until: now + 1500});
  return {ok: true, reason: 'priority_clear', tier, reservedMs: 1500};
}
function leaseStatus() {
  const now = Date.now(), out = {};
  for (const name of leases.keys()) {
    const current = liveLease(name, now);
    if (current) out[name] = {file: current.file, tier: current.tier,
      generation: current.generation, expiresInMs: Math.min(Math.max(0, current.until - now), 86400000)};
  }
  return out;
}
function waiterStatus() {
  const now = Date.now(), out = [];
  for (const [key, w] of waiters) {
    if (now - w.lastSeen > WAITER_CREDIT_MS) continue;
    const split = key.indexOf('|');
    out.push({resource: key.slice(0, split), file: key.slice(split + 1),
      waitMs: Math.min(Math.max(0, now - w.since), 86400000), lastSeenAgoMs: Math.min(Math.max(0, now - w.lastSeen), 86400000)});
  }
  out.sort((a, b) => b.waitMs - a.waitMs);
  return out.slice(0, 20);
}
// --- Attribution ring + reward-choice guard (2026-12-17 live audit) -------
// Extension transitions must name their owner. Ring is bounded (300 events,
// each field truncated) and unknown/native events stay unknown — never
// guessed. Modules wrap dispatches with attribution.with(module, reason, fn);
// native chokepoints (02-scene) read attribution.current() for the caller.
const ATTR_MAX=300;
let attrSeq=0, attrRing=[], attrCurrent=null;
const attrLogSeen=new Map();
// console.table spam guard (live 2026-12-25: status() pollers printed
// (index)/Value tables ~1/s). Identical table at most once/60s, any table
// at most once/5s; first/manual table still prints.
if(!W.__KVPV_TABLE_GUARD&&typeof W.console?.table==='function'){
  W.__KVPV_TABLE_GUARD=true;const origTable=W.console.table.bind(W.console);
  const seen=new Map();let lastTableAt=0;
  W.console.table=(...args)=>{const now=Date.now();
    let sig='';try{sig=JSON.stringify(args)?.slice(0,512)||'';}catch(_){sig='unserializable';}
    if(now-lastTableAt<5000)return;
    if(seen.has(sig)&&now-seen.get(sig)<60000)return;
    seen.set(sig,now);lastTableAt=now;
    if(seen.size>128){let pruned=0;for(const k of seen.keys()){if(++pruned>64)break;seen.delete(k);}}
    return origTable(...args);};
}
/* ---- [8] Attribution + reward guard ---- */
function attrTrunc(v,n=120){return v==null?null:String(v).slice(0,n);}
function panelManager(){try{return W._ft?._Y4n?.ins||W._j?.ins||null;}catch(_){return null;}}
function attrSnapshot(){
  let map=null,panels=[];
  try{map=Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0])||null;}catch(_){}
  try{const m=panelManager();const t=m?.openTable||m?._H$t||{};
    for(const key of Object.keys(t)){const id=Number(key);
      try{if(m.isOpened?.(id)===true)panels.push(id);}catch(_){}
      if(panels.length>=40)break;}}catch(_){}
  let stageAuto=null;try{stageAuto=W.KVPV_STAGE_AUTO?.status?.()?.holder??null;}catch(_){}
  return {map,panels,stageAuto:attrTrunc(stageAuto,80)};
}
const ATTR_LOG_KINDS=new Set(['scene.request','scene.observed','panel.close','claim','stageAuto','gather.request','gather.interrupt','auction.blocked','spend.knb_decrease','spend.halt']);
function attrRecord(entry={}){
  // Live log audit: every [KVPV ATTR] line was native_unknown at native
  // chokepoints because callers did not wrap with attribution.with(). The
  // scene/ui lease holder at that instant is evidence, not a guess: name it
  // with confidence 'inferred'. No holder -> stays native_unknown.
  let inferredModule=null;
  if(!entry.module&&!attrCurrent){
    const kind=String(entry.kind||'');
    const resource=kind==='scene.request'||kind==='gather.request'||kind==='gather.interrupt'?'scene'
      :kind==='panel.open'||kind==='panel.close'?'ui':null;
    if(resource)inferredModule=liveLease(resource,Date.now())?.file??null;
  }
  const ev={seq:(attrSeq = attrSeq >= 1e9 ? 1 : attrSeq + 1),at:Date.now(),build:attrTrunc(W.KVPV_V1?.build??W.KVPV_V1?.id,40),
    actor:attrTrunc(W._Ba?._rJ?._O$?.ins?.actorId,40),kind:attrTrunc(entry.kind,60)||'event',
    module:attrTrunc(entry.module??attrCurrent?.module??inferredModule,80),reason:attrTrunc(entry.reason??attrCurrent?.reason,120),
    corr:entry.corr??attrCurrent?.corr??null,
    confidence:(entry.confidence==='direct'||entry.confidence==='inferred'||entry.confidence==='native_unknown')?entry.confidence:(entry.module||attrCurrent?'direct':inferredModule?'inferred':'native_unknown'),
    before:entry.before??null,after:entry.after??null,target:attrTrunc(entry.target,80),
    result:attrTrunc(entry.result,80),leases:leaseStatus(),
    userUiUntil:Number(W.__KVPV_USER_UI_UNTIL||0)||null};
  attrRing.push(ev);if(attrRing.length>ATTR_MAX)attrRing.splice(0,attrRing.length-ATTR_MAX);
  if(ATTR_LOG_KINDS.has(ev.kind)){
    // Console dedupe: identical ATTR lines at most once per minute (ring
    // still records every event). Spammy scene.request repeats were
    // flooding the console and costing main-thread time.
    const logKey=ev.kind+'|'+(ev.module||'')+'|'+(ev.reason||''); // target excluded: auction_rpc ids are random per call
    // Global floor too: many distinct keys each under their own 60s dedupe
    // still summed to ~1 ATTR line/s live. Ring keeps every event.
    if((!attrLogSeen.has(logKey)||ev.at-attrLogSeen.get(logKey)>=60000)&&
       ev.at-(attrLogSeen.get('__last')||0)>=10000){
      attrLogSeen.set(logKey,ev.at);attrLogSeen.set('__last',ev.at);
      if(attrLogSeen.size>256){let pruned=0;for(const k of attrLogSeen.keys()){if(++pruned>128)break;attrLogSeen.delete(k);}}
      try{W.console?.info?.('[KVPV ATTR]',ev.kind,ev.module||'native_unknown',ev.reason||'',ev.target||'',ev.result||'');}catch(_){}
    }
  }
  return ev;
}
function attrWith(module,reason,fn){
  const prev=attrCurrent;attrCurrent={module:String(module||'unknown').slice(0, 80),reason:String(reason||'').slice(0, 128),corr:(attrSeq = attrSeq >= 1e9 ? 1 : attrSeq + 1)};
  try{return fn();}finally{attrCurrent=prev;}
}
const attribution=Object.freeze({record:attrRecord,with:attrWith,snapshot:attrSnapshot,
  current:()=>attrCurrent?{...attrCurrent}:null,
  recent:(n=30)=>attrRing.slice(-Math.max(1,Math.min(ATTR_MAX,Number(n)||30))).map(e=>({...e})),
  export:()=>JSON.stringify(attrRing.slice(-30),null,2)});
// Exact-ID reward-choice guard: manual-choice box 39950155 is the only
// client item whose options are the seven no-touch materials. Name checks
// leak (rename/locale), so IDs are primary; option structures (tPackage
// rows) are scanned recursively, unreadable manual options fail closed.
const NO_TOUCH_REWARD_IDS=new Map([[39950155,'choice_box'],[11430001,'than_binh'],
  [11930001,'linh_duc'],[12430001,'thoi_trang'],[14230001,'linh_ti'],
  [10930001,'ngu_thu'],[10530001,'linh_thu'],[11430003,'phi_phong']]);
function collectRewardIds(value,depth=0,out=new Set()){
  if(depth>4||value==null)return out;
  if(typeof value==='number'||typeof value==='string'){
    const n=Number(value);if(Number.isSafeInteger(n)&&NO_TOUCH_REWARD_IDS.has(n))out.add(n);return out;}
  if(Array.isArray(value)){const n=Math.min(value.length,64);
    for(let i=0;i<n;i++)collectRewardIds(value[i],depth+1,out);return out;}
  if(typeof value==='object'){const keys=Object.keys(value),n=Math.min(keys.length,64);
    for(let i=0;i<n;i++)collectRewardIds(value[keys[i]],depth+1,out);}
  return out;
}
function rewardGuardCheck(itemId,options){
  const id=Number(itemId);
  if(NO_TOUCH_REWARD_IDS.has(id))return {blocked:true,itemId:id,system:NO_TOUCH_REWARD_IDS.get(id),reason:'no_touch_reward_choice_id'};
  if(options!==undefined){
    const found=collectRewardIds(options);
    if(found.size){const optionId=found.values().next().value;
      return {blocked:true,itemId:Number.isSafeInteger(id)?id:null,optionId,system:NO_TOUCH_REWARD_IDS.get(optionId),reason:'no_touch_reward_choice_option'};}
    if(options===null||(typeof options==='object'&&!Array.isArray(options)&&Object.keys(options).length===0))
      return {blocked:true,itemId:Number.isSafeInteger(id)?id:null,reason:'no_touch_reward_choice_options_unreadable'};
  }
  return {blocked:false,itemId:Number.isSafeInteger(id)?id:null,reason:'reward_allowed'};
}
const rewardGuard=Object.freeze({check:rewardGuardCheck,ids:Object.freeze([...NO_TOUCH_REWARD_IDS.keys()]),
  panels:Object.freeze([138,1766])});
/* ---- [9] API bot: register, delegate, finish, revoke ---- */
function register(spec) {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) return {ok: false, reason: 'invalid-spec'};
  const id = String(spec.id ?? '').trim().slice(0, 80);
  const role = String(spec.role ?? '').trim().slice(0, 80);
  if (!id || !role || typeof spec.handle !== 'function') return {ok: false, reason: 'invalid-spec'};
  const existing = registry.get(id);
  // Duplicate-id conflict (lane11 round 9): re-registering the same id
  // with a different role silently replaced the specialist, so delegate
  // routed work to the wrong handler with no trace. Same id + same role
  // stays a hot-reload update; a role change is rejected and counted.
  if (existing && existing.role !== role) {
    counters.rejected=Math.min(1e9,(counters.rejected||0)+1);
    try{attrRecord({kind:'register.conflict',module:id,reason:existing.role+'->'+role,result:'rejected'});}catch(_){}
    return {ok: false, reason: 'id-role-conflict', id, role: existing.role};
  }
  if (!existing && registry.size >= MAX_ROLES) return {ok: false, reason: 'role-limit'};
  registry.set(id, {
    id, role, owns: ownsOf(spec),
    capacity: clampInt(spec.capacity, 1, 4, 1),
    minIntervalMs: clampInt(spec.minIntervalMs, 0, 60000, 0),
    handle: spec.handle,
    registeredAt: existing?.registeredAt ?? Date.now(),
    lastStartAt: existing?.lastStartAt ?? -Infinity,
    active: existing?.active ?? 0,
    done: existing?.done ?? 0,
    failed: existing?.failed ?? 0,
    rejected: existing?.rejected ?? 0
  });
  return {ok: true, updated: Boolean(existing), id, role};
}
function delegate(roleOrId, task) {
  const now = Date.now();
  expireStale(now);
  const kind = kindOf(task);
  if (!kind) {
    counters.rejected = Math.min(counters.rejected + 1, 1e9);
    return {ok: false, reason: 'missing-kind'};
  }
  const role = String(roleOrId ?? '').trim();
  let candidateCount=0;const eligible=[];
  for (const spec of registry.values()) {
    if (spec.id !== role && spec.role !== role) continue;
    candidateCount++;
    if (!spec.owns.length || spec.owns.includes(kind)) eligible.push(spec);
  }
  if (!candidateCount) {
    counters.rejected = Math.min(counters.rejected + 1, 1e9);
    record({by: null, role, kind, ok: false, reason: 'no-specialist'});
    return {ok: false, reason: 'no-specialist', role};
  }
  if (!eligible.length) {
    counters.rejected = Math.min(counters.rejected + 1, 1e9);
    record({by: null, role, kind, ok: false, reason: 'out-of-role'});
    return {ok: false, reason: 'out-of-role', role};
  }
  if (eligible.length > 1) eligible.sort((a, b) => (a.active / a.capacity) - (b.active / b.capacity) || a.lastStartAt - b.lastStartAt);
  let chosen = null;
  for (const spec of eligible) {
    if (spec.active >= spec.capacity) continue;
    if (spec.lastStartAt > now) spec.lastStartAt = 0;
    if (now - spec.lastStartAt < spec.minIntervalMs) continue;
    chosen = spec;
    break;
  }
  if (!chosen) {
    for (const spec of eligible) spec.rejected = Math.min(spec.rejected + 1, 1e9);
    counters.rejected = Math.min(counters.rejected + 1, 1e9);
    record({by: null, role, kind, ok: false, reason: 'specialist-busy'});
    return {ok: false, reason: 'specialist-busy', role};
  }
  const taskId = (seq = seq >= 1e9 ? 1 : seq + 1);
  chosen.lastStartAt = now;
  // Reserve capacity before running the handler: a handler that delegates
  // re-entrantly must see this task as active, not slip past capacity.
  chosen.active = Math.min(chosen.active + 1, 1e9);
  inflight.set(taskId, {id: chosen.id, role: chosen.role, kind, startedAt: now});
  let result;
  try {
    // Attribution (lane11 round 4): attribution.with had zero callers, so
    // native chokepoints never knew the owning module. Delegate is the
    // central dispatch -- wrap the handler so scene/panel/spend records
    // inside it name the specialist instead of native_unknown.
    result = attrWith(chosen.id, kind, () => chosen.handle(task));
  } catch (error) {
    if (inflight.delete(taskId)) chosen.active = Math.max(0, chosen.active - 1);
    chosen.failed = Math.min(chosen.failed + 1, 1e9);
    counters.failed = Math.min(counters.failed + 1, 1e9);
    record({taskId, by: chosen.id, role: chosen.role, kind, ok: false, reason: 'handler-error'});
    return {ok: false, reason: 'handler-error', role: chosen.role, by: chosen.id,
      error: String(error?.message ?? error).slice(0, 256)};
  }
  counters.accepted = Math.min(counters.accepted + 1, 1e9);
  if (result && typeof result === 'object' && result.deferred === true && inflight.has(taskId)) {
    record({taskId, by: chosen.id, role: chosen.role, kind, deferred: true, ok: true});
    return {ok: true, accepted: true, deferred: true, by: chosen.id, role: chosen.role, kind, taskId};
  }
  if (inflight.delete(taskId)) chosen.active = Math.max(0, chosen.active - 1);
  chosen.done = Math.min(chosen.done + 1, 1e9);
  counters.completed = Math.min(counters.completed + 1, 1e9);
  record({taskId, by: chosen.id, role: chosen.role, kind, deferred: false, ok: result?.ok !== false});
  return {ok: true, accepted: true, deferred: false, by: chosen.id, role: chosen.role,
    kind, taskId, result};
}
function finish(taskId, result) {
  expireStale(Date.now());
  const item = inflight.get(taskId);
  if (!item) return {ok: false, reason: 'unknown-task'};
  const spec = registry.get(item.id);
  if (spec) spec.active = Math.max(0, spec.active - 1);
  inflight.delete(taskId);
  const ok = result?.ok !== false;
  if (spec) {
    if (ok) spec.done = Math.min(spec.done + 1, 1e9); else spec.failed = Math.min(spec.failed + 1, 1e9);
  }
  if (ok) counters.completed = Math.min(counters.completed + 1, 1e9); else counters.failed = Math.min(counters.failed + 1, 1e9);
  record({taskId, by: item.id, role: item.role, kind: item.kind, deferred: false, ok});
  return {ok: true, by: item.id, role: item.role, kind: item.kind, result};
}
function revoke(id) {
  const spec = registry.get(String(id ?? ''));
  if (!spec) return {ok: false, reason: 'unknown-specialist'};
  for (const [taskId, item] of inflight) {
    if (item.id !== spec.id) continue;
    inflight.delete(taskId);
    counters.stale = Math.min(counters.stale + 1, 1e9);
  }
  registry.delete(spec.id);
  return {ok: true, id: spec.id};
}
// --- Health watchdog: full automation baseline (Abigail 2026-12-20) -----
// Infrastructure modules heartbeat from their own periodic tick and
// register a restart callback. Any surviving module's tick drives
// healthSweep() (throttled here), so a dead/stuck timer is restarted by a
// peer without a human. The manager still creates no timer of its own.
// Restart only fires while check() says the module is desired-on: a
// manual/profile-off module is never resurrected, and the seven no-touch
// systems / spend guards are untouched by this mechanism. Repeated
// failures back off exponentially (90s doubling, cap 10min) instead of
// restart-looping; every restart is attributed.
const health = new Map();
let lastHealthSweepAt = 0;
/* ---- [10] Sức khỏe: registerHealth, heartbeat, netStatus, sweepNet, sweepGameClock ---- */
function registerHealth(spec) {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) return {ok: false, reason: 'invalid-spec'};
  const file = String(spec.file ?? '').trim().slice(0, 80);
  if (!file || typeof spec.restart !== 'function') return {ok: false, reason: 'invalid-spec'};
  const existing = health.get(file);
  if (!existing && health.size >= 160) return {ok: false, reason: 'health-limit'}; // lane11 round 6: desktop enrolls every on-module
  health.set(file, {
    file,
    restart: spec.restart,
    check: typeof spec.check === 'function' ? spec.check : null,
    staleMs: clampInt(spec.staleMs, 1000, 600000, 30000),
    lastBeatAt: Date.now(),
    restarts: existing?.restarts ?? 0,
    failures: existing?.failures ?? 0,
    lastRestartAt: existing?.lastRestartAt ?? null,
    backoffUntil: existing?.backoffUntil ?? 0,
    lastError: existing?.lastError ?? '',
  });
  return {ok: true, updated: Boolean(existing), file};
}
function unregisterHealth(file) {
  return {ok: health.delete(String(file ?? '').trim())};
}
function heartbeat(file) {
  const entry = health.get(String(file ?? '').trim());
  if (!entry) return false;
  entry.lastBeatAt = Date.now();
  entry.failures = 0;
  entry.backoffUntil = 0;
  return true;
}
// Disconnect self-recovery (full-automation baseline): the native socket
// singleton W._v.ins shows a human-click reconnect dialog on close, which
// leaves the bot stuck until someone clicks. Watch readyState from the
// same peer-driven sweep: a socket that was OPEN in this session and has
// been CLOSED for 20s+ gets a native reconnect() (session resume, queues
// kept; relogin stays with 02-scene's gated recovery). Login-phase
// sockets (never seen OPEN), universal halt and manual entry policy are
// never touched. Cooldown starts at 60s and doubles per failed attempt
// (cap 10min) so a dead server is not hammered forever. Client evidence
// (modo bundle): the disconnect dialog is panel 676 (do_alertRenet) and
// native arms a stage-click handler that runs reconnectHandler on the next
// click; once our reconnect brings the socket back OPEN, close panel 676
// so no armed handler fires a second reconnect and no dialog stays stuck.
const netWatch = {seenOpen: false, closedSince: 0, lastReconnectAt: 0, attempts: 0, lastError: ''};
function netStatus() {
  let readyState = null;
  try { readyState = W._v?.ins?.readyState ?? null; } catch (_) {}
  return {readyState, seenOpen: netWatch.seenOpen, attempts: netWatch.attempts,
    closedForMs: netWatch.closedSince ? Math.min(Math.max(0, Date.now() - netWatch.closedSince), 86400000) : 0,
    lastReconnectAt: netWatch.lastReconnectAt || null, lastError: netWatch.lastError};
}
function sweepNet(now) {
  let ins = null;
  try { ins = W._v?.ins ?? null; } catch (_) {}
  if (!ins || typeof ins.reconnect !== 'function') return;
  const readyState = ins.readyState;
  if (readyState === 1) {
    if (netWatch.attempts > 0) {
      try {
        const m = panelManager();
        if (m?.isOpened?.(676) === true && typeof m.close === 'function') {
          m.close(676);
          attrRecord({kind: 'net.dialog_close', module: '00-bot-manager.js',
            reason: 'socket_open_again', target: 'panel:676', result: 'ok'});
        }
      } catch (_) {}
    }
    netWatch.seenOpen = true;
    netWatch.closedSince = 0;
    netWatch.attempts = 0;
    return;
  }
  if (readyState !== 3 || !netWatch.seenOpen) return;
  if (!netWatch.closedSince) { netWatch.closedSince = now; return; }
  if (netWatch.closedSince > now) netWatch.closedSince = now;
  if (now - netWatch.closedSince < 20000) return;
  if (netWatch.lastReconnectAt > now) netWatch.lastReconnectAt = 0;
  if (now - netWatch.lastReconnectAt < Math.min(600000, 60000 * 2 ** Math.max(0, netWatch.attempts - 1))) return;
  if (W.__KVPV_UNIVERSAL_HALTED === true || W.KVPV_ENTRY_POLICY?.manual === true) return;
  netWatch.lastReconnectAt = now;
  netWatch.attempts = Math.min(netWatch.attempts + 1, 1e9);
  let ok = true;
  try { ins.reconnect(); netWatch.lastError = ''; }
  catch (error) { ok = false; netWatch.lastError = String(error?.message ?? error).slice(0, 160); }
  try { attrRecord({kind: 'net.reconnect', module: '00-bot-manager.js',
    reason: 'socket_closed_20s', target: 'W._v.ins', result: ok ? 'ok' : 'error'}); } catch (_) {}
}
// Game-clock watch (client evidence): the game runs on Laya.timer, not rAF;
// currTimer only advances while the engine ticks, scale<=0 freezes it
// (mini-game pause), and stage.isVisibility tracks tab visibility (native
// FPS sampler and heartbeat both gate on it). Bot timers keep running when
// the game clock is frozen, so heartbeat freshness alone cannot tell a live
// game from a frozen one. Measure-only: report stall in status and attribute
// each episode once; never block, throttle or restart on this signal.
const gameClock = {currTimer: null, scale: null, visible: null, lastAdvanceAt: 0, stallAttributed: false};
function sweepGameClock(now) {
  let currTimer = null, scale = null, visible = null;
  try {
    currTimer = Number(W.Laya?.timer?.currTimer);
    scale = Number(W.Laya?.timer?.scale);
    visible = W.Laya?.stage?.isVisibility === true;
  } catch (_) {}
  if (!Number.isFinite(currTimer)) return;
  if (gameClock.currTimer === null || currTimer !== gameClock.currTimer) {
    gameClock.currTimer = currTimer;
    gameClock.lastAdvanceAt = now;
    gameClock.stallAttributed = false;
  }
  if (gameClock.lastAdvanceAt > now) gameClock.lastAdvanceAt = now;
  gameClock.scale = Number.isFinite(scale) ? scale : null;
  gameClock.visible = visible;
  if (visible && now - gameClock.lastAdvanceAt >= 15000 && !gameClock.stallAttributed) {
    gameClock.stallAttributed = true;
    try { attrRecord({kind: 'gameclock.stall', module: '00-bot-manager.js',
      reason: 'currTimer_frozen_visible', target: 'Laya.timer', result: 'observed'}); } catch (_) {}
  }
}
function gameClockStatus() {
  return {currTimer: gameClock.currTimer, scale: gameClock.scale, visible: gameClock.visible,
    stalledForMs: gameClock.lastAdvanceAt ? Math.min(Math.max(0, Date.now() - gameClock.lastAdvanceAt), 86400000) : 0};
}
// External enrollment: watchdog used to cover only the three 00-* modules
// that self-register. Critical owners outside 00-* are auto-enrolled when
// their global appears: the sweep polls status() (4s throttle), a moving
// progress marker (checks/updatedAt/lastAt/ticks) is the heartbeat, and a
// module that stays enabled with a frozen marker past staleMs is restarted
// stop()->start() with the same backoff. enabled===false (manual off) or
// universal halt is desired-off and never restarted.
// Verified against source 2026-12-21: only owners whose status carries a
// true progress marker are enrolled. 62-event-priority was dropped: its
// status has no marker and an idle-frozen reason is legitimate, so the
// round-16 generic enrollment would have restarted it every stale window
// (and 43-context-brain never enrolled at all: it has no start/stop, the
// marker lives in heartbeat.status().totalSamples).
const EXTERNAL_HEALTH = [
  {file: '79-honghoang-map-ready.js', key: 'KVPV_HONG_MAP_READY', staleMs: 60000,
   status: api => api.status(), marker: st => st.checks,
   restart: api => { try { api.stop?.(); } catch (_) {} api.start(); }},
  {file: '43-context-brain.js', key: 'KVPV_CONTEXT_BRAIN', staleMs: 60000,
   status: api => api.heartbeat?.status?.(),
   marker: st => st.totalSamples,
   desired: st => st.enabled !== false && st.contextEnabled !== false,
   restart: api => { try { api.stopAutoPve?.(); } catch (_) {} api.startAutoPve?.(); }},
  {file: '31-four-async-scans.js', key: 'KVPV_FOUR_SCANS', staleMs: 120000,
   status: api => api.status(), marker: st => st.observer?.count,
   restart: api => { try { api.stop?.(); } catch (_) {} api.start(); }},
];
function enrollExternalHealth() {
  for (const spec of EXTERNAL_HEALTH) {
    if (health.has(spec.file)) continue;
    const api = W[spec.key];
    if (!api || typeof spec.status !== 'function') continue;
    let probe = null;
    try { probe = spec.status(api); } catch (_) { continue; }
    if (!probe || typeof probe !== 'object') continue;
    let lastMarker = null;
    registerHealth({file: spec.file, staleMs: spec.staleMs,
      check: () => {
        if (W.__KVPV_UNIVERSAL_HALTED) return false;
        let st = null;
        try { st = spec.status(api); } catch (_) { return true; }
        if (!st || st.enabled === false) return false;
        if (spec.desired && !spec.desired(st)) return false;
        const marker = spec.marker(st);
        if (marker !== null && marker !== undefined && marker !== lastMarker) {
          lastMarker = marker; heartbeat(spec.file);
        }
        return true;
      },
      restart: () => spec.restart(api)});
  }
}
function healthSweep(now = Date.now()) {
  if (now < lastHealthSweepAt) lastHealthSweepAt = 0;
  if (now - lastHealthSweepAt < 4000) return [];
  lastHealthSweepAt = now;
  try { enrollExternalHealth(); } catch (_) {}
  try { sweepNet(now); } catch (_) {}
  try { sweepGameClock(now); } catch (_) {}
  const swept = [];
  for (const entry of health.values()) {
    let desired = true;
    try { desired = entry.check ? entry.check() !== false : true; } catch (_) { desired = true; }
    if (entry.lastBeatAt > now) entry.lastBeatAt = now;
    if (entry.backoffUntil - now > 600000) entry.backoffUntil = now;
    if (!desired) { entry.lastBeatAt = now; continue; }
    if (now - entry.lastBeatAt <= entry.staleMs || now < entry.backoffUntil) continue;
    entry.failures = Math.min(entry.failures + 1, 1e9);
    entry.restarts = Math.min(entry.restarts + 1, 1e9);
    entry.lastRestartAt = now;
    entry.lastBeatAt = now;
    entry.backoffUntil = now + Math.min(600000, 90000 * 2 ** (entry.failures - 1));
    let ok = true;
    try { entry.restart(); entry.lastError = ''; }
    catch (error) { ok = false; entry.lastError = String(error?.message ?? error).slice(0, 160); }
    try { attrRecord({kind: 'health.restart', module: entry.file,
      reason: 'stale_heartbeat', target: entry.file, result: ok ? 'ok' : 'error'}); } catch (_) {}
    swept.push({file: entry.file, ok, restarts: entry.restarts, failures: entry.failures});
  }
  return swept;
}
function healthStatus() {
  const now = Date.now();
  return [...health.values()].map(entry => ({file: entry.file, staleMs: entry.staleMs,
    beatAgeMs: Math.min(Math.max(0, now - entry.lastBeatAt), 86400000), restarts: entry.restarts,
    failures: entry.failures, lastRestartAt: entry.lastRestartAt,
    backoffMs: Math.min(Math.max(0, entry.backoffUntil - now), 86400000), lastError: entry.lastError}));
}
// Monitor polls status() far faster than anything in it changes; rebuilding
// leases/waiters/health/history/attribution per call cost ~0.11ms each
// (bench x5000 = 570ms). Cache the snapshot 250ms.
let statusCache=null,statusCacheAt=0;
/* ---- [11] status + stop ---- */
function status(force=false) {
  const nowMs=Date.now();
  if(!force&&statusCache&&nowMs-statusCacheAt>=0&&nowMs-statusCacheAt<250)return statusCache;
  expireStale(nowMs);
  statusCache={registered: [...registry.values()].map(snapshot), activeTasks: inflight.size,
    tiers: {1: MODULE_TIERS[1].length, 2: MODULE_TIERS[2].length, 3: MODULE_TIERS[3].length},
    leases: leaseStatus(), waiters: waiterStatus(), reservationsDenied, health: healthStatus(), net: netStatus(),
    gameClock: gameClockStatus(), planner: plannerStatus(),
    counters: {...counters}, history: history.map(entry => ({...entry})), attribution: attribution.recent(30),
    limits: {maxRoles: MAX_ROLES, maxHistory: MAX_HISTORY, staleMs: STALE_MS}};
  // Freeze: cached snapshot is shared with every poller for 250ms.
  Object.freeze(statusCache.counters);Object.freeze(statusCache.tiers);
  Object.freeze(statusCache.limits);Object.freeze(statusCache);
  statusCacheAt=nowMs;
  return statusCache;
}
function stop() {
  for (const item of inflight.values()) {
    const spec = registry.get(item.id);
    if (spec) spec.active = Math.max(0, spec.active - 1);
    counters.stale = Math.min(counters.stale + 1, 1e9);
  }
  inflight.clear();
  leases.clear();
  waiters.clear();
  health.clear();
  netWatch.seenOpen = false; netWatch.closedSince = 0;
  netWatch.lastReconnectAt = 0; netWatch.attempts = 0; netWatch.lastError = '';
  gameClock.currTimer = null; gameClock.lastAdvanceAt = 0; gameClock.stallAttributed = false;
  history = [];
  return status();
}
// --- Planner live consumer (Abigail 2026-12-21: planner shadow -> live) ---
// Lane 21's planner registers here; planNext is the single live consumer
// point. Safety rank-0 jobs always precede planner order, unreleased jobs
// are excluded, planner output is validated as a subset of input ids, and
// any planner error/absence falls back to all-P1 effectivePriority order.
// Outcomes feed an EWMA duration table the planner can read back.
let plannerFn = null;
let plannerReady = false;
let plannerErrors = 0;
const plannerStats = {calls: 0, plannerUsed: 0, fallbacks: 0, outcomes: 0, ok: 0};
const plannerLearn = globalThis.__KVPV_PLANNER_LEARN_V1 ??=
  {durations: new Map(), okRates: new Map()};
const plannerDurations = plannerLearn.durations;
const plannerOkRates = plannerLearn.okRates;
/* ---- [12] Planner: registerPlanner, planNext, plannerStatus ---- */
function registerPlanner(fn, options = {}) {
  if (typeof fn !== 'function') return {ok: false, reason: 'invalid-planner'};
  plannerFn = fn;
  plannerErrors = 0;
  plannerReady = options?.ready === true;
  return {ok: true, ready: plannerReady};
}
function plannerNowMs() {
  // Client server time is _Sa.svrTime in seconds (990 refs; no
  // getServerTime API). Trust it only within a day of local time.
  const svr = Number(W._Sa?.svrTime) * 1000;
  const local = Date.now();
  return Number.isFinite(svr) && svr > 0 && Math.abs(svr - local) < 86400000 ? svr : local;
}
function rankOfJob(job) {
  const r = typeof job?.rank === 'number' ? job.rank : NaN;
  return Number.isFinite(r) ? Math.max(0, Math.min(50, r)) : rankOf(job?.file);
}
let planDepth = 0;
function planNext(jobs, now = plannerNowMs()) {
  if (planDepth > 0) return [];
  planDepth++;
  try { return planNextInner(jobs, now); } finally { planDepth--; }
}
function planNextInner(jobs, now) {
  const seenIds = new Set();
  const list = (Array.isArray(jobs) ? jobs.slice(0, 512) : []).filter(job => {
    if (!job || job.id == null || String(job.id).length > 128 || Number(job.releaseMs) > now) return false;
    if (seenIds.has(String(job.id))) return false;
    seenIds.add(String(job.id));
    return true;
  });
  plannerStats.calls = Math.min(plannerStats.calls + 1, 1e9);
  const safety = list.filter(job => rankOfJob(job) === 0);
  const rest = list.filter(job => rankOfJob(job) !== 0);
  let ordered = null;
  if (plannerFn && plannerReady && rest.length > 1) {
    try {
      const ids = plannerFn(rest.map(job => ({...job,
        rank: rankOfJob(job),
        okRate: plannerOkRates.get(String(job.id)) ?? null,
        learnedDurationMs: plannerDurations.get(String(job.id)) ?? null,
        expired: Number(job.deadlineMs) > 0 && Number(job.deadlineMs) < now,
        slackMs: Number(job.deadlineMs) > 0 ? Math.max(-86400000, Math.min(Number(job.deadlineMs) - now, 86400000)) : null})), now);
      if (Array.isArray(ids) && ids.length) {
        const byId = new Map(rest.map(job => [String(job.id), job]));
        const seen = new Set();
        ordered = [];
        for (const id of ids.slice(0, 512)) {
          const job = byId.get(String(id));
          if (job && !seen.has(String(id))) { seen.add(String(id)); ordered.push(job); }
        }
        for (const job of rest) if (!seen.has(String(job.id))) ordered.push(job);
        if (!seen.size) ordered = null;
        else ordered.sort((a, b) => rankOfJob(a) - rankOfJob(b));
        if (ordered) { plannerStats.plannerUsed = Math.min(plannerStats.plannerUsed + 1, 1e9); plannerErrors = 0; }
      }
    } catch (_) { ordered = null; if (++plannerErrors >= 3) plannerReady = false; }
  }
  if (!ordered) {
    plannerStats.fallbacks = Math.min(plannerStats.fallbacks + 1, 1e9);
    const expired = job => Number(job.deadlineMs) > 0 && Number(job.deadlineMs) < now;
    ordered = [...rest].sort((a, b) =>
      (expired(a) ? 1 : 0) - (expired(b) ? 1 : 0) ||
      rankOfJob(a) - rankOfJob(b) ||
      effectivePriority(a.file, a.resource ?? 'scene', a.deadlineMs ?? null, now) -
      effectivePriority(b.file, b.resource ?? 'scene', b.deadlineMs ?? null, now) ||
      (plannerOkRates.get(String(b.id)) ?? 0.5) - (plannerOkRates.get(String(a.id)) ?? 0.5));
  }
  return [...safety, ...ordered].map(job => job.id);
}
function plannerOutcome(id, ok, durationMs) {
  if (id == null) return;
  plannerStats.outcomes = Math.min(plannerStats.outcomes + 1, 1e9);
  if (ok) plannerStats.ok = Math.min(plannerStats.ok + 1, 1e9);
  const okKey = String(id).slice(0, 128);
  const prevRate = plannerOkRates.get(okKey);
  if (prevRate !== undefined || plannerOkRates.size < 128)
    plannerOkRates.set(okKey, prevRate === undefined ? (ok ? 1 : 0)
      : prevRate * 0.65 + (ok ? 1 : 0) * 0.35);
  const ms = Math.min(Number(durationMs), 7200000);
  if (Number.isFinite(ms) && ms > 0) {
    const key = okKey;
    const prev = plannerDurations.get(key);
    if (prev !== undefined || plannerDurations.size < 128)
      plannerDurations.set(key, prev === undefined ? ms : prev * 0.65 + ms * 0.35);
  }
  return {ok: true};
}
function plannerStatus() {
  let confirmed = 0;
  for (const item of plannerDecisions) if (item.confirmed) confirmed++;
  return {registered: Boolean(plannerFn), ready: plannerReady, errors: plannerErrors, ...plannerStats,
    mode: 'bounded_live', decisions: plannerDecisions.length,
    confirmed,
    estimates: workEstimates.size, pending: workPending.size,
    lastNext: plannerDecisions.at(-1)?.next ?? null,
    learnedJobs: plannerDurations.size, okRateJobs: plannerOkRates.size};
}
/* ---- [13] initialize + KVPV_ATTRIBUTION / KVPV_BOT_MANAGER ---- */
export function initialize() {
  const stamp=String(W.__KVPV_BUNDLE_BUILD||W.KVPV_V1?.build?.id||W.KVPV_V1?.id||'');
  if (W.KVPV_BOT_MANAGER&&W.__KVPV_BOT_MANAGER_STAMP===stamp&&stamp!=='') return;
  // Hot reload with a new build: stale leases/registry from the old bundle
  // must not block the new one. Same-build re-init keeps live state.
  if(W.KVPV_BOT_MANAGER&&stamp!==''){try{W.KVPV_BOT_MANAGER.stop?.();}catch(_){}leases.clear();}
  W.__KVPV_BOT_MANAGER_STAMP=stamp;
  W.KVPV_ATTRIBUTION=attribution;W.KVPV_REWARD_GUARD=rewardGuard;
  W.KVPV_BOT_MANAGER = Object.freeze({register, delegate, finish, revoke, status, stop, attribution, rewardGuard,
    tierOf, rankOf, priorityOf, effectivePriority, planJobs, shadowRemainingWork, livePlanRemainingWork, planRemainingWork, liveRemainingWork, observeWorkCompletion, observeWorkItems, confirmPlannerDecision, plannerDecisionLog, arbitrateWork, plannerLiveStatus, contextSummary, decision, tiers, orderByTier, acquire, release, holder, canRun,
    registerHealth, unregisterHealth, heartbeat, healthSweep, healthStatus, netStatus,
    registerPlanner, planNext, plannerOutcome, plannerStatus,
    buildStamp:stamp});
}
export {getKVPV_BOT_MANAGER} from '../api.mjs';
export const api = Object.freeze({
  get KVPV_BOT_MANAGER() { return globalThis.KVPV_BOT_MANAGER; },
});
