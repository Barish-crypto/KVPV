/* Cụm A dashboard v2 data layer (live/dashboard-v2.cjs): pure functions
 * over the real /api/status shape (monitor-local.cjs), raw timers
 * scheduler (runtime-v1.js), red-dot catalog/status (01), spend status
 * (02-scene) and Linh Lung status (17). Missing data must stay
 * null/'chưa có'/available:false — never invented zeros.
 *   node --test tests/logic/dashboard-v2-data.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const require = createRequire(import.meta.url);
const v2 = require(path.join(ROOT, 'live/dashboard-v2.cjs'));

const NOW = new Date(2027, 0, 2, 11, 0, 0).getTime();

// Shape copied from monitor-local.cjs EVAL_EXPR + applyProfileState +
// readOpsStatus (fields trimmed, types identical).
function sampleStatus() {
  return {
    ok: true,
    cdpPort: 9222,
    latestBuildId: '525199224aa6',
    at: NOW,
    diag: { targets: 3, gamePages: 1, actors: 1 },
    rows: [{
      title: 'game',
      actor: '12345',
      name: 'Test',
      loaded: true,
      isDead: false,
      hpPct: 90,
      targetHpPct: null,
      eventHold: '',
      priority: { tiers: null, leases: {} },
      initErrors: [],
      total: 3,
      activeCount: 2,
      map: 'THIEN_QUAN #12',
      ctx: null,
      nightTqOnly: false,
      dailyJob: '',
      tqStage: 'Ải 12',
      buildId: '525199224aa6',
      redDotPending: '63, 454',
      freezeHeal: { on: true, state: '', idleMs: 0, lastAction: { action: 'cast_heal', at: NOW - 60000 }, lastError: '' },
      perf: { level: 0, scanFloor: 0, probeDrift: 5, frameGap: 0, classification: '', intervals: 80, coalesced: 0, scheduler: null },
      scheduler: {
        enabled: true, tickP50Ms: 1.2, tickP95Ms: 6.5, deferred: 12,
        coalescedSkips: 3, overBudget: 0,
        bands: { realtime: { timers: 10, fires: 100 }, background: { timers: 20, fires: 50 } },
      },
      schedulerPill: { cls: 'ok', text: 'Lập lịch p95 6.5ms', title: '' },
      modules: [
        { id: 'KVPV_LINHLUNG_TH', k: 'Linh Lung Tháp', g: 'KVPV_LINHLUNG_TH', on: false, r: 'linh_lung_entry_arg_unverified', canToggle: true, pinned: true, tier: 1 },
        { id: 'KVPV_RED_DOT_MODULE', k: 'Chấm Đỏ', g: 'KVPV_RED_DOT_MODULE', on: true, r: 'waiting_safe_context', canToggle: true, pinned: true, tier: 1 },
        { id: 'KVPV_DAILY', k: 'Daily (05-17h)', g: 'KVPV_DAILY', on: true, r: '', canToggle: true, pinned: true, tier: 1 },
      ],
    }],
    ops: {
      at: NOW - 5000,
      ageMs: 5000,
      autoOptIn: true,
      pending: null,
      failed: null,
      spawnError: null,
      lastGitCheck: { status: 'ok', at: NOW - 120000 },
      health: { level: 'ok', line: 'ops ổn' },
      planner: null,
      plannerDecision: null,
    },
  };
}

test('redact: secret keys, nested, bearer/query scrub, caps, cycles, getters', () => {
  const cyclic = { a: 1 };
  cyclic.self = cyclic;
  const out = v2.redact({
    token: 'abc', nested: { Cookie: 'x', password: 'p', apiKey: 'k', keep: 'v' },
    list: [{ authorization: 'Bearer xyz' }, 'Bearer abcdefgh1234', 'https://x/?token=sekret&ok=1'],
    long: 'x'.repeat(900),
    cyclic,
    fn: () => 1,
    big: 10n,
    nan: Number.NaN,
  });
  assert.equal(out.token, '[redacted]');
  assert.equal(out.nested.Cookie, '[redacted]');
  assert.equal(out.nested.password, '[redacted]');
  assert.equal(out.nested.apiKey, '[redacted]');
  assert.equal(out.nested.keep, 'v');
  assert.equal(out.list[0].authorization, '[redacted]');
  assert.ok(!JSON.stringify(out).includes('abcdefgh1234'));
  assert.ok(!JSON.stringify(out).includes('sekret'));
  assert.ok(out.long.length < 600 && out.long.includes('[truncated]'));
  assert.equal(out.cyclic.self, '[circular]');
  assert.equal(out.fn, null);
  assert.equal(out.big, '10');
  assert.equal(out.nan, null);
  const evil = {};
  Object.defineProperty(evil, 'boom', { enumerable: true, get() { throw new Error('no'); } });
  assert.doesNotThrow(() => v2.redact(evil));
  assert.equal(v2.redact(null), null);
  assert.equal(v2.redact(undefined), null);
  // depth + item caps
  let deep = { v: 1 };
  for (let i = 0; i < 20; i++) deep = { next: deep };
  assert.ok(JSON.stringify(v2.redact(deep)).includes('[max-depth]'));
  assert.ok(v2.redact(Array.from({ length: 300 }, (_, i) => i)).length <= 101);
});

test('buildIncidents: severity order, real fields, reasonVi, unknown kept', () => {
  const s = sampleStatus();
  s.rows[0].buildId = 'oldbuild0000';
  s.rows[0].initErrors = ['17-linh-lung-th.js: boom'];
  s.rows[0].scheduler.overBudget = 4;
  s.rows[0].perf.probeDrift = 80;
  s.rows[0].eventHold = 'Tiên Ma';
  s.rows[0].modules.push(
    { id: 'KVPV_X', g: 'KVPV_X', k: 'X', on: true, r: 'spend_decrease_ingot' },
    { id: 'KVPV_Y', g: 'KVPV_Y', k: 'Y', on: false, r: 'hồ sơ BẬT, chưa chạy · waiting' },
    { id: 'KVPV_Z', g: 'KVPV_Z', k: 'Z', on: true, r: 'some_unknown_reason_xyz' },
  );
  s.ops.health = { level: 'bad', line: 'quarantine abc' };
  s.ops.failed = 'abcdef123456';
  const incidents = v2.buildIncidents(s);
  const ranks = incidents.map(i => ({ critical: 0, warn: 1, info: 2 }[i.severity]));
  assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b));
  const byReason = Object.fromEntries(incidents.map(i => [i.reason, i]));
  assert.equal(byReason.init_error.severity, 'critical');
  assert.equal(byReason.spend_decrease_ingot.severity, 'critical');
  assert.match(byReason.spend_decrease_ingot.reasonVi, /Nguyên Bảo/);
  assert.equal(byReason.old_build.severity, 'warn');
  assert.match(byReason.old_build.reasonVi, /F5/);
  assert.equal(byReason.scheduler_over_budget.severity, 'warn');
  assert.equal(byReason.probe_drift_high.severity, 'warn');
  assert.equal(byReason.module_not_running.severity, 'warn');
  assert.equal(byReason.ops_health_bad.severity, 'critical');
  assert.equal(byReason.ops_failed.severity, 'critical');
  assert.equal(byReason.event_hold.severity, 'info');
  // normal wait + unknown reasons are not incidents; linh lung arg reason is
  // a known fail-closed wait, not noise either
  assert.ok(!byReason.waiting_safe_context);
  assert.ok(!byReason.some_unknown_reason_xyz);
  assert.ok(!byReason.linh_lung_entry_arg_unverified);
  for (const i of incidents) {
    assert.ok('sinceMs' in i && 'detail' in i && 'actor' in i && 'module' in i);
  }
  assert.deepEqual(v2.buildIncidents(null), []);
  assert.deepEqual(v2.buildIncidents('garbage'), []);
  assert.deepEqual(v2.buildIncidents({ ok: false, error: 'CDP down', rows: [] }).map(i => i.reason), ['status_error']);
  const dead = sampleStatus();
  dead.rows[0].isDead = true;
  dead.rows[0].loaded = false;
  dead.rows[0].degraded = 'status_timeout';
  const reasons = v2.buildIncidents(dead).map(i => i.reason);
  assert.ok(reasons.includes('dead') && reasons.includes('not_loaded') && reasons.includes('status_timeout'));
});

test('schedulerPreset: budgets 4/6/8 match timers.configure, unknown null', () => {
  assert.deepEqual(v2.schedulerPreset('smooth'),
    { scheduler: true, budgetMs: 4, windowMs: 8, pumpDelayMs: 4, maxDeferMs: null });
  assert.equal(v2.schedulerPreset('balanced').budgetMs, 6);
  assert.equal(v2.schedulerPreset('fast').budgetMs, 8);
  assert.equal(v2.schedulerPreset(' FAST ').budgetMs, 8);
  for (const name of ['smooth', 'balanced', 'fast']) {
    const p = v2.schedulerPreset(name);
    assert.ok(p.budgetMs >= 1 && p.budgetMs <= 16);
    assert.ok(p.windowMs >= 4 && p.windowMs <= 33);
    assert.ok(p.pumpDelayMs >= 0 && p.pumpDelayMs <= 50);
    assert.ok(p.maxDeferMs === null || (p.maxDeferMs >= 25 && p.maxDeferMs <= 5000));
  }
  assert.equal(v2.schedulerPreset('turbo'), null);
  assert.equal(v2.schedulerPreset(null), null);
  assert.equal(v2.schedulerPreset(42), null);
  // returned object is a copy
  v2.schedulerPreset('smooth').budgetMs = 99;
  assert.equal(v2.schedulerPreset('smooth').budgetMs, 4);
});

test('healthSample: monitor shape has no queueDepth (null), raw shape does', () => {
  const s = sampleStatus();
  assert.deepEqual(v2.healthSample(s, NOW),
    { ts: NOW, tickP95: 6.5, driftMs: 5, queueDepth: null, deferred: 12 });
  // raw runtime-v1.js schedulerStatus shape
  const raw = {
    at: NOW,
    rows: [{
      actor: '1',
      perf: { probeDriftEmaMs: 9 },
      scheduler: {
        enabled: true, budgetMs: 4, queueDepth: 7, deferred: 20,
        probeDriftEmaMs: 11, tickMs: { n: 100, p50: 1, p95: 8.25, max: 30 },
      },
    }],
  };
  assert.deepEqual(v2.healthSample(raw),
    { ts: NOW, tickP95: 8.25, driftMs: 9, queueDepth: 7, deferred: 20 });
  const empty = v2.healthSample(null, NOW);
  assert.deepEqual(empty, { ts: NOW, tickP95: null, driftMs: null, queueDepth: null, deferred: null });
  assert.deepEqual(v2.healthSample({ rows: 'x' }, 'bad').tickP95, null);
});

test('topExpensive: [] without cost EMA (real status), sorted when present', () => {
  assert.deepEqual(v2.topExpensive(sampleStatus(), 5), []);
  assert.deepEqual(v2.topExpensive(null), []);
  const s = sampleStatus();
  s.rows[0].modules[0].costEmaMs = 3.5;
  s.rows[0].modules[1].costEmaMs = 9.25;
  s.rows[0].modules[1].lastCostMs = 12;
  s.rows[0].timers = { tasks: [{ name: 'tickA', delay: 1000, kind: 'interval', band: 'background', costEmaMs: 5 }] };
  const top = v2.topExpensive(s, 2);
  assert.equal(top.length, 2);
  assert.equal(top[0].module, 'KVPV_RED_DOT_MODULE');
  assert.equal(top[0].costEmaMs, 9.25);
  assert.equal(top[0].actor, '12345');
  assert.equal(top[1].module, 'tickA');
  assert.deepEqual(v2.topExpensive(s, 0), []);
});

test('redDotCenter: pending ids only -> lit unclassified; catalog classifies', () => {
  const pendingOnly = v2.redDotCenter(sampleStatus());
  assert.equal(pendingOnly.available, true);
  assert.deepEqual(pendingOnly.lit.map(e => e.id), [63, 454]);
  assert.deepEqual(pendingOnly.automatic, []);
  // rp63 is manual-only by code (runManual(63) is the only dispatch path),
  // so a lit 63 classifies as manual even from pending ids alone; 454 has
  // no classification data here and stays unclassified.
  assert.deepEqual(pendingOnly.manual.map(e => e.id), [63]);
  assert.deepEqual(pendingOnly.catalogOnly, []);

  const s = sampleStatus();
  s.rows[0].redDotPending = '';
  // catalogView shape from 01-red-dot-module catalogView()/redDots()
  s.rows[0].redDot = {
    enabled: true, reason: '', sent: 3, confirmed: 2,
    redDots: [
      { id: 257, name: 'Điểm danh', module: 'esm/01-red-dot-module.mjs', route: 'free claim', automatic: true, active: true, state: 'checked', handlers: [{ id: 257 }] },
      { id: 63, name: 'Rã Phù Văn', module: 'esm/01-red-dot-module.mjs', route: 'thủ công, chỉ runManual(63)', automatic: false, active: true, state: 'checked', handlers: [{ id: 63 }] },
      { id: 454, name: 'Đấu giá', module: '', route: 'có đường tiêu KNB/vé — catalog-only', automatic: false, active: true, state: 'needs_verified_mapping', handlers: [] },
      { id: 999, name: 'Chưa rõ', module: '', route: 'chưa trace RPC — catalog-only, cần live trace', automatic: false, active: true, state: 'needs_verified_mapping', handlers: [] },
    ],
    missingHandlers: [{ id: 350, name: 'Quà X', route: 'thiếu handler' }],
    unknownRedDots: { active: [1234], seen: [], seenCount: 0 },
  };
  const center = v2.redDotCenter(s);
  assert.equal(center.available, true);
  assert.deepEqual(center.automatic.map(e => e.id), [257]);
  assert.deepEqual(center.manual.map(e => e.id), [63]);
  assert.ok(center.catalogOnly.map(e => e.id).includes(454));
  assert.ok(center.awaitingTrace.map(e => e.id).includes(999));
  assert.ok(center.awaitingTrace.map(e => e.id).includes(350));
  assert.ok(center.lit.map(e => e.id).includes(1234));

  // remainingWork shape
  const rw = {
    rows: [{
      actor: '9',
      redDot: {
        remainingWork: {
          red_dot: {
            source: 'red_dot', actor: '9', at: NOW, ttlMs: 10000, enabled: true,
            items: [
              { id: '63', label: 'Rã Phù Văn', state: 'excluded', reason: 'manual_only', nextAt: null, owner: 'esm/01-red-dot-module.mjs' },
              { id: '257', label: 'Điểm danh', state: 'actionable', reason: 'lit_automatic_handler', nextAt: null, owner: 'red_dot' },
              { id: 'smelt_equip', label: 'Dung luyện', state: 'deferred', reason: 'smelt_items_ready_2', nextAt: NOW, owner: 'red_dot' },
            ],
          },
          mail: { items: [] },
        },
      },
    }],
  };
  const rwCenter = v2.redDotCenter(rw);
  assert.deepEqual(rwCenter.manual.map(e => e.id), [63]);
  assert.deepEqual(rwCenter.automatic.map(e => e.id), [257]);
  assert.ok(!rwCenter.lit.some(e => String(e.id).startsWith('smelt')));

  const none = v2.redDotCenter({ rows: [{ actor: '1', modules: [] }] });
  assert.deepEqual(none, { lit: [], automatic: [], manual: [], catalogOnly: [], awaitingTrace: [], available: false });
  assert.equal(v2.redDotCenter(null).available, false);
});

test('knbLedger: no ledger in real status -> nulls; explicit fields pass', () => {
  const none = v2.knbLedger(sampleStatus());
  assert.equal(none.available, false);
  assert.equal(none.spentToday, null);
  assert.equal(none.bySource, null);
  assert.deepEqual(none.watchdog, { enabled: null, reason: null, label: 'Tắt (chưa có API điều khiển)' });
  assert.equal(v2.knbLedger(null).available, false);

  // 02-scene checkSpendWatchdog() disabled shape + no-touch status fields
  const disabled = v2.knbLedger({ rows: [{ actor: '1', spend: { ok: true, disabled: true } }] });
  assert.equal(disabled.watchdog.enabled, false);
  assert.equal(disabled.watchdog.reason, 'disabled');
  assert.equal(disabled.spentToday, null);

  const halted = v2.knbLedger({
    rows: [{
      actor: '1',
      noTouch: {
        spendHalted: true,
        spendHalt: { currency: 'ingot', before: 1000, after: 900, drop: 100, at: NOW, reason: 'spend_decrease_ingot', actorHash: 'x' },
        spendExcused: { manualCount: 1, manualTotal: 100, dragonCount: 2, dragonTotal: 400 },
        spendWatch: { ingotSeen: true, xjSeen: true },
      },
    }],
  });
  assert.equal(halted.available, true);
  assert.equal(halted.halt.drop, 100);
  assert.equal(halted.watchdog.reason, 'spend_decrease_ingot');
  assert.equal(halted.excused.dragonTotal, 400);
  assert.equal(halted.spentToday, null); // excused totals are not spentToday

  const explicit = v2.knbLedger({ knb: { spentToday: 250, bySource: { dragonBoat: 200, trial: 50, bad: 'x' }, watchdog: { enabled: true, reason: null } } });
  assert.equal(explicit.spentToday, 250);
  assert.deepEqual(explicit.bySource, { dragonBoat: 200, trial: 50 });
  assert.equal(explicit.watchdog.enabled, true);
});

test('validateAlertConfig: channels only, token/secret rejected', () => {
  assert.equal(v2.validateAlertConfig(null).ok, true);
  assert.deepEqual(v2.validateAlertConfig({ channel: 'windows' }).config,
    { channel: 'windows', enabled: true });
  assert.equal(v2.validateAlertConfig({ channel: 'telegram', chatId: -100123 }).ok, true);
  assert.equal(v2.validateAlertConfig({ channel: 'sms' }).ok, false);
  for (const bad of [
    { channel: 'telegram', token: '123:abc' },
    { channel: 'telegram', botToken: '123:abc' },
    { channel: 'windows', secret: 'x' },
    { channel: 'windows', password: 'x' },
    { channel: 'windows', cookie: 'x' },
    { channel: 'windows', authorization: 'x' },
    { channel: 'windows', webhookUrl: 'https://example.invalid' },
  ]) {
    const r = v2.validateAlertConfig(bad);
    assert.equal(r.ok, false, JSON.stringify(bad));
    assert.equal(r.config, null);
  }
  assert.equal(v2.validateAlertConfig('telegram').ok, false);
  assert.equal(v2.validateAlertConfig({ channel: 'none' }).config.enabled, false);
});

test('alertCenter: incidents filtered, configured semantics, no token stored', () => {
  const s = sampleStatus();
  s.rows[0].initErrors = ['boom'];
  s.rows[0].eventHold = 'Tiên Ma';
  const win = v2.alertCenter(s, { channel: 'windows' });
  assert.equal(win.channel, 'windows');
  assert.equal(win.configured, true);
  assert.ok(win.alerts.some(a => a.reason === 'init_error'));
  assert.ok(!win.alerts.some(a => a.reason === 'event_hold')); // info below default warn
  const tele = v2.alertCenter(s, { channel: 'telegram', chatId: 42 });
  assert.equal(tele.configured, false); // secret not asserted as stored elsewhere
  assert.equal(v2.alertCenter(s, { channel: 'telegram', chatId: 42, configured: true }).configured, true);
  const bad = v2.alertCenter(s, { channel: 'telegram', token: 'sekret' });
  assert.equal(bad.valid, false);
  assert.equal(bad.channel, 'none');
  assert.equal(bad.configured, false);
  assert.ok(!JSON.stringify(bad).includes('sekret'));
  assert.deepEqual(v2.alertCenter(null, null).alerts, []);
});

test('timeline: empty without log data; ops/console timestamps today only', () => {
  const bare = { at: NOW, rows: [{ actor: '1', modules: [] }], ops: null };
  assert.deepEqual(v2.timeline(bare), { available: false, events: [] });
  assert.deepEqual(v2.timeline(null).available, false);

  const s = sampleStatus(); // lastGitCheck + freezeHeal.lastAction are today
  const tl = v2.timeline(s);
  assert.equal(tl.available, true);
  assert.ok(tl.events.some(e => e.kind === 'git_check'));
  assert.ok(tl.events.some(e => e.kind === 'freeze_heal' && e.actor === '12345'));
  const ats = tl.events.map(e => e.at);
  assert.deepEqual(ats, [...ats].sort((a, b) => a - b));

  const withLog = {
    at: NOW,
    log: [
      { at: NOW - 3600000, level: 'error', text: 'console boom token=sekret' },
      { at: NOW - 86400000, level: 'log', text: 'yesterday' },
      { at: 'garbage', text: 'no time' },
    ],
    ops: {
      recoveryHistory: [{ recoveryMs: 30000, at: NOW - 7200000 }],
      plannerHistory: [{ at: NOW - 1800000, enable: true }],
    },
  };
  const tl2 = v2.timeline(withLog);
  assert.equal(tl2.events.length, 3);
  assert.ok(!JSON.stringify(tl2).includes('sekret'));
  assert.ok(!tl2.events.some(e => e.label === 'yesterday'));
});

test('buildTraceBundle: redacted, linhLung extracted, 256KB cap + truncated', () => {
  const s = sampleStatus();
  s.rows[0].token = 'sekret-token';
  const bundle = v2.buildTraceBundle(s, { now: NOW });
  assert.equal(bundle.generatedAt, new Date(NOW).toISOString());
  assert.equal(bundle.build, '525199224aa6');
  assert.equal(bundle.scheduler['12345'].tickP95Ms, 6.5);
  assert.equal(bundle.ops.health.level, 'ok');
  assert.equal(bundle.actors.length, 1);
  assert.equal(bundle.truncated, false);
  assert.ok(!JSON.stringify(bundle).includes('sekret-token'));
  assert.equal(bundle.actors[0].token, '[redacted]');
  assert.equal(bundle.linhLung[0].actor, '12345');
  assert.equal(bundle.linhLung[0].reason, 'linh_lung_entry_arg_unverified');

  // full Linh Lung status shape (17-linh-lung-th status())
  const ll = sampleStatus();
  ll.rows[0].linhLung = {
    enabled: true, manualStopped: false, questFirstDeferred: false,
    entryDecision: 'unknown', power: 1000, recommended: 1200,
    reason: 'linh_lung_entry_arg_unverified', autoArmBlocked: 'manual_overlay_required',
    entry: { floor: 42, scene: 922, pendingFloor: null, pendingAgeMs: null, attempts: 0, confirmedEnters: 3, reason: 'linh_lung_entry_arg_unverified', argVerified: false, allowKNB: false },
  };
  const llBundle = v2.buildTraceBundle(ll, { now: NOW });
  assert.equal(llBundle.linhLung[0].entry.floor, 42);
  assert.equal(llBundle.linhLung[0].entry.argVerified, false);
  assert.equal(llBundle.linhLung[0].entry.allowKNB, false);

  // oversized: many actors x many modules with long reasons
  const big = {
    at: NOW, latestBuildId: '525199224aa6', ops: { at: NOW, health: { level: 'ok', line: 'ops ổn' } },
    rows: Array.from({ length: 30 }, (_, i) => ({
      actor: String(10000 + i), name: 'N' + i, loaded: true, buildId: '525199224aa6',
      scheduler: { enabled: true, tickP95Ms: 5, deferred: 0, overBudget: 0 },
      ctx: { line: 'x'.repeat(400) },
      modules: Array.from({ length: 200 }, (_, j) => ({
        id: 'KVPV_M' + j, g: 'KVPV_M' + j, k: 'Module ' + j, on: true,
        r: 'reason '.repeat(40) + j, tier: 1,
      })),
    })),
  };
  const capped = v2.buildTraceBundle(big, { now: NOW });
  assert.equal(capped.truncated, true);
  assert.ok(Buffer.byteLength(JSON.stringify(capped), 'utf8') <= 256 * 1024,
    'trace bundle exceeds 256KB: ' + Buffer.byteLength(JSON.stringify(capped), 'utf8'));
  assert.ok(capped.actors.length >= 1);
  assert.equal(capped.actors[0].actor, '10000');

  const empty = v2.buildTraceBundle(null, { now: NOW });
  assert.deepEqual(empty.actors, []);
  assert.equal(empty.build, null);
  assert.equal(empty.ops, null);
  assert.equal(empty.linhLung, null);
  assert.equal(empty.truncated, false);
});

test('dailyReport + dailyReportText: Vietnamese, chưa có for missing', () => {
  const s = sampleStatus();
  const report = v2.dailyReport(s);
  assert.equal(report.build, '525199224aa6');
  assert.equal(report.actors[0].actor, '12345');
  assert.equal(report.redDot.available, true);
  assert.equal(report.knb.available, false);
  assert.equal(report.knb.spentToday, null);
  assert.equal(report.health.tickP95, 6.5);
  const text = v2.dailyReportText(s);
  assert.match(text, /Báo cáo ngày KVPV/);
  assert.match(text, /525199224aa6/);
  assert.match(text, /Chấm đỏ: sáng 2/);
  assert.match(text, /KNB: chưa có dữ liệu/);
  assert.match(text, /Linh Lung/);
  assert.match(text, /xác minh tham số vào map \(arg2\)/);

  const emptyText = v2.dailyReportText(null);
  assert.match(emptyText, /Build: chưa có/);
  assert.match(emptyText, /Nhân vật: chưa có/);
  assert.match(emptyText, /Chấm đỏ: chưa có dữ liệu/);
  assert.doesNotThrow(() => v2.dailyReportText({ rows: 'x', ops: 42 }));
  assert.doesNotThrow(() => v2.dailyReport({ rows: [null, 42, { actor: {} }] }));
});

test('defensive: garbage inputs never throw', () => {
  const garbage = [null, undefined, 42, 'x', [], [null], { rows: [null, 'x', { modules: 'y' }] },
    { rows: [{ actor: '1', scheduler: 'z', perf: [], modules: [null, { r: 42 }] }], ops: 'no' }];
  for (const g of garbage) {
    assert.doesNotThrow(() => {
      v2.buildIncidents(g);
      v2.buildTraceBundle(g);
      v2.healthSample(g);
      v2.topExpensive(g);
      v2.redDotCenter(g);
      v2.knbLedger(g);
      v2.alertCenter(g, g);
      v2.timeline(g);
      v2.dailyReport(g);
      v2.dailyReportText(g);
    });
  }
});
