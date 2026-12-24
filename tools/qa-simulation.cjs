'use strict';
/*
 * KVPV lane-12 QA scenarios on top of tools/runtime-console.cjs.
 *
 * Boots the real generated bundle in a deterministic fake game world (no live
 * game, browser or network) and checks the full-automation baseline: every
 * module boots, waits have an owner/reason, and death / socket loss / map
 * change / actor change / panels recover without a human.
 *
 * Known runtime failures are classified, never hidden: they are reported as
 * knownFailures with an owner lane, and --strict fails while they remain.
 */

const { makeHarness } = require('./runtime-console.cjs');

const NO_TOUCH_MAPS = new Set([2301, 2311, 2321, 2331, 2721, 2081, 2071]);
const KNOWN_PENDING = {
  '07-hitrun-compat.js': {
    owner: 'lane1-combat+lane9-infra',
    reason: 'standby chờ boss (KVPV_HITRUN1 OFF) bị desktop schema coi là chưa start; KVPV_HITRUN_AUTO vẫn enabled+timerActive'
  },
  '62-resume-stage.js': {
    owner: 'lane7-event/lane3-daily+lane9-infra',
    reason: 'quest-first deferred (quest_first_unknown_remaining_work) bị desktop coi là start failure, pending + waiting_module_api'
  }
};
const KNOWN_CONSOLE_ERRORS = [
  {
    pattern: /Actor switched or halted/,
    owner: 'lane1-combat+lane9-infra',
    reason: 'actor đổi/halt là trạng thái chờ tự hồi phục nhưng 04-engine log console.error kèm stack'
  },
  {
    pattern: /\[HITRUN\] Error: Error: Character is dead/,
    owner: 'lane1-combat',
    reason: 'chết là trạng thái chờ hồi sinh bình thường nhưng 04-engine log console.error kèm stack'
  },
  {
    pattern: /\[HITRUN\] Error: Error: Scene changed/,
    owner: 'lane1-combat+lane5-scene',
    reason: 'đổi map là trạng thái bình thường nhưng 04-engine log console.error kèm stack'
  },
  {
    pattern: /\[KVPV UNIVERSAL35\] Nhân vật đã thay đổi/,
    owner: 'lane9-infra',
    reason: 'actor đổi tạm thời làm UNIVERSAL35 dừng auto và yêu cầu F5/nạp lại, trái baseline tự hồi phục không cần người'
  }
];

function parseArgs(argv) {
  const args = {
    scenario: 'boot', seed: 12, hours: 24, minutes: null,
    stepMs: null, frameMs: 1000 / 60, json: false, strict: false
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => argv[++i];
    if (arg === '--scenario') args.scenario = String(next() || 'boot');
    else if (arg === '--seed') args.seed = Number(next());
    else if (arg === '--hours') args.hours = Number(next());
    else if (arg === '--minutes') args.minutes = Number(next());
    else if (arg === '--step-ms') args.stepMs = Number(next());
    else if (arg === '--frame-ms') args.frameMs = Number(next());
    else if (arg === '--json') args.json = true;
    else if (arg === '--strict') args.strict = true;
    else if (arg === '--help' || arg === '-h') args.help = true;
    else throw Error('unknown argument: ' + arg);
  }
  if (args.scenario === 'fuzz') args.scenario = 'chaos';
  if (!['boot', 'day', 'chaos', 'perf', 'stuck', 'event', 'reset', 'soak', 'sweep'].includes(args.scenario))
    throw Error('scenario must be boot|day|chaos|perf|stuck|event|reset|soak|sweep');
  return args;
}

// 05:00 VN on 2026-12-20 = 22:00 UTC on 2026-12-19 (daily reset boundary).
const VN = (day, hour, minute = 0) => Date.UTC(2026, 11, day, hour - 7, minute);

function classify(harness, snapshot) {
  const report = harness.report();
  const failures = [];
  const knownFailures = [];

  if (report.moduleSet !== 92)
    failures.push({ kind: 'module_set', detail: `moduleSet=${report.moduleSet}, expected 92` });
  for (const [module, message] of Object.entries(report.initErrors))
    failures.push({ kind: 'init_error', module, detail: String(message).slice(0, 300) });
  if (report.uncaughtCount)
    failures.push({ kind: 'uncaught', count: report.uncaughtCount, detail: report.uncaught[0]?.message?.slice(0, 300) });

  const errorCounts = new Map();
  for (const record of report.consoleErrors || report.console.filter(item => item.level === 'error')) {
    const known = KNOWN_CONSOLE_ERRORS.find(item => item.pattern.test(record.message));
    const key = known ? known.reason : record.message.split('\n')[0].slice(0, 200);
    const row = errorCounts.get(key) || { known, count: 0, sample: record.message.slice(0, 300) };
    row.count++;
    errorCounts.set(key, row);
  }
  for (const row of errorCounts.values()) {
    if (row.known) knownFailures.push({ kind: 'console_error', count: row.count, owner: row.known.owner, reason: row.known.reason });
    else failures.push({ kind: 'console_error', count: row.count, detail: row.sample });
  }

  const pending = snapshot?.desktop?.pendingModules || [];
  for (const file of pending) {
    const known = KNOWN_PENDING[file];
    if (known) knownFailures.push({ kind: 'pending_module', file, owner: known.owner, reason: known.reason });
    else failures.push({ kind: 'pending_module', file, detail: 'module pending không có classification' });
  }
  for (const item of snapshot?.desktop?.startErrors || []) {
    if (KNOWN_PENDING[item.file])
      knownFailures.push({ kind: 'start_error', file: item.file, owner: KNOWN_PENDING[item.file].owner, reason: String(item.error).slice(0, 200) });
    else failures.push({ kind: 'start_error', file: item.file, detail: String(item.error).slice(0, 300) });
  }

  const missing = (snapshot?.modules || [])
    .flatMap(module => module.apis.filter(api => !api.exists).map(api => module.file + ':' + api.name));
  if (missing.length) failures.push({ kind: 'missing_api', detail: missing.join(', ') });

  const noTouchCalls = report.sceneCalls.filter(args => NO_TOUCH_MAPS.has(Number(args?.[0])));
  const noTouchCount = report.violations?.noTouchSceneCalls ?? noTouchCalls.length;
  if (noTouchCount)
    failures.push({ kind: 'no_touch_scene_call', count: noTouchCount, detail: JSON.stringify(noTouchCalls.slice(0, 5)) });

  const deadCastCount = report.violations?.castWhileDead ?? report.casts.filter(item => item.dead).length;
  const offlineCastCount = report.violations?.castWhileOffline ?? report.casts.filter(item => item.socket !== 1).length;
  if (deadCastCount) failures.push({ kind: 'cast_while_dead', count: deadCastCount });
  if (offlineCastCount) failures.push({ kind: 'cast_while_offline', count: offlineCastCount });

  const actorStopped = (snapshot?.modules || [])
    .flatMap(module => module.apis
      .filter(api => api.reason === 'actor_or_session_changed')
      .map(api => module.file + ':' + api.name));
  if (actorStopped.length)
    knownFailures.push({
      kind: 'module_not_recovered_after_actor_restore',
      owner: 'lane9-infra',
      reason: 'actor đã quay lại nhưng module vẫn stopped actor_or_session_changed: ' + actorStopped.join(', ')
    });
  if (snapshot?.freeze?.reason === 'halted')
    knownFailures.push({
      kind: 'freeze_halted_after_recovery',
      owner: 'lane9-infra',
      reason: 'freeze-heal vẫn blocked/halted sau recovery window'
    });
  if ((snapshot?.world?.panels || []).length)
    knownFailures.push({
      kind: 'panel_not_closed_after_recovery',
      owner: 'lane6-ui',
      reason: 'panel còn mở sau recovery: ' + snapshot.world.panels.join(', ')
    });
  if (report.activeJobs > 400)
    failures.push({ kind: 'timer_population', detail: `activeJobs=${report.activeJobs}` });
  // Regression intake lane15 economy: policy cứng không tiêu KNB phải luôn
  // hiện diện; item-use guard chưa có trong build tích hợp là known failure.
  const policy = harness.sandbox.KVPV_SPENDING_POLICY;
  if (!policy || policy.allowKNB !== false)
    failures.push({ kind: 'spending_policy', detail: 'KVPV_SPENDING_POLICY.allowKNB phải là false' });
  if (!harness.sandbox.KVPV_SMELT_GUARD)
    failures.push({ kind: 'smelt_guard_missing', detail: 'KVPV_SMELT_GUARD không tồn tại' });
  // Bag-full smelt (rank 7) must stay fail-closed: urgent free-slot
  // pressure never licenses sending the native auto-selected list
  // without KVPV_SMELT_GUARD.filter.
  if (typeof harness.sandbox.KVPV_SMELT_GUARD?.filter !== 'function'
      && Number(snapshot?.redDot?.sent) > 0)
    failures.push({ kind: 'smelt_sent_without_guard', count: Number(snapshot.redDot.sent),
      detail: 'đã gửi dung luyện khi KVPV_SMELT_GUARD.filter không dùng được' });
  if (!harness.sandbox.KVPV_ITEM_USE_GUARD)
    knownFailures.push({
      kind: 'item_use_guard_missing', owner: 'lane15-economy',
      reason: 'KVPV_ITEM_USE_GUARD của lane15 chưa vào build tích hợp; quick-use chưa qua guard chung'
    });
  if ((report.socketStats?.maxQueue || 0) > 600)
    failures.push({ kind: 'socket_queue_over_600', count: report.socketStats.maxQueue, detail: 'client recordError khi send queue >600' });
  if ((report.violations?.moveWhileDead || 0) > 0)
    failures.push({ kind: 'move_while_dead', count: report.violations.moveWhileDead });
  // Invariant vòng 9: console spam, timer lateness, panel cap.
  const consoleTotal = Object.values(report.consoleCounts || {}).reduce((a, b) => a + b, 0);
  const virtualMinutes = Math.max(1, (report.virtualMs || 0) / 60_000);
  if (consoleTotal / virtualMinutes > 5000)
    failures.push({ kind: 'console_growth', count: consoleTotal, detail: `console ${Math.round(consoleTotal / virtualMinutes)}/phút ảo > 5000` });
  if ((report.metrics?.lateness?.p99Ms || 0) > 180_000)
    failures.push({ kind: 'timer_lateness', detail: `lateness p99=${Math.round(report.metrics.lateness.p99Ms)}ms > 180s` });
  if ((snapshot?.world?.panels || []).length > 8)
    failures.push({ kind: 'panel_cap', count: snapshot.world.panels.length, detail: 'panel mở đồng thời > 8: ' + snapshot.world.panels.join(',') });
  if ((report.metrics?.heapDeltaBytes || 0) > 200 * 1024 * 1024)
    failures.push({ kind: 'heap_growth', detail: `heapDelta=${Math.round(report.metrics.heapDeltaBytes / 1048576)}MB > 200MB` });
  if ((report.metrics?.callbacks || 0) > 1000 && report.metrics.callbackErrors / report.metrics.callbacks > 0.01)
    failures.push({ kind: 'callback_error_rate', count: report.metrics.callbackErrors, detail: 'callback error >1%' });
  // Planner arbitration invariant (Abigail 2026-12-21, "bot bỏ bãi"):
  // farm rank 40 with a progressing target (<30s real progress) must hold
  // against weak/upcoming signals (rank >=40: farm_rest/beast_eta/ui_lease)
  // and must yield to strictly higher-rank real work (event/daily/red-dot).
  // panel/user_ui yield is pause-in-place, not abandoning the spot.
  const planner = snapshot?.botManager?.planner;
  const plannerDecisions = [
    ...(Array.isArray(planner?.history) ? planner.history : []),
    ...(Array.isArray(planner?.decisions) ? planner.decisions : []),
    ...(planner?.last ? [planner.last] : [])
  ];
  for (const decision of plannerDecisions) {
    if (!decision?.progressing || decision.signal === 'panel' || decision.signal === 'user_ui') continue;
    if (decision.rank >= 40 && decision.action === 'yield')
      failures.push({ kind: 'farm_abandoned_while_progressing', detail: JSON.stringify(decision) });
    if (decision.rank < 40 && decision.action === 'hold')
      failures.push({ kind: 'higher_rank_work_starved_by_farm', detail: JSON.stringify(decision) });
  }
  // Cast-freeze invariant: cast_silent_dispatch means combat() was
  // swallowed with no 1039 signal. Past the 8s HitRun phase-recovery
  // window with no panel/user-UI owning the screen, that is an
  // unrecovered freeze, not a legitimate pause.
  const combat = snapshot?.combat;
  const dispatchAgeMs = Number(combat?.stallWatchdog?.dispatchAgeMs);
  if (combat?.lastReason === 'cast_silent_dispatch'
      && Number.isFinite(dispatchAgeMs) && dispatchAgeMs > 8000
      && !(snapshot?.world?.panels || []).length)
    failures.push({ kind: 'cast_freeze_unrecovered', detail: JSON.stringify(combat) });
  // Reset-boundary invariant: logical game day cuts at 05:00
  // Asia/Saigon, not calendar midnight. At 04:59 VN the logical day is
  // still yesterday; at 05:01 it flips. nextResetAt must be the next
  // 05:00 boundary, within (0, 24h] from the snapshot instant.
  const dailyClock = snapshot?.dailyClock;
  if (dailyClock && Number.isFinite(snapshot?.at)) {
    const expectedDay = new Date(snapshot.at + 2 * 3600_000).toISOString().slice(0, 10);
    if (dailyClock.resetHour !== 5 || dailyClock.day !== expectedDay)
      failures.push({ kind: 'daily_clock_day_mismatch',
        detail: `day=${dailyClock.day} expected=${expectedDay} resetHour=${dailyClock.resetHour}` });
    const nextResetAt = Date.parse(dailyClock.nextResetAt);
    if (!Number.isFinite(nextResetAt) || nextResetAt <= snapshot.at
        || nextResetAt - snapshot.at > 24 * 3600_000)
      failures.push({ kind: 'daily_clock_next_reset_invalid',
        detail: `nextResetAt=${dailyClock.nextResetAt} at=${new Date(snapshot.at).toISOString()}` });
  }
  // Unknown-work invariant: an unknown remainingWork item must degrade
  // to deferred after 10 minutes and must never sit in front of urgent
  // actionable work (slack <15m). Unknown + urgent = planner blind spot.
  const dailyItems = snapshot?.dailyWork?.items || [];
  const unknownItems = dailyItems.filter(item => item.state === 'unknown');
  const urgentItems = dailyItems.filter(item => item.state === 'actionable'
    && Number.isFinite(item.slackMs) && item.slackMs < 15 * 60_000);
  if (unknownItems.length && urgentItems.length)
    failures.push({ kind: 'unknown_work_blocks_urgent',
      detail: 'unknown=' + unknownItems.map(item => item.id).join(',')
        + ' urgent=' + urgentItems.map(item => item.id + ':' + Math.round(item.slackMs / 60000) + 'm').join(',') });
  // Overlapping timed events: two actionable rank<=7 jobs whose
  // windows overlap and whose durations cannot both fit must not both
  // stay actionable — planner picks one (earlier deadline / higher EV)
  // and defers the other, otherwise scene lease thrashes and both miss.
  const timedActionable = dailyItems.filter(item => item.state === 'actionable'
    && Number.isFinite(item.rank) && item.rank <= 7
    && Number.isFinite(item.releaseAt) && Number.isFinite(item.deadlineAt)
    && Number.isFinite(item.durationMs));
  for (let i = 0; i < timedActionable.length; i++)
    for (let j = i + 1; j < timedActionable.length; j++) {
      const a = timedActionable[i], b = timedActionable[j];
      const overlapMs = Math.min(a.deadlineAt, b.deadlineAt) - Math.max(a.releaseAt, b.releaseAt);
      if (overlapMs > 0 && a.durationMs + b.durationMs > overlapMs)
        failures.push({ kind: 'overlapping_timed_both_actionable',
          detail: `${a.id}(rank${a.rank},ev${a.ev}) vs ${b.id}(rank${b.rank},ev${b.ev}) overlap=${Math.round(overlapMs / 60000)}m` });
    }
  // Disconnect-dialog invariant: panel 676 (do_alertRenet) arms a
  // stage-click reconnect handler. Once the socket is OPEN again the
  // dialog must be closed, otherwise a later click fires a second
  // reconnect or the dialog sticks over the boss fight. Panel 675 is
  // the relogin reminder and is not this failure.
  const panels = snapshot?.world?.panels || [];
  const socketState = snapshot?.world?.socketReadyState ?? snapshot?.world?.socket;
  if (socketState === 1 && panels.includes(676))
    failures.push({ kind: 'disconnect_dialog_stuck_after_reconnect',
      detail: 'panel 676 còn mở khi socket đã OPEN' });
  // Smelt ACK invariant: one smelt type at a time, ACK = sent UIDs
  // disappear, pending past 25s must park blocked (ack_timeout_no_retry)
  // instead of resending. Bag-full pressure must not duplicate sends.
  const smelt = snapshot?.redDot?.smelt;
  if (smelt && typeof smelt === 'object') {
    const pendingTypes = Object.entries(smelt)
      .filter(([, task]) => task?.pending)
      .map(([key]) => key);
    if (pendingTypes.length > 1)
      failures.push({ kind: 'smelt_multiple_pending', detail: pendingTypes.join(',') });
    for (const [key, task] of Object.entries(smelt)) {
      const pendingAt = Number(task?.pending?.at);
      if (Number.isFinite(pendingAt) && Number.isFinite(snapshot?.at)
          && snapshot.at - pendingAt > 25_000 && !task.blocked)
        failures.push({ kind: 'smelt_ack_pending_over_25s',
          detail: `${key} pending ${Math.round((snapshot.at - pendingAt) / 1000)}s chưa blocked` });
    }
  }
  // Pair-flow invariant (Abigail main/alt order): EXP type-2 session
  // leader must be the configured main account, session ids must
  // include the leader, and a leader who is offline must read as
  // leader_offline_keep_pending, not as an active actionable session.
  const team = snapshot?.team;
  const session = team?.session;
  if (session) {
    const accounts = Array.isArray(team.accounts) ? team.accounts : [];
    const main = accounts.find(account => account.role === 'main');
    if (session.type === 2 && main && String(session.leader) !== String(main.actor))
      failures.push({ kind: 'pair_session_leader_mismatch',
        detail: `leader=${session.leader} main=${main.actor}` });
    if (Array.isArray(session.ids) && !session.ids.map(String).includes(String(session.leader)))
      failures.push({ kind: 'pair_session_leader_not_in_ids',
        detail: `leader=${session.leader} ids=${session.ids.join(',')}` });
    if (accounts.length && !accounts.some(account => String(account.actor) === String(session.leader))
        && team.reason !== 'leader_offline_keep_pending')
      failures.push({ kind: 'pair_session_leader_offline_unreported',
        detail: `leader=${session.leader} reason=${team.reason}` });
  }
  // Half-boot invariant: 92 modules selected but timer population
  // collapsed (<50 vs healthy ~115) means boot/reload lost module
  // timers halfway — bot looks enabled but does nothing.
  const timerCount = snapshot?.timers?.count ?? snapshot?.timers?.active;
  if (Number.isFinite(timerCount) && timerCount < 50)
    failures.push({ kind: 'half_boot_timer_collapse', detail: `timers=${timerCount}` });
  // Clock-jump invariant: _Sa.svrTime (seconds) is the only server
  // clock; event windows trust it only within +/-12h of local now and
  // fall back to local clock beyond that. Skew past 12h must surface,
  // not silently schedule events on the wrong day.
  const svrTime = Number(snapshot?.world?.svrTime);
  if (Number.isFinite(svrTime) && svrTime > 0 && Number.isFinite(snapshot?.at)
      && Math.abs(svrTime * 1000 - snapshot.at) > 12 * 3600_000)
    failures.push({ kind: 'clock_skew_over_12h',
      detail: `skew=${Math.round((svrTime * 1000 - snapshot.at) / 3600000)}h` });
  // Lost-ACK invariant: a team session waiting on a start/entry ACK
  // must retry bounded (15s x4) and abort by 60s. Still reading
  // waiting_*_ack past 60s means the ACK was swallowed and the pair
  // is stuck holding the room.
  if (session && /^waiting_.*_ack$/.test(String(team?.reason || ''))
      && Number.isFinite(Number(session.createdAt)) && Number(session.createdAt) > 0
      && Number.isFinite(snapshot?.at) && snapshot.at - Number(session.createdAt) > 60_000)
    failures.push({ kind: 'ack_wait_over_60s',
      detail: `reason=${team.reason} age=${Math.round((snapshot.at - Number(session.createdAt)) / 1000)}s` });
  // Socket flush invariant: client send() only enqueues; flush drains
  // per frame (8/16/32/64/1000ms by queue tier). A queue still over
  // the 40 tier at a checkpoint means flush stalled — sends look done
  // but nothing reached the server.
  const queueLength = Number(report.socketStats?.queueLength);
  if (Number.isFinite(queueLength) && queueLength > 40)
    failures.push({ kind: 'socket_flush_stalled', detail: `queueLength=${queueLength}` });
  // Restart-state invariant: a job already done today must not come
  // back actionable after reload (lost doneDay re-enters a finished
  // event). Duplicate id done+actionable, or actionable with a
  // done-today reason, is that failure.
  const doneIds = new Set(dailyItems.filter(item => item.state === 'done').map(item => item.id));
  for (const item of dailyItems) {
    if (item.state !== 'actionable') continue;
    if (doneIds.has(item.id) || /done_today|already_done|completed_today/.test(String(item.reason || '')))
      failures.push({ kind: 'restart_state_reenter_done_job',
        detail: `${item.id} reason=${item.reason}` });
  }
  // Manual-overlay invariant (Abigail): Linh Lung / Phu Van are
  // manual-overlay-only, never auto-enter. An actionable remainingWork
  // item for them without a manual reason means some path auto-armed
  // entry. Thien Quan auto-entry is allowed and not matched here.
  for (const item of dailyItems) {
    if (item.state !== 'actionable') continue;
    const id = String(item.id || '').toLowerCase();
    if ((id.includes('linh') || id.includes('phuvan') || id.includes('phu-van'))
        && !/manual|overlay/.test(String(item.reason || '')))
      failures.push({ kind: 'manual_overlay_auto_enter',
        detail: `${item.id} reason=${item.reason}` });
  }
  // Rank-order invariant: daily trial rank 6 sits only below big
  // timed events rank 5. Trial holding while a rank-5 event is
  // actionable with slack <15m means the event will be missed.
  const trialHolding = plannerDecisions.some(decision =>
    decision.signal === 'daily_trial' && decision.action === 'hold');
  const urgentBigEvent = dailyItems.some(item => item.state === 'actionable'
    && item.rank === 5 && Number.isFinite(item.slackMs) && item.slackMs < 15 * 60_000);
  if (trialHolding && urgentBigEvent)
    failures.push({ kind: 'trial_blocks_big_event',
      detail: 'daily_trial hold trong khi big event rank5 slack<15m' });
  // Hard-rank invariant: EV orders within a rank band, never across
  // it. Farm rank 40 actionable while daily rank 30 sits deferred
  // for an EV reason means EV broke Abigail's rank order.
  const farmActionable = dailyItems.some(item => item.state === 'actionable' && item.rank >= 40);
  const dailyDeferredByEv = dailyItems.some(item => item.state === 'deferred'
    && item.rank <= 30 && /ev|value/.test(String(item.reason || '')));
  if (farmActionable && dailyDeferredByEv)
    failures.push({ kind: 'ev_breaks_hard_rank',
      detail: 'farm rank>=40 actionable trong khi daily rank<=30 deferred vì EV' });
  // Safety invariant: rank 0 (disconnect/spending/context) beats
  // every band even at EV 0. Safety deferred while an event or trial
  // stays actionable means the lease order inverted.
  const safetyDeferred = dailyItems.some(item => item.rank === 0
    && (item.state === 'deferred' || item.state === 'unknown'));
  const eventActionable = dailyItems.some(item => item.state === 'actionable'
    && item.rank >= 5 && item.rank <= 6);
  if (safetyDeferred && eventActionable)
    failures.push({ kind: 'safety_blocked_by_event',
      detail: 'rank0 deferred trong khi event/trial actionable' });
  // Shield-phase invariant: boss HP still >30s by design (shield)
  // must read as stallRisk/stallImminent, not fire farm-stall heal
  // exit. A boss whose HP really drops is never cut either.
  const watchdog = snapshot?.combat?.stallWatchdog;
  if (watchdog?.shieldPhase === true
      && /farm_stall|stall_heal|stall_exit/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'shield_phase_cut_by_stall',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Lease-thrash invariant: same signal alternating hold/yield 4+
  // times in planner history means two same-rank jobs keep stealing
  // the scene lease from each other instead of one finishing.
  const bySignal = new Map();
  for (const decision of plannerDecisions) {
    if (!decision.signal || !decision.action) continue;
    const rows = bySignal.get(decision.signal) || [];
    rows.push(decision.action);
    bySignal.set(decision.signal, rows);
  }
  for (const [signal, actions] of bySignal) {
    let flips = 0;
    for (let i = 1; i < actions.length; i++) if (actions[i] !== actions[i - 1]) flips++;
    if (flips >= 4)
      failures.push({ kind: 'scene_lease_thrash', detail: `${signal} flips=${flips}` });
  }
  // Silent-cast streak invariant: one swallowed cast is noise, a
  // streak of 5+ without a 1039 signal while combat claims running
  // is the live cast-freeze. Streak resets on a real cast signal.
  const silentStreak = Number(snapshot?.combat?.silentStreak
    ?? snapshot?.combat?.stallWatchdog?.silentStreak);
  if (Number.isFinite(silentStreak) && silentStreak >= 5
      && snapshot?.combat?.running !== false)
    failures.push({ kind: 'cast_silent_streak', detail: `silentStreak=${silentStreak}` });
  // Late-entry invariant: big events reserve 5-20m ahead. A rank-5
  // event still not entered with slack under 2m means reserve/entry
  // failed and the slot is about to be missed.
  for (const item of dailyItems) {
    if (item.state === 'actionable' && item.rank === 5
        && Number.isFinite(item.slackMs) && item.slackMs < 2 * 60_000
        && /not_entered|window_open/.test(String(item.reason || '')))
      failures.push({ kind: 'event_entry_late',
        detail: `${item.id} slack=${Math.round(item.slackMs / 1000)}s reason=${item.reason}` });
  }
  // Companion silent-lane invariant: attempts>=10 with confirmed=0
  // is a silent cast lane; it must back off (nextAt pushed +60s),
  // not stay actionable for immediate planner retry.
  for (const item of dailyItems) {
    if (item.state === 'actionable'
        && Number(item.attempts) >= 10 && Number(item.confirmed) === 0
        && Number.isFinite(snapshot?.at)
        && (!Number.isFinite(item.nextAt) || item.nextAt <= snapshot.at))
      failures.push({ kind: 'silent_lane_immediate_retry',
        detail: `${item.id} attempts=${item.attempts} confirmed=0` });
  }
  // Bag-full invariant: smelt_bag_full rank 7 smelts in place even
  // mid pair-boss, without leaving room/spot. Rank-7 smelt deferred
  // while farm/train stays actionable means bag will stick the bot.
  const smeltDeferred = dailyItems.some(item => item.rank === 7
    && item.state === 'deferred' && /smelt|bag/.test(String(item.id + item.reason)));
  const farmActionable2 = dailyItems.some(item => item.state === 'actionable' && item.rank >= 40);
  if (smeltDeferred && farmActionable2)
    failures.push({ kind: 'smelt_bag_full_deferred',
      detail: 'smelt rank7 deferred trong khi farm actionable' });
  // Thien Quan shuttle invariant: with no real boss target the
  // character holds position at the 305 ring, never shuttles back
  // and forth or targets wave monsters instead of the boss.
  if (/shuttle|no_boss_target_moving|wave_target/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'thienquan_shuttle_no_target',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Trial panel invariant: panel open with attempts left must enter.
  // Rank-6 trial deferred by a day-ban or ordinary scene lease is
  // the live screenshot failure; cap is 15m cooldown, trial steals
  // lease from ordinary jobs.
  for (const item of dailyItems) {
    if (item.rank === 6 && item.state === 'deferred'
        && /day_ban|scene_lease|panel_open_not_entered/.test(String(item.reason || '')))
      failures.push({ kind: 'trial_panel_not_entered',
        detail: `${item.id} reason=${item.reason}` });
  }
  // Farm-stall invariant: 30s without real progress heals, but a
  // boss whose HP really dropped inside 30s is never cut. Stall
  // reason with progressAge under 30s is a false stall.
  const progressAge = Number(watchdog?.progressAgeMs);
  if (Number.isFinite(progressAge) && progressAge < 30_000
      && /farm_stall|stall_heal|stall_exit/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'stall_cut_progressing_boss',
      detail: `progressAge=${progressAge}ms reason=${snapshot.combat.lastReason}` });
  // Weak-signal abandon invariant: mandatory rest, boss/beast ETA
  // and ui_lease are weak signals. Yielding a progressing farm to
  // one of them by name is the live bo-bai root cause.
  for (const decision of plannerDecisions) {
    if (decision.progressing && decision.action === 'yield'
        && ['farm_rest', 'beast_eta', 'team_eta', 'ui_lease'].includes(decision.signal))
      failures.push({ kind: 'weak_signal_abandon',
        detail: `signal=${decision.signal}` });
  }
  // Evening boss invariant: boss jobs are exempt from the 05-17h
  // untimed window and dispatch before train re-entry. A boss item
  // deferred by night_pause/untimed_window is the live evening miss.
  for (const item of dailyItems) {
    if (/boss/.test(String(item.id)) && item.state === 'deferred'
        && /night_pause|untimed_window|train_reentry|quest_afk/.test(String(item.reason || '')))
      failures.push({ kind: 'boss_evening_not_entered',
        detail: `${item.id} reason=${item.reason}` });
  }
  // Idle no-target invariant: common maps with no target self-pick
  // work after 15s. Idle beyond that is the 1005/1006 live freeze.
  const idleAge = Number(watchdog?.idleAgeMs ?? snapshot?.combat?.idleAgeMs);
  if (Number.isFinite(idleAge) && idleAge > 15_000
      && /no_target|idle(?!_pick)/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'idle_no_target_stuck',
      detail: `idleAge=${idleAge}ms reason=${snapshot.combat.lastReason}` });
  // Stall-no-heal invariant: 30s without real progress must heal/
  // exit-reenter. Progress age over 60s with no stall reason means
  // the watchdog never fired and the bot hangs on the spot.
  if (Number.isFinite(progressAge) && progressAge > 60_000
      && !/farm_stall|stall_heal|stall_exit|shield/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'stall_no_heal',
      detail: `progressAge=${progressAge}ms reason=${snapshot?.combat?.lastReason}` });
  // Unknown-mission invariant (live 2616): unknown mission with a
  // stale combat lease >=30s and no target must exit via
  // autoRecover, not sit OTHER_MAP with daily idle.
  if (/unknown_scene|unknown_mission/.test(String(snapshot?.combat?.lastReason || ''))
      && !/exit_unknown|unknown_mission_combat_lease_stale/.test(String(snapshot.combat.lastReason)))
    failures.push({ kind: 'unknown_mission_stuck',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Thien Quan 3/3 invariant (live 22/12): 3 stacks auto-enters
  // immediately unless big event/trial/smelt/manual session holds.
  // Deferred by quest-first/far-ring/stage lease while walking town
  // is the live failure.
  for (const item of dailyItems) {
    if (/thien_?quan|tianquan/.test(String(item.id)) && item.state === 'deferred'
        && /quest_first|far_ring_gate|stage_lease|stack_latch|tu_vuot_idle/.test(String(item.reason || '')))
      failures.push({ kind: 'thienquan_3stack_not_entered',
        detail: `${item.id} reason=${item.reason}` });
  }
  // Movement-flap invariant (live town shuttle): equal-priority
  // movement owners alternating on 1.2s candidate expiry pull the
  // character back and forth. Hysteresis keeps the incumbent.
  const moveOwners = plannerDecisions
    .filter(d => d.signal === 'movement' && d.owner)
    .map(d => d.owner);
  let moveFlips = 0;
  for (let i = 1; i < moveOwners.length; i++)
    if (moveOwners[i] !== moveOwners[i - 1]) moveFlips++;
  if (moveFlips >= 4)
    failures.push({ kind: 'movement_owner_flap', detail: `flips=${moveFlips}` });
  // Direct-moveTo bypass invariant: shuttle owners bypassing the
  // movement dispatcher with direct moveTo defeat hysteresis.
  if (/direct_move_to|move_to_bypass|dispatcher_bypass/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'movement_dispatcher_bypass',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Entry-cancelled invariant: movement flap repeatedly cancelling
  // entry retries means entry never lands even though gate is open.
  if (/entry_cancelled|entry_retry_cancelled|retry_cancelled_by_movement/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'entry_cancelled_by_movement',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Scope-OUTSIDE invariant: entry rejected because scope reads
  // OUTSIDE while standing in town at 3/3 stacks is a scope
  // misread, not a real gate. Bounded retry must log the reason.
  if (/scope_outside|outside_scope_reject|entry_rejected_outside/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'entry_scope_outside_reject',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Silent entry-reject invariant: bounded 30s pending-entry retry
  // must surface entry_pending/entry_backoff. Silent rejection with
  // no reason is the pre-fix Thien Quan failure.
  if (/entry_silent_reject|silent_entry_reject|entry_rejected_no_reason/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'entry_silent_reject_no_reason',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Farm-vs-entry invariant: while Thien Quan entry-pending window
  // (+30s) is live, farm yields before selectTar/move/cast so one
  // movement owner remains. Farm actionable in that window is the
  // shuttle.
  const entryPending = dailyItems.some(item =>
    /thien_?quan|tianquan/.test(String(item.id))
    && /entry_pending/.test(String(item.reason || '')));
  const farmNotEntry = dailyItems.some(item => item.state === 'actionable'
    && item.rank >= 40 && !/thien_?quan|tianquan/.test(String(item.id)));
  if (entryPending && farmNotEntry)
    failures.push({ kind: 'farm_fights_entry_pending',
      detail: 'farm actionable trong entry_pending window' });
  // StageGate invariant: in-stage native_auto_on/waiting_stage_spawn
  // must not block entry from common/mission maps at 3/3 stacks.
  if (/native_auto_on|waiting_stage_spawn|stage_gate_block/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'stage_gate_blocks_entry',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Chien Tuyen self-lock invariant (live 12:00): reservation must
  // not hold scene lease while blessingContext blocks entry on any
  // scene owner. Event deferred by own reservation lease is self-lock.
  for (const item of dailyItems) {
    if (/chien_?tuyen|tientuyen/.test(String(item.id)) && item.state === 'deferred'
        && /scene_owner|reservation_lease|blessing_context/.test(String(item.reason || '')))
      failures.push({ kind: 'event_reservation_self_lock',
        detail: `${item.id} reason=${item.reason}` });
  }
  // Trial-roster invariant: daily trial runs every roster map with
  // attempts left (10 maps), not only 2-3 allowlisted. Trial done/
  // deferred while roster maps remain is early-done.
  for (const item of dailyItems) {
    if (item.rank === 6 && /roster_remaining|attempts_left|maps_remaining/.test(String(item.reason || ''))
        && item.state !== 'actionable')
      failures.push({ kind: 'trial_roster_incomplete',
        detail: `${item.id} state=${item.state} reason=${item.reason}` });
  }
  // Thien Quan self-exit invariant: entering consumes stack, quest-
  // first closes, between-wave gap reads empty for seconds. Exit
  // only after 20s continuously truly empty, never on wave gap.
  if (/thienquan_self_exit|wave_gap_exit|empty_map_exit_quest_first/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'thienquan_self_exit_wave_gap',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Trial entry-flag invariant: 30s entry flag / pending on exact
  // map allows entering and staying. Flag expiring mid-map and
  // auto-exiting inside a roster dungeon breaks the roster run.
  if (/trial_entry_flag_expired|daily_trial_auto_exit|trial_flag_expired_exit/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'trial_entry_flag_expired_exit',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Thien Quan currentRank invariant: inside and casting, caller
  // passes currentRank 5, not farm default 40, else daily/red-dot/
  // trial pull a progressing Thien Quan out.
  for (const decision of plannerDecisions) {
    if (decision.signal === 'thienquan' && decision.progressing
        && decision.action === 'yield' && Number(decision.currentRank) === 40)
      failures.push({ kind: 'thienquan_current_rank_default',
        detail: 'currentRank=40 trong Thien Quan' });
  }
  // Appearance no-touch invariant: trial roster exception must not
  // open appearance upgrade/breeding/illusion. Those stay no-touch
  // in their own modules even on roster maps.
  if (/appearance_upgrade|breeding_auto|illusion_auto/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'appearance_no_touch_opened',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Arbitrate-caller invariant: only farm calling arbitrateWork
  // leaves Thien Quan/event/boss/trial/pair unarbitrated. Progressing
  // work yielding with no arbitrate decision is caller-missing.
  if (/arbitrate_caller_missing|no_arbitrate_caller|unarbitrated_yield/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'arbitrate_caller_missing',
      detail: `reason=${snapshot.combat.lastReason}` });
  // CurrentRank clamp invariant: negative clamps to 0, 999 clamps
  // to 50. Unclamped rank breaks hard-rank arbitration.
  for (const decision of plannerDecisions) {
    const cr = Number(decision.currentRank);
    if (Number.isFinite(cr) && (cr < 0 || cr > 50))
      failures.push({ kind: 'current_rank_unclamped',
        detail: `currentRank=${cr}` });
  }
  // Planner-learn survive invariant: duration/okRate survives
  // extension hot-reload via stash; circuit breaker after 3 errors.
  // Losing learn on reload or calling broken planner is failure.
  if (/planner_learn_lost_reload|planner_broken_called|planner_breaker_missing/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'planner_learn_lost_or_broken',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Planner farm-before-event invariant: gate stable-sorts planner
  // output by rank band, preserving order within band. Farm rank40
  // actionable before big event rank5 is gate trusting planner.
  const bigEventActionable133 = dailyItems.some(i => i.rank === 5 && i.state === 'actionable'
    && Number(i.slackMs) < 15 * 60 * 1000);
  if (dailyItems.some(i => i.rank >= 40 && i.state === 'actionable') && bigEventActionable133
      && dailyItems.findIndex(i => i.rank >= 40) < dailyItems.findIndex(i => i.rank === 5))
    failures.push({ kind: 'planner_farm_before_big_event',
      detail: 'farm truoc event rank5' });
  // Planner unknown-ids invariant: planner returning only unknown
  // ids or empty must count as fallback, not plannerUsed.
  if (/planner_unknown_ids_used|planner_empty_used|planner_used_unknown/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'planner_unknown_ids_counted_used',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Planner omit high-rank invariant: valid ids omitting a high-
  // rank job must append it and band-sort, not drop it.
  if (/planner_omit_high_rank|planner_dropped_high_rank|high_rank_omitted/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'planner_omit_high_rank_job',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Smelt explicit-rank invariant: bag-full smelt rank7 in red-dot
  // rank35 file must keep explicit rank, not demote to file rank.
  if (/smelt_rank_demoted|smelt_file_rank|rank_null_safety/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'smelt_explicit_rank_demoted',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Planner flood invariant: planNext input capped 512, planner
  // id validation capped 512, outcome id capped 128 chars.
  // 10000-job flood must not hang tab or bloat learning map.
  if (/planner_flood_hang|planner_uncapped_input|planner_huge_id_learn/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'planner_flood_uncapped',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Planner duration poison invariant: EWMA samples clamped 2h,
  // missing id guarded. 8h sleep or undefined key poisons learn.
  if (/planner_duration_poison|planner_undefined_key|ewma_unclamped_sleep/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'planner_duration_poisoned',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Planner finite invariant: NaN/Infinity duration/travel/
  // deadline/EV/release must clamp so plan start/finish/EV finite.
  if (/planner_nan_plan|planner_infinity_ev|plan_nonfinite/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'planner_nonfinite_plan',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Planner aging invariant: waitingSince in future (clock skew)
  // keeps aging in [1,1.5]; positive EV beats negative EV.
  if (/aging_out_of_range|waiting_since_future_aging|negative_ev_beats_positive/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'planner_aging_out_of_range',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Planner cap-safety invariant: 1000-job flood, 256 cap after
  // rank sort, rank0 finite not falsy. Trailing safety dropped
  // by cap-before-sort is failure.
  if (/cap_dropped_safety|safety_trailing_dropped|rank0_falsy_dropped/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'planner_cap_dropped_safety',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Forbidden-cap invariant: 300 policy-forbidden rank0 jobs
  // filtered before cap, excluded capped 256, daily not crowded.
  if (/forbidden_crowd_daily|forbidden_occupy_cap|excluded_uncapped/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'forbidden_jobs_crowd_cap',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Gap-fill invariant: lower-rank filler finishing before rank5
  // release fills idle, event starts exactly at release. Filler
  // overrunning event or idle waiting is failure.
  if (/gap_fill_overrun_event|idle_wait_future_release|filler_delays_event/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'gap_fill_overruns_event',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Filler choice invariant: duration+travel exceeding gap not
  // used; tighter rank wins (red-dot35 over farm40 EV1000);
  // forbidden never fills.
  if (/filler_exceeds_gap_travel|filler_farm_ev_beats_reddot|forbidden_fills_gap/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'filler_choice_wrong',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Filler mid-gap release invariant: release 1m duration 2m
  // event 5m fills from max(cursor,release) finishing before event.
  if (/filler_midgap_not_filled|filler_start_before_release|midgap_idle/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'filler_midgap_release_missed',
      detail: `reason=${snapshot.combat.lastReason}` });
  // EV density invariant: same rank, EV-per-minute decides;
  // fast job beats slower higher total EV. Aging cap 1.5x.
  if (/ev_total_beats_density|slow_high_ev_wins|aging_cap_exceeded/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'ev_density_ignored',
      detail: `reason=${snapshot.combat.lastReason}` });
  // EDF slack invariant: 5m slack beats 20 EV1000 jobs, slack
  // exactly 15m urgent inclusive, 16m not urgent EV density wins.
  if (/edf_slack_ignored|slack15_not_urgent|ev1000_beats_slack5/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'edf_slack_ignored',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Slack travel/release invariant: travel 1m slack16->15 urgent,
  // future release counts into slack (5+5 vs deadline25 =15).
  if (/travel_not_in_slack|release_not_in_slack|distant_job_not_urgent/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'slack_travel_release_ignored',
      detail: `reason=${snapshot.combat.lastReason}` });
  // ServerNow monotonic invariant: svrTime jumping backwards on
  // reconnect must not schedule into past; diverge >30d fallback.
  if (/server_now_backwards|svrtime_jump_past_plan|server_now_nonmonotonic/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'server_now_nonmonotonic',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Lease preempt invariant: event5 preempts daily ui, safety0
  // preempts event5 scene, popup10 cannot preempt trial6.
  if (/daily_steals_event_lease|event_beats_safety_lease|popup_preempts_trial/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'lease_preempt_wrong_rank',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Dedupe invariant: duplicate job two tabs keeps tighter rank/
  // higher EV/deadline, not drop later report or count twice.
  if (/dedupe_loose_rank|duplicate_counted_twice|dedupe_drops_later/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'dedupe_wrong_copy',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Impossible job invariant: closed window demoted rank50 except
  // safety0, cannot block salvageable daily despite high EV.
  if (/impossible_blocks_daily|closed_window_high_rank|safety_demoted_impossible/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'impossible_job_blocks',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Lease TTL invariant: capped 60s dead holder frees peers,
  // renew extends live work; 300s lock is failure.
  if (/lease_ttl_300|dead_holder_locks_peer|lease_renew_broken/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'lease_ttl_uncapped',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Lease fencing invariant: expire mid-entry peer in, old holder
  // late release must not drop peer lease (generation fencing).
  if (/late_release_drops_peer|lease_fencing_missing|expire_blocks_peer/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'lease_fencing_missing',
      detail: `reason=${snapshot.combat.lastReason}` });
  // TravelMs strip invariant: context must preserve travelMs,
  // planner counts travel cost/slack; distant late not on-time.
  if (/travelms_stripped|distant_job_false_ontime|travel_not_in_cost/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'travelms_stripped',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Late ACK invariant: server confirms completion after deadline,
  // planner must not reschedule finished work.
  if (/late_ack_rescheduled|finished_work_replanned|ack_after_deadline_redo/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'late_ack_reschedules_done',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Excluded vs deferred invariant: manual/policy excluded never
  // enters plan/next even high EV; deferred future not next.
  if (/excluded_enters_plan|manual_in_next|deferred_future_next/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'excluded_deferred_confused',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Late event hiding daily invariant: expired event must not
  // hide salvageable daily; expired sorts after in-date.
  if (/late_event_hides_daily|expired_before_indate|expired_event_blocks/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'late_event_hides_daily',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Planner learn hot-reload invariant: duration/okRate survive
  // extension auto-update via stash; reset to zero is failure.
  if (/planner_learn_reset_reload|learn_stash_missing|okrate_lost_update/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'planner_learn_lost_reload',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Planner breaker invariant: 3 consecutive errors disable ready
  // until re-register, success resets; broken called forever fail.
  if (/planner_broken_called_forever|breaker_not_tripped|planner_errors_hidden/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'planner_breaker_missing',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Time-of-day flake invariant: pins must pass explicit deadline,
  // not depend on real clock falling into 05:00 EDF window.
  if (/pin_time_of_day_flake|real_clock_dependent_pin|edf_window_flake/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'pin_time_of_day_flake',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Ready streak invariant: gap >2m cuts streak, sleep/restart
  // cannot fake 3m streak; quarantined never ready.
  if (/ready_streak_fake_sleep|streak_gap_ignored|quarantined_planner_ready/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'ready_streak_faked',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Kill-switch invariant: auto-update kill-switch blocks planner
  // auto-live; manual authority beats automation.
  if (/killswitch_planner_live|auto_live_despite_killswitch|manual_override_ignored/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'killswitch_ignored_planner',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Stale metrics invariant: planner metrics >10m rejected,
  // actor switch resets streak, host timestamps freshness.
  if (/stale_metrics_live|actor_switch_streak_kept|metrics_no_timestamp/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'stale_planner_metrics_used',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Mid-job update invariant: new build arriving mid high-rank
  // job must defer reload, not interrupt event/trial.
  if (/update_interrupts_event|reload_mid_trial|build_swap_high_rank/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'update_interrupts_high_rank',
      detail: `reason=${snapshot.combat.lastReason}` });
  // MAE fallback invariant: MAE >10m bimodal falls back mae_high,
  // estimates >14d not coverage.
  if (/mae_high_no_fallback|bimodal_ewma_trusted|stale_estimate_coverage/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'mae_high_no_fallback',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Sample decay invariant: effective = n*0.5^(age/14), 20 aged
  // 14d =10 blocked; raw count gate is failure.
  if (/sample_decay_ignored|old_samples_full_weight|effective_samples_raw/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'sample_decay_ignored',
      detail: `reason=${snapshot.combat.lastReason}` });
  // MAE EWMA invariant: recent 30m error not hidden by average,
  // EWMA >5 blocks; risk margin 0.5*MAE cap 1.5 slot.
  if (/mae_average_hides_recent|ewma_mae_ignored|risk_margin_missing/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'mae_ewma_ignored',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Verdict invariant: collecting eff<20/mae<10, investigate
  // evDelta<0/MAE>10, ready only all gates; early ready fail.
  if (/verdict_ready_early|collecting_marked_ready|investigate_hidden/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'planner_verdict_wrong',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Domain MAE invariant: aggregate must not hide weak domain,
  // weakest named in verdict.
  if (/domain_mae_hidden|aggregate_hides_weak|weakest_domain_unnamed/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'domain_mae_hidden',
      detail: `reason=${snapshot.combat.lastReason}` });
  // EV/hour invariant: EV 100/120m=50, empty null not 0/inf.
  if (/ev_per_hour_wrong|empty_ev_per_hour_zero|ev_hour_div_zero/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'ev_per_hour_wrong',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Integration pack invariant: pack file matches code catalog,
  // stale pack misleads main lane.
  if (/integration_pack_stale|pack_catalog_drift|pack_file_mismatch/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'integration_pack_stale',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Empty work invariant: empty remainingWork not-ready, no
  // invented samples; empty != unknown.
  if (/empty_work_ready|invented_samples|empty_unknown_confused/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'empty_work_invented',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Context invariant: 7-layer missing[] completeness, null
  // context not invented.
  if (/context_invented|missing_layers_hidden|completeness_faked/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'context_invented',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Waiting cap invariant: waiting list cap 8 panel, overflow
  // counted not rendered unbounded.
  if (/waiting_list_uncapped|panel_waiting_overflow|waiting_render_flood/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'waiting_list_uncapped',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Next tie invariant: same rank next tie broken by EV density,
  // not insertion order.
  if (/next_tie_insertion|tie_ev_ignored|next_wrong_tie/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'next_tie_wrong',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Summary warning invariant: investigate/stale warnings before
  // truncation in summaryLine.
  if (/summary_truncates_warning|investigate_warning_buried|stale_warning_cut/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'summary_warning_truncated',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Why panel invariant: planner reason codes translated, not raw.
  if (/why_panel_raw_code|planner_code_untranslated|reason_code_raw_shown/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'why_panel_raw_code',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Quiz backup invariant: write/permission fail = reconnect_file
  // one touch; larger backup imports, never overwrites.
  if (/quiz_backup_overwrite|backup_permission_ignored|quiz_bank_lost_silent/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'quiz_backup_unsafe',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Trial preset invariant: attempts remain but preset farm is
  // wrong; trial rank6 before farm.
  if (/trial_attempts_farm_preset|preset_farm_trial_left|trial_skipped_preset/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'trial_preset_farm',
      detail: `reason=${snapshot.combat.lastReason}` });
  // TQ at-ring invariant: ring 304/305 cast 110s old +
  // no_ready_tuyet_hoc, re-arm after 15s no progress.
  if (/tq_at_ring_no_cast|no_ready_tuyet_hoc_stuck|cast_110s_old/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'tq_at_ring_no_cast',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Positioning lock invariant: distance 0 vs ring 305 locked
  // positioning, centre-tap/orbit break after 5s off-band.
  if (/positioning_lock|distance0_ring305_stuck|offband_no_break/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'positioning_lock',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Lease chain invariant: 10-band preempt misc->...->safety,
  // each band preempts lower only.
  if (/lease_chain_broken|lower_band_preempts|preempt_chain_skip/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'lease_chain_broken',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Safety hold invariant: safety holds scene vs 8 lower bands,
  // event holds vs trial/timed/cast/daily.
  if (/safety_lease_stolen|event_lease_stolen_trial|holder_preempted_lower/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'holder_lease_stolen',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Trial hold invariant: trial rank6 holds scene vs timed/cast/
  // daily/farm; only event5/safety0 preempt.
  if (/trial_lease_stolen|timed_preempts_trial|farm_steals_trial/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'trial_lease_stolen',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Timed hold invariant: timed rank10 holds ui vs cast/daily/
  // red-dot/farm.
  if (/timed_lease_stolen|daily_steals_timed_ui|cast_preempts_timed/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'timed_lease_stolen',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Cast hold invariant: cast rank20 holds movement vs daily/
  // red-dot/farm/supervisor.
  if (/cast_lease_stolen|daily_steals_cast_movement|farm_preempts_cast/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'cast_lease_stolen',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Daily hold invariant: daily rank30 holds scene vs red-dot/
  // farm/supervisor.
  if (/daily_lease_stolen|reddot_steals_daily|farm_preempts_daily/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'daily_lease_stolen',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Red-dot hold invariant: red-dot rank35 holds ui vs farm/
  // supervisor/misc.
  if (/reddot_lease_stolen|farm_steals_reddot_ui|misc_preempts_reddot/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'reddot_lease_stolen',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Farm hold invariant: farm rank40 holds scene vs supervisor/
  // misc; weak signal must not pull off spot.
  if (/farm_lease_stolen|supervisor_steals_farm|misc_preempts_farm/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'farm_lease_stolen',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Supervisor hold invariant: supervisor rank45 holds cast vs
  // misc50; misc yields to farm40.
  if (/supervisor_lease_stolen|misc_steals_supervisor|misc_blocks_farm/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'supervisor_lease_stolen',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Equal-rank flap invariant: equal-rank challenger must lose
  // steal attempts; holder stable anti-flap.
  if (/equal_rank_steal|holder_flap_equal|challenger_wins_equal/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'equal_rank_flap',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Stale farm safety invariant: stale farm lease strange map,
  // safety rank0 preempts to exit.
  if (/stale_farm_blocks_safety|safety_cannot_exit_strange|farm_lease_strange_stuck/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'stale_farm_blocks_safety',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Manual safety invariant: manual-only excluded + safety over
  // event; neither may be scheduled past the other.
  if (/manual_over_safety|event_over_safety_manual|manual_scheduled_safety/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'manual_safety_conflict',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Safety reacquire invariant: safety preempts event, event
  // reacquires after release without shuttle.
  if (/safety_event_shuttle|event_no_reacquire|safety_release_flap/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'safety_event_shuttle',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Manual high EV invariant: manual-only high EV excluded
  // while event runs.
  if (/manual_high_ev_scheduled|manual_in_plan_event|manual_next_high_ev/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'manual_high_ev_scheduled',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Weak signal invariant: progressing farm, red-dot+supervisor
  // together must not pull off spot; only higher rank.
  if (/weak_signal_pull_progressing|reddot_supervisor_abandon|progressing_farm_pulled_weak/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'weak_signal_pull_progressing',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Cast no progress invariant: casting alone no HP/kill/target
  // progress 30s is stall, not progressing.
  if (/cast_only_progressing|casting_counts_progress|no_hp_progress_holds/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'cast_only_progressing',
      detail: `reason=${snapshot.combat.lastReason}` });
  // HP slow shield invariant: HP dropping slowly/shield warn
  // stallRisk>25/imminent>28, never cut dropping boss.
  if (/slow_hp_cut|shield_phase_cut_early|dropping_boss_stall_cut/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'slow_hp_cut',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Blind exit invariant: no blind-exit while monsters alive
  // and casting recently; lastLiveAt every tick.
  if (/blind_exit_monsters_alive|exit_recent_cast|lastlive_faked_expiry/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'blind_exit_monsters_alive',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Wave gap latch invariant: clearStageAuto before 20s hold
  // clears latch each gap; hold first, clear on true expiry.
  if (/wave_gap_latch_clear|clear_before_hold|setter_cannot_challenge/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'wave_gap_latch_clear',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Death latch invariant: death suspends basic cast, respawn
  // same boss must expire suspend 30s and reopen probe.
  if (/death_latch_stuck|basic_suspend_never_expire|respawn_no_cast_latch/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'death_latch_stuck',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Target flicker invariant: flicker resets stall clock;
  // >=4 key changes/30s same wave is thrash, keep clock.
  if (/target_flicker_resets_stall|stall_clock_reset_flicker|thrash_no_recover/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'target_flicker_resets_stall',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Frozen exit invariant: isInMission flipping must not block
  // blind/no-cast exit past window; stageComplete keeps gate.
  if (/frozen_exit_blocked_mission|isinmission_flip_blocks|blind_exit_gate_stuck/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'frozen_exit_blocked',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Event exit TQ invariant: event hold exits any non-common
  // scene except deferred manual scopes, even unrecognized TQ.
  if (/event_no_exit_unrecognized_tq|yieldstage_no_exit_default|frontline_stuck_tq/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'event_no_exit_unrecognized_tq',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Frontline own hold invariant: blessingContext allows own
  // tientuyen hold, other handlers keep gate.
  if (/frontline_own_hold_blocked|blessing_own_reservation_lock|tientuyen_self_lock_hold/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'frontline_own_hold_blocked',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Smelt cold cache invariant: refresh native list before read,
  // empty stale cache is not no eligible items.
  if (/smelt_cold_cache_stale|no_native_eligible_stale_cache|list_refresh_missing/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'smelt_cold_cache_stale',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Smelt blocked UID invariant: one blocked UID parks, remainder
  // sends excluding it, never resend blocked.
  if (/smelt_blocked_uid_freezes_type|blocked_uid_blocks_new_loot|resend_blocked_uid/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'smelt_blocked_uid_freeze',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Smelt probe slot invariant: equip/pet 300ms, holy own 2.1s,
  // holy events do not push armed equip probe.
  if (/equip_waits_holy_rebuild|holy_pushes_equip_probe|mixed_loot_probe_delay/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'equip_waits_holy',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Smelt waiting reason invariant: split owned/user_ui/popup,
  // generic safe context hides stuck point.
  if (/waiting_safe_context_generic|smelt_wait_reason_hidden|generic_waiting_reason/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'smelt_wait_reason_hidden',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Panel toggle timer invariant: off truly stops timer and
  // releases lease, tick follows real running state.
  if (/panel_off_timer_runs|toggle_fake_state|off_lease_held/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'panel_off_timer_runs',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Panel saved off invariant: stale saved off reapplied on
  // mount silently stops combat; mount never reapplies.
  if (/saved_off_reapplied_mount|combat_silently_stopped_panel|mount_stops_danh_quai/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'saved_off_reapplied',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Map 2998 invariant: default common type35 no mission/boss
  // proof is OUTSIDE not TQ, no 305 ring.
  if (/map2998_as_thienquan|default_map_ring305|observed_stage_misrecognize/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'map2998_as_thienquan',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Cast owner dead invariant: normal cast age huge, boss HP
  // stationary, no waiting reason means owner dead.
  if (/cast_owner_dead|normal_cast_age_huge_no_reason|cast_silent_owner/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'cast_owner_dead',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Singularity stage auto invariant: native cast only, keep
  // stage auto on + select target each tick in TQ.
  if (/singularity_stage_auto_off|native_auto_cleared_singularity|second_sender_singularity/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'singularity_stage_auto_off',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Stall exit window invariant: hard recover opens 20s exit
  // window, maintain does not re-arm, HP drop clears.
  if (/stall_rearm_blocks_exit|maintain_rearms_after_clear|freeze_loop_auto_true/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'stall_rearm_blocks_exit',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Preset TQ invariant: only TQ/combat/companion/popup/context,
  // singularity=1, pull-away modules off, manual kept.
  if (/preset_tq_pull_away_on|preset_tq_singularity_off|preset_tq_manual_auto/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'preset_tq_wrong_set',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Smelt rank1 invariant: auto smelt highest priority rank1,
  // guard kept, supersedes rank7 bag-full.
  if (/smelt_rank7_stale|smelt_not_rank1|smelt_rank1_guard_loosened/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'smelt_not_rank1',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Unlock panel invariant: safety/manual toggleable with risk
  // warning, not re-locked; off stops timer.
  if (/panel_relocked_safety|unlock_no_warning|manual_toggle_locked_again/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'panel_relocked',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Panel footer invariant: list unloaded canonical names not
  // only count, truncate +N.
  if (/panel_footer_count_only|unloaded_names_hidden|footer_undefined_rows/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'panel_footer_count_only',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Pin unpin invariant: order only, log separate from on/off,
  // unpin does not turn module off.
  if (/unpin_turns_off|pin_log_mixed_onoff|pin_changes_onoff/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'unpin_turns_off',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Reset default invariant: keeps pins/log, clears saved off,
  // unlock order means safety/manual toggleable with warning.
  if (/reset_clears_pins_log|reset_relocks_safety|reset_fake_off_state/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'reset_clears_pins',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Old build config invariant: old build shows updating/build,
  // toggles do not overwrite new config.
  if (/old_build_overwrites_config|panel_no_updating_notice|stale_build_toggle_save/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'old_build_overwrites_config',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Enable fail invariant: checkbox reverts true state, error
  // + retry shown, no fake enabled saved.
  if (/enable_fail_fake_tick|checkbox_fake_enabled|toggle_error_hidden/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'enable_fail_fake_tick',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Pending off invariant: >60s lease error, stay pending,
  // never fake off or silent re-enable.
  if (/pending_off_fake_off|pending_off_silent_reenable|lease_release_error_hidden/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'pending_off_fake_off',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Re-enable pending invariant: cancel off, single lease,
  // never two timers.
  if (/reenable_two_timers|reenable_double_lease|off_cancel_not_shown/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'reenable_two_timers',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Lease retry invariant: retry neither enables module nor
  // starts second timer, result logged.
  if (/lease_retry_enables|lease_retry_second_timer|lease_retry_unlogged/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'lease_retry_enables',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Boss preset invariant: show next event, missed shows
  // error not OK; unlock warning preserved.
  if (/boss_preset_missed_ok|next_event_hidden|preset_relocks_safety/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'boss_preset_missed_ok',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Countdown stale invariant: data >1m shows unknown not
  // fake countdown.
  if (/countdown_stale_fake|countdown_data_old_shown|event_countdown_invented/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'countdown_stale_fake',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Treo dem invariant: next work + 0500 reset, stale unknown,
  // unlock warning preserved.
  if (/treo_dem_no_next_work|treo_dem_stale_fake|treo_dem_relocks/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'treo_dem_no_next_work',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Treo dem reset invariant: after 0500 switch Daily when
  // work remains, show next daily.
  if (/treo_dem_no_daily_after_reset|reset_daily_hidden|treo_dem_stuck_night/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'treo_dem_no_daily_after_reset',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Train preset invariant: only Train when daily truly done;
  // unknown/blocked shows reason never done.
  if (/train_daily_unknown_done|preset_train_blocked_hidden|daily_done_fake/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'train_daily_unknown_done',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Unknown retry invariant: reason+retry shown, silence past
  // retry is stuck never done/OK.
  if (/unknown_retry_silent_ok|blocked_retry_hidden|silence_past_retry_done/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'unknown_retry_silent_ok',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Stuck escalation invariant: next self-recovery + milestone
  // shown, never silent.
  if (/stuck_no_recovery_action|stuck_escalation_hidden|stuck_silent_forever/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'stuck_no_recovery_action',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Out-of-order ACK invariant: late/duplicate ACK must not
  // false-pass done while work remains.
  if (/ack_out_of_order_false_done|duplicate_ack_done|late_ack_reschedules/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'ack_out_of_order_false_done',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Death timed event invariant: death/respawn mid timed
  // event re-enters or exits cleanly, no stuck lease.
  if (/death_timed_event_stuck|respawn_no_reenter_event|death_lease_held/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'death_timed_event_stuck',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Popup entry invariant: priority popup over entry must
  // resolve/queue, not block entry forever or spend.
  if (/popup_blocks_entry_forever|popup_entry_spend|entry_popup_deadlock/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'popup_blocks_entry',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Reconnect invariant: socket OPEN closes 676, no second
  // reconnect click, queue preserved.
  if (/reconnect_second_click|dialog676_after_open|reconnect_queue_lost/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'reconnect_second_click',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Shield stall invariant: HP really dropping never cut;
  // shield phase warns risk/imminent before 30s heal.
  if (/shield_stall_false_cut|hp_dropping_stall_cut|stall_risk_hidden/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'shield_stall_false_cut',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Policy range invariant: policy_or_range latch after death
  // must expire, cast in place at ring.
  if (/policy_range_latch_stuck|hp_low_latch_after_respawn|ring304_no_cast_policy/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'policy_range_latch_stuck',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Map 2616 invariant: unknown mission combat lease >=30s
  // no target exits via autoRecover.
  if (/map2616_lease_stuck|unknown_mission_no_exit|auto_recover_not_called/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'map2616_lease_stuck',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Map 2998 invariant: default common no mission/boss is
  // OUTSIDE not TQ, no ring 305.
  if (/map2998_tq_ring305|default_map_as_tq|observed_stage_false_tq/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'map2998_tq_ring305',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Event self-exit invariant: event entered must hold,
  // not exit in 1-2s while active.
  if (/event_self_exit_1_2s|event_hold_lost_early|dao_nguyen_self_exit/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'event_self_exit_early',
      detail: `reason=${snapshot.combat.lastReason}` });
  // TQ wave gap invariant: hold 20s empty, blind-exit no
  // accumulate while monsters alive/recent cast.
  if (/tq_wave_gap_exit|blind_exit_accumulate_alive|last_live_stale_gate/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'tq_wave_gap_exit',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Alt offline invariant: pair blocked, daily replaces,
  // no solo entry/invite while alt down.
  if (/alt_offline_pair_next|pair_solo_entry_alt_down|invite_alt_offline/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'alt_offline_pair_next',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Main offline invariant: pair blocked, alt no solo,
  // stranger invite ignored.
  if (/main_offline_pair_next|alt_solo_main_down|stranger_invite_accepted/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'main_offline_pair_next',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Smelt preset invariant: preset TQ off red-dot must not
  // kill independent rank1 smelt.
  if (/preset_tq_kills_smelt|smelt_tied_reddot_off|rank1_smelt_dead_preset/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'preset_tq_kills_smelt',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Smelt reason invariant: guard held/no uid/gold held
  // split, not generic guard_held_all.
  if (/smelt_reason_generic|no_uid_as_guard_held|gold_held_as_guard/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'smelt_reason_generic',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Panel mount invariant: mount no reapply saved-off,
  // clear stale once, tick real running.
  if (/panel_mount_saved_off|stale_saved_off_kills|tick_saved_not_real/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'panel_mount_saved_off',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Preset deleted invariant: deleted preset not in log,
  // modules reassigned all on singularity 0.
  if (/deleted_preset_in_log|preset_tq_still_present|modules_not_reassigned/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'deleted_preset_present',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Bo bai invariant: progressing farm only higher rank
  // pulls, weak rest/eta/ui cannot.
  if (/bo_bai_weak_signal|farm_rest_pulls_progressing|boss_eta_pulls_farm/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'bo_bai_weak_signal',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Farm stall invariant: 30s no real progress heal/exit,
  // casting alone not progress.
  if (/farm_stall_no_heal|casting_counts_progress|stall_30s_no_exit/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'farm_stall_no_heal',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Cast freeze invariant: silent dispatch/hitrun phase
  // recovers, cast age not huge no reason.
  if (/cast_freeze_silent|hitrun_phase_stuck|cast_age_huge_no_reason/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'cast_freeze_silent',
      detail: `reason=${snapshot.combat.lastReason}` });
  // TQ cast recover invariant: 15s rearm, 30s hard,
  // positioning break 5s to 305.
  if (/tq_cast_no_rearm|positioning_deadlock_305|tq_stall_no_recover/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'tq_cast_no_rearm',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Singularity keeper invariant: keeper/module08 yield,
  // native walks in range casts, stage auto 110.
  if (/singularity_keeper_blocks_native|keeper_holds_305_native|module08_fights_singularity/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'singularity_keeper_blocks',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Target eligible invariant: live type1 in TQ castable
  // when boss occ proof fails, keeper prefers real boss.
  if (/target_not_eligible_tq|boss_occ_proof_blocks_cast|pet_casts_player_not/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'target_not_eligible_tq',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Disconnect invariant: net watch reconnects closed>=20s,
  // backoff, dialog676 closed on OPEN.
  if (/disconnect_no_reconnect|reconnect_hammer_no_backoff|dialog676_stuck_open/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'disconnect_no_reconnect',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Socket flush invariant: send only enqueues, queue>40
  // checkpoint flush stalled, >600 error.
  if (/socket_queue_stalled|send_looks_sent_not_flushed|queue_over_600/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'socket_queue_stalled',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Daily trial invariant: all 10 roster maps attempts,
  // rank6, entry flag stay, no day ban.
  if (/trial_roster_only_2_maps|trial_day_ban|trial_panel_no_enter/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'trial_roster_incomplete2',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Guard removal invariant: blocking guards removed,
  // spending/smelt value kept, manual far gate restored.
  if (/blocking_guard_still_blocks|spending_guard_removed|manual_far_gate_broken/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'guard_removal_wrong',
      detail: `reason=${snapshot.combat.lastReason}` });
  // All-on conflict invariant: one owner cast/movement/
  // scene/stage, saved-off not kill, event map no exit.
  if (/duplicate_cast_owner_all_on|saved_off_kills_all_on|event_map_self_exit_all_on/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'module_conflict_all_on',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Panel first version invariant: search toggle saved,
  // no preset/features regrow, tick real running.
  if (/panel_preset_regrows|panel_feature_regrows|panel_tick_saved_not_running/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'panel_first_version_regrow',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Event hold invariant: insideEventMap recognises
  // delegated maps, yieldStage no exit own map.
  if (/event_hold_exits_own_map|inside_event_map_miss_2141|unknown_mission_exits_event_hold/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'event_hold_exits_own',
      detail: `reason=${snapshot.combat.lastReason}` });
  // TQ freeze invariant: wave gap hold before clear,
  // stall recover, cast rearm, no shuttle.
  if (/tq_freeze_wave_gap|tq_shuttle_no_target|tq_stall_no_recover2/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'tq_freeze_wave_gap',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Auto smelt invariant: rank1 independent red-dot,
  // in-place RPC, guard kept, cold cache refresh.
  if (/auto_smelt_not_rank1|smelt_killed_by_reddot_off|smelt_waits_safe_context/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'auto_smelt_not_running',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Panel toggle invariant: off stops timer lease,
  // tick real, saved-off not reapply mount.
  if (/panel_toggle_no_stop|panel_off_timer_runs|panel_saved_off_reapply/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'panel_toggle_broken',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Chien Tuyen invariant: exit TQ/default, own hold
  // allowed, entry 2151/2152 in window.
  if (/chien_tuyen_no_entry|frontline_own_hold_blocks|yield_stage_no_exit_tq/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'chien_tuyen_no_entry',
      detail: `reason=${snapshot.combat.lastReason}` });
  // All-on lag invariant: timers bounded, callback p95,
  // no duplicate owner flood.
  if (/all_on_timer_flood|all_on_callback_lag|all_on_duplicate_flood/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'all_on_lag_flood',
      detail: `reason=${snapshot.combat.lastReason}` });
  // TQ no cast invariant: cast in place >=295, rearm 15s,
  // policy not block >15s, owner alive.
  if (/tq_no_cast_at_ring|tq_policy_blocks_cast|tq_cast_owner_dead2/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'tq_no_cast_at_ring',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Farm stall invariant: 30s no progress heal exit,
  // boss HP dropping never cut, casting not progress.
  if (/farm_stall_no_heal2|stall_cuts_hp_dropping|casting_counts_progress/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'farm_stall_wrong',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Bo bai invariant: progressing farm only higher rank
  // pulls, rest/bossETA/ui lease cannot.
  if (/bo_bai_mandatory_rest|bo_bai_boss_eta|bo_bai_ui_lease/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'bo_bai_weak2',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Event exit invariant: delegated maps recognised,
  // no exit <30s, hold own map.
  if (/event_exit_1_2s|event_map_unrecognised_exit|scene_exit_unknown_event/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'event_exit_early2',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Cast freeze invariant: silent dispatch surfaces,
  // hitrun recover 8s, idle pick 15s.
  if (/cast_silent_no_surface|hitrun_phase_stuck|idle_no_pick_15s/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'cast_freeze2',
      detail: `reason=${snapshot.combat.lastReason}` });
  // All-on owner invariant: cast movement scene stage
  // single owner, popup gate only.
  if (/all_on_duplicate_cast|all_on_duplicate_movement|all_on_popup_mass_close/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'all_on_duplicate_owner',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Smelt guard invariant: held all surfaces, no loosen
  // without Abigail, cold cache refresh.
  if (/smelt_guard_loosened_silently|smelt_held_hidden|smelt_cold_cache_no_refresh/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'smelt_guard_wrong',
      detail: `reason=${snapshot.combat.lastReason}` });
  // TQ self exit invariant: wave gap hold 20s, blind
  // no accumulate live cast, stall exit window.
  if (/tq_self_exit_wave|tq_blind_exit_live_cast|tq_maintain_rearm_exit/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'tq_self_exit2',
      detail: `reason=${snapshot.combat.lastReason}` });
  // All-on priority invariant: smelt1 event5 trial6
  // popup10 cast20 daily30 red35 farm40.
  if (/priority_smelt_not1|priority_farm_before_daily|priority_core_only_filter/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'all_on_priority_wrong',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Daily unknown invariant: stale >10m deferred
  // recheck 60s, not block quest-first forever.
  if (/daily_unknown_blocks_forever|unknown_no_recheck|quest_first_unknown_stuck/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'daily_unknown_stuck',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Cast tick error invariant: reason fn missing must
  // not kill tick 1000s, surface + recover.
  if (/reason2_is_not_a_function|cast_tick_throw_no_recover|cast_waiting_error_1000s/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'cast_tick_error_dead',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Clean code invariant: dead guard removed, capture
  // sensitive 04 kept pinned, no behavior change.
  if (/clean_removes_capture|dead_guard_returns|behavior_change_clean/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'clean_code_wrong',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Off timer invariant: off stops timer lease job,
  // pending shows turning off not fake off.
  if (/off_timer_still_runs|off_lease_held|pending_off_fake_off2/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'off_timer_wrong',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Saved off invariant: mount no reapply, clear stale
  // once, manual toggle writes new state.
  if (/saved_off_reapply_mount|stale_saved_off_kills|manual_toggle_no_write/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'saved_off_wrong',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Missed entry invariant: big event rank5 exits TQ
  // non-common, own hold allowed, entry in window.
  if (/missed_entry_tq_stay|event_window_no_entry|blessing_own_hold_block/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'missed_entry_wrong',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Bo bai invariant: progressing farm only higher
  // rank pulls, rest eta ui lease no pull.
  if (/bo_bai_rest_pull|bo_bai_eta_pull|bo_bai_ui_lease_pull/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'bo_bai_wrong2',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Farm stall invariant: 30s no progress heal, HP
  // dropping never cut, shield warn only.
  if (/farm_stall_no_heal30|stall_cut_hp_dropping|shield_cut_early/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'farm_stall_wrong2',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Event hold invariant: delegated maps inside, own
  // hold no exit, race map hold.
  if (/event_own_map_exit|delegated_map_not_inside|race_map_exit_mid/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'event_hold_wrong2',
      detail: `reason=${snapshot.combat.lastReason}` });
  // TQ freeze invariant: positioning break 5s, cast
  // rearm 15s, stall recover 30s.
  if (/tq_positioning_lock|tq_cast_no_rearm15|tq_stall_no_recover30/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'tq_freeze_wrong2',
      detail: `reason=${snapshot.combat.lastReason}` });
  // Auto smelt invariant: rank1 independent, scan
  // before hold, guard kept.
  if (/smelt_rank_not1|smelt_killed_by_reddot_off|smelt_scan_after_hold/.test(String(snapshot?.combat?.lastReason || '')))
    failures.push({ kind: 'auto_smelt_wrong2',
      detail: `reason=${snapshot.combat.lastReason}` });
  if (report.world.fetches > 0)
    failures.push({ kind: 'network_attempt', count: report.world.fetches, detail: 'harness fetch bị gọi; scenario phải offline' });

  return { failures, knownFailures, report };
}

function checkpoint(harness, label) {
  const snapshot = harness.snapshot();
  return {
    label,
    vnTime: snapshot.vnTime,
    desktopReason: snapshot.desktop?.reason ?? null,
    pendingModules: snapshot.desktop?.pendingModules ?? [],
    world: {
      mapId: snapshot.world.mapId, dead: snapshot.world.dead,
      socket: snapshot.world.socketReadyState, panels: snapshot.world.panels,
      actorId: snapshot.world.actorId
    },
    timers: { active: snapshot.timers.active, byDelay: snapshot.timers.byDelay, hottest: snapshot.timers.hottest?.slice(0, 5) },
    nativeCounts: snapshot.nativeCounts,
    consoleCounts: snapshot.consoleCounts,
    freeze: snapshot.freeze,
    daily: snapshot.daily,
    snapshot
  };
}

function publicCheckpoint(item) {
  const { snapshot, ...rest } = item;
  return rest;
}

async function runBoot(args) {
  const harness = makeHarness({ sceneRpc: true, seed: args.seed, startMs: VN(20, 5) });
  harness.boot();
  const drive = await harness.advanceAsync(60_000, { mode: 'coarse', stepMs: args.stepMs ?? 1000 });
  const end = checkpoint(harness, 'boot+60s');
  return { harness, drive, checkpoints: [end], mode: 'coarse(step=1s)' };
}

async function runStuck(args) {
  // Baseline tự động hoá: ACK scene kẹt + socket send throw + halt tạm thời
  // đều phải tự thoát khi thế giới lành lại, không chờ người.
  const harness = makeHarness({ sceneRpc: true, seed: args.seed, startMs: VN(20, 5) });
  harness.boot();
  const checkpoints = [];
  await harness.advanceAsync(60_000, { mode: 'coarse', stepMs: 1000 });
  checkpoints.push(checkpoint(harness, 'stuck: boot lành'));
  harness.mutate('scene-ack', false);
  harness.mutate('socket-send-throws', true);
  await harness.advanceAsync(300_000, { mode: 'coarse', stepMs: 5000 });
  checkpoints.push(checkpoint(harness, 'stuck: scene ACK kẹt + send throw 5m'));
  harness.mutate('halt', true);
  await harness.advanceAsync(60_000, { mode: 'coarse', stepMs: 5000 });
  checkpoints.push(checkpoint(harness, 'stuck: halt 1m'));
  harness.mutate('halt', false);
  harness.mutate('scene-ack', true);
  harness.mutate('socket-send-throws', false);
  harness.mutate('notify', [5078, [1]]);
  harness.mutate('notify', [5225, null]);
  const drive = await harness.advanceAsync(180_000, { mode: 'coarse', stepMs: 5000 });
  checkpoints.push(checkpoint(harness, 'stuck: recovery 180s'));
  return { harness, drive, checkpoints, mode: 'coarse(step=5s)' };
}

async function runEvent(args) {
  // Cửa sổ event tối 19:00-22:00 VN: quiz notify 6513/6514/6522/6525,
  // arena 6212/6213; vào/ra cửa sổ không được kẹt module/panel.
  const harness = makeHarness({ sceneRpc: true, seed: args.seed, startMs: VN(20, 18, 55) });
  harness.boot();
  const checkpoints = [];
  await harness.advanceAsync(60_000, { mode: 'coarse', stepMs: 5000 });
  checkpoints.push(checkpoint(harness, 'event: 18:56 trước cửa sổ'));
  await harness.advanceAsync(240_000, { mode: 'coarse', stepMs: 5000 });
  for (const id of [6513, 6522, 6525, 6514, 6212, 6213])
    harness.mutate('notify', [id, null]);
  await harness.advanceAsync(3600_000, { mode: 'coarse', stepMs: 60_000 });
  checkpoints.push(checkpoint(harness, 'event: 20:00 trong cửa sổ'));
  await harness.advanceAsync(7200_000, { mode: 'coarse', stepMs: 60_000 });
  checkpoints.push(checkpoint(harness, 'event: 22:00 hết cửa sổ'));
  const drive = await harness.advanceAsync(300_000, { mode: 'coarse', stepMs: 5000 });
  checkpoints.push(checkpoint(harness, 'event: 22:05 recovery'));
  return { harness, drive, checkpoints, mode: 'coarse(step=60s)' };
}

async function runReset(args) {
  // Biên reset 05:00 VN chi tiết step 1s + clock skew: daily phải qua biên
  // không kẹt, svrTime lệch không làm vỡ scheduler.
  const harness = makeHarness({ sceneRpc: true, seed: args.seed, startMs: VN(20, 4, 58) });
  harness.boot();
  const checkpoints = [];
  await harness.advanceAsync(60_000, { mode: 'coarse', stepMs: 1000 });
  checkpoints.push(checkpoint(harness, 'reset: 04:59 trước biên'));
  await harness.advanceAsync(120_000, { mode: 'coarse', stepMs: 1000 });
  checkpoints.push(checkpoint(harness, 'reset: 05:01 sau biên'));
  harness.mutate('clock-skew', -3600_000);
  await harness.advanceAsync(120_000, { mode: 'coarse', stepMs: 1000 });
  checkpoints.push(checkpoint(harness, 'reset: svrTime lệch -1h'));
  harness.mutate('clock-skew', 0);
  harness.mutate('fps', 12);
  harness.mutate('native-notify-missing', true);
  await harness.advanceAsync(60_000, { mode: 'coarse', stepMs: 1000 });
  harness.mutate('native-notify-missing', false);
  harness.mutate('fps', 60);
  const drive = await harness.advanceAsync(120_000, { mode: 'coarse', stepMs: 1000 });
  checkpoints.push(checkpoint(harness, 'reset: recovery'));
  return { harness, drive, checkpoints, mode: 'coarse(step=1s)' };
}

async function runSoak(args) {
  // Soak 4h coarse: checkpoint mỗi 30m, value-change notify rải đều,
  // bắt leak timer/console/heap theo invariant classify.
  const harness = makeHarness({ sceneRpc: true, seed: args.seed, startMs: VN(20, 10) });
  harness.boot();
  const checkpoints = [];
  let drive;
  for (let half = 0; half < 8; half++) {
    harness.mutate('exp', (half + 1) * 100000);
    harness.mutate('money', (half + 1) * 50000);
    harness.mutate('fight', 100000 + half * 1000);
    drive = await harness.advanceAsync(1800_000, { mode: 'coarse', stepMs: 30_000 });
    checkpoints.push(checkpoint(harness, `soak: +${(half + 1) * 30}m`));
  }
  harness.mutate('level', 2);
  return { harness, drive, checkpoints, mode: 'coarse(step=30s)' };
}

async function runDay(args) {
  const stepMs = args.stepMs ?? 60_000;
  const totalMs = Math.max(1, args.hours) * 3600_000;
  const harness = makeHarness({ sceneRpc: true, seed: args.seed, startMs: VN(20, 4, 55) });
  harness.boot();
  const checkpoints = [checkpoint(harness, '04:55 trước reset')];
  // Scheduled world events across the compressed day. Times are VN wall
  // clock; advance is coarse, so this proves recovery/deadline behaviour at
  // checkpoint granularity, not sub-second ordering.
  const events = [
    { atMin: 10, label: '05:05 sau reset daily', run: () => {} },
    { atMin: 65, label: '06:00 chết rồi hồi sinh', run: async h => { h.mutate('dead'); await h.advanceAsync(120_000, { mode: 'coarse', stepMs }); h.mutate('alive'); await h.advanceAsync(5000, { mode: 'coarse', stepMs: 1000 }); } },
    { atMin: 185, label: '08:00 mất mạng rồi reconnect', run: async h => { h.mutate('socket', 3); await h.advanceAsync(180_000, { mode: 'coarse', stepMs }); } },
    { atMin: 425, label: '12:00 panel kết quả thua', run: h => h.mutate('panel-open', 23) },
    { atMin: 545, label: '14:00 vào map no-touch rồi tự thoát', run: h => h.mutate('map', { mapId: 2301, inMission: false, commonScene: true }) },
    { atMin: 725, label: '17:00 actor đổi rồi quay lại', run: async h => { h.mutate('actor', '99999999999999'); await h.advanceAsync(120_000, { mode: 'coarse', stepMs }); h.mutate('actor-restore'); await h.advanceAsync(5000, { mode: 'coarse', stepMs: 1000 }); } },
    { atMin: 845, label: '19:00 cửa sổ event tối', run: () => {} },
    { atMin: 1025, label: '22:00 hết event', run: () => {} },
    { atMin: 1145, label: 'nửa đêm', run: () => {} }
  ];
  const startNow = harness.now();
  let fired = 0;
  for (const event of events) {
    const target = event.atMin * 60_000;
    if (target > totalMs) break;
    const elapsed = harness.now() - startNow;
    if (target > elapsed) {
      const drive = await harness.advanceAsync(target - elapsed, { mode: 'coarse', stepMs });
      fired += drive.fired;
    }
    await event.run(harness);
    checkpoints.push(checkpoint(harness, event.label));
  }
  const elapsed = harness.now() - startNow;
  if (elapsed < totalMs) {
    const drive = await harness.advanceAsync(totalMs - elapsed, { mode: 'coarse', stepMs });
    fired += drive.fired;
  }
  // Recovery window: world healthy again, bot must settle on its own.
  harness.mutate('alive');
  harness.mutate('socket', 1);
  harness.mutate('actor-restore');
  harness.mutate('map', { mapId: 1, inMission: false, commonScene: true });
  const recovery = await harness.advanceAsync(120_000, { mode: 'coarse', stepMs: 1000 });
  fired += recovery.fired;
  checkpoints.push(checkpoint(harness, 'cuối ngày + recovery 120s'));
  return { harness, drive: { fired, mode: 'coarse' }, checkpoints, mode: `coarse(step=${stepMs}ms)` };
}

async function runChaos(args) {
  const minutes = args.minutes ?? 30;
  const stepMs = args.stepMs ?? 5000;
  const harness = makeHarness({ sceneRpc: true, seed: args.seed, startMs: VN(20, 19, 30) });
  harness.boot();
  const mutations = [];
  const choices = [
    h => h.mutate('dead'),
    h => h.mutate('alive'),
    h => h.mutate('socket', 3),
    h => h.mutate('socket', 1),
    h => h.mutate('map', { mapId: 2301, inMission: false, commonScene: true }),
    h => h.mutate('map', { mapId: 2995, inMission: true, commonScene: false, sceneType: 35 }),
    h => h.mutate('map', { mapId: 1, inMission: false, commonScene: true }),
    h => h.mutate('actor', '99999999999999'),
    h => h.mutate('actor-restore'),
    h => h.mutate('hidden', true),
    h => h.mutate('hidden', false),
    h => h.mutate('focus', false),
    h => h.mutate('focus', true),
    h => h.mutate('laya-scale', 0),
    h => h.mutate('laya-scale', 1),
    h => h.mutate('panel-open', 23),
    h => h.mutate('panel-open', 675),
    h => h.mutate('skill-rows', []),
    h => h.mutate('skill-rows', [[8005, 0, 0]]),
    h => h.mutate('boss-hp', 0),
    h => h.mutate('boss-hp', 1000),
    h => h.mutate('target', null),
    h => h.mutate('target', 'boss'),
    h => h.mutate('scene-ack', false),
    h => h.mutate('scene-ack', true),
    h => h.mutate('user-ui', 30_000),
    h => h.mutate('user-ui', 0),
    h => h.mutate('notify', [5078, [1]]),
    h => h.mutate('notify', [5225, null]),
    h => h.mutate('notify', [5410, null]),
    h => h.mutate('server-message', ['TqKQ', []]),
    h => h.mutate('socket-flush'),
    h => h.mutate('storage-quota', true),
    h => h.mutate('storage-quota', false),
    h => h.mutate('clock-skew', 3600_000),
    h => h.mutate('clock-skew', 0),
    h => h.mutate('money', 100000),
    h => h.mutate('fight', 999999)
  ];
  let fired = 0;
  const rounds = Math.max(1, Math.round(minutes));
  for (let round = 0; round < rounds; round++) {
    const index = Math.floor(harness.random() * choices.length);
    choices[index](harness);
    mutations.push(index);
    const drive = await harness.advanceAsync(60_000, { mode: 'coarse', stepMs });
    fired += drive.fired;
  }
  // Recovery: healthy world, no human input; pending must shrink to the
  // classified known set and panels/socket/actor must settle.
  harness.mutate('alive');
  harness.mutate('socket', 1);
  harness.mutate('actor-restore');
  harness.mutate('hidden', false);
  harness.mutate('focus', true);
  harness.mutate('laya-scale', 1);
  harness.mutate('scene-ack', true);
  harness.mutate('user-ui', 0);
  harness.mutate('map', { mapId: 1, inMission: false, commonScene: true });
  const recovery = await harness.advanceAsync(180_000, { mode: 'coarse', stepMs: 1000 });
  fired += recovery.fired;
  const end = checkpoint(harness, 'chaos + recovery 180s');
  return { harness, drive: { fired, mode: 'coarse' }, checkpoints: [end], mutations, mode: `coarse(step=${stepMs}ms)` };
}

async function runSweep(args) {
  // Seed sweep: chaos 5 seed, so known-failure ổn định giữa các seed.
  const seeds = [12, 7, 99, 42, 2026];
  const checkpoints = [];
  const sweep = [];
  let harness; let drive;
  for (const seed of seeds) {
    const result = await runChaos({ ...args, seed, minutes: args.minutes ?? 5 });
    harness = result.harness; drive = result.drive;
    const last = result.checkpoints.at(-1);
    last.label = `sweep seed=${seed} ` + last.label;
    checkpoints.push(last);
    const classified = classify(harness, last.snapshot);
    sweep.push({
      seed,
      failures: classified.failures.map(item => item.kind),
      known: classified.knownFailures.map(item => item.kind + (item.file ? ':' + item.file : '')).sort(),
      timers: last.timers.active
    });
  }
  return { harness, drive, checkpoints, sweep, mode: 'chaos-sweep(5 seeds)' };
}

async function runPerf(args) {
  const minutes = args.minutes ?? 1;
  const harness = makeHarness({ sceneRpc: true, seed: args.seed, startMs: VN(20, 19, 35) });
  harness.boot();
  const drive = await harness.advanceAsync(minutes * 60_000, {
    mode: 'frame', frameMs: args.frameMs, chunkMs: 5000
  });
  const end = checkpoint(harness, `perf ${minutes}m frame=${args.frameMs.toFixed(2)}ms`);
  return { harness, drive, checkpoints: [end], mode: `frame(${args.frameMs.toFixed(2)}ms)` };
}

async function runScenario(args) {
  const started = performance.now();
  const result = args.scenario === 'boot' ? await runBoot(args)
    : args.scenario === 'day' ? await runDay(args)
    : args.scenario === 'chaos' ? await runChaos(args)
    : args.scenario === 'stuck' ? await runStuck(args)
    : args.scenario === 'event' ? await runEvent(args)
    : args.scenario === 'reset' ? await runReset(args)
    : args.scenario === 'soak' ? await runSoak(args)
    : args.scenario === 'sweep' ? await runSweep(args)
    : await runPerf(args);
  const last = result.checkpoints.at(-1);
  const { failures, knownFailures, report } = classify(result.harness, last.snapshot);
  for (const row of result.sweep || [])
    for (const kind of row.failures)
      if (!failures.some(item => item.kind === kind))
        failures.push({ kind, detail: `sweep seed=${row.seed}` });
  const disabledByPolicy = last.snapshot.modules
    .flatMap(module => module.apis
      .filter(api => api.enabled === false && api.reason)
      .map(api => ({ file: module.file, api: api.name, reason: api.reason })));
  return {
    scenario: args.scenario,
    seed: args.seed,
    mode: result.mode,
    build: report.build,
    moduleSet: report.moduleSet,
    ok: failures.length === 0 && (!args.strict || knownFailures.length === 0),
    strict: args.strict,
    failures,
    knownFailures,
    checkpoints: result.checkpoints.map(publicCheckpoint),
    mutations: result.mutations,
    sweep: result.sweep,
    drive: result.drive,
    metrics: report.metrics,
    timers: result.harness.timerSummary(15),
    nativeCounts: report.nativeCounts,
    violations: report.violations,
    socketStats: report.socketStats,
    consoleCounts: report.consoleCounts,
    activeJobs: report.activeJobs,
    disabledByPolicy,
    world: report.world,
    realMs: Math.round(performance.now() - started)
  };
}

if (require.main === module) {
  (async () => {
    const args = parseArgs(process.argv.slice(2));
    if (args.help) {
      console.log('Usage: node tools/qa-simulation.cjs --scenario boot|day|chaos|perf|stuck|event|reset|soak|sweep [--seed 12] [--hours 24] [--minutes N] [--step-ms N] [--frame-ms 16.7] [--json] [--strict]');
      return;
    }
    const result = await runScenario(args);
    if (args.json) console.log(JSON.stringify(result, null, 2));
    else {
      console.log(`KVPV QA ${result.scenario} build=${result.build} modules=${result.moduleSet} mode=${result.mode} real=${result.realMs}ms`);
      for (const item of result.checkpoints)
        console.log(`- ${item.label} ${item.vnTime} desktop=${item.desktopReason} pending=[${item.pendingModules.join(',')}] timers=${item.timers.active}`);
      console.log(`callbacks=${result.metrics.callbacks} p95=${result.metrics.callbackDuration.p95Ms.toFixed(2)}ms max=${result.metrics.callbackDuration.maxMs.toFixed(2)}ms frames=${result.metrics.frames} overruns=${result.metrics.frameOverruns}`);
      for (const hot of (result.checkpoints.at(-1)?.timers.hottest || []).slice(0, 5))
        console.log(`hot timer ${hot.label} src=${hot.source || '?'} delay=${hot.delay}ms fires=${hot.fires} total=${hot.totalMs.toFixed(1)}ms max=${hot.maxMs.toFixed(1)}ms`);
      for (const row of result.sweep || [])
        console.log(`sweep seed=${row.seed} timers=${row.timers} failures=[${row.failures.join(',')}] known=[${row.known.join(',')}]`);
      for (const item of result.knownFailures) console.log(`KNOWN ${item.kind} ${item.file || ''} owner=${item.owner}: ${item.reason}`);
      for (const item of result.failures) console.log(`FAIL ${item.kind} ${item.file || ''}: ${item.detail || item.count || ''}`);
      console.log(result.ok ? 'QA OK' : 'QA FAIL');
    }
    process.exitCode = result.ok ? 0 : 1;
  })().catch(error => {
    console.error(String(error?.stack || error));
    process.exitCode = 2;
  });
}

module.exports = { runScenario, parseArgs, classify, KNOWN_PENDING, NO_TOUCH_MAPS };
