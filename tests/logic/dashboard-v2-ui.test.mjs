/* Cụm B dashboard v2 tầng 1+2: panel sự cố/sức khoẻ/chấm đỏ/KNB/auto-update/
 * cảnh báo trên monitor-local, POST /api/trace + /api/scheduler + /api/alerts
 * qua cùng guard token/origin như /api/reddot-manual, trace đã redact,
 * watchdog + auto-update chỉ đọc, rp63 giữ thủ công.
 *   node --test tests/logic/dashboard-v2-ui.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const require = createRequire(import.meta.url);
const monitor = require(path.join(ROOT, 'monitor-local.cjs'));

function evalInWindow(expr, fakeWindow) {
  const prev = globalThis.window;
  globalThis.window = fakeWindow;
  try { return eval(expr); } finally {
    if (prev === undefined) delete globalThis.window; else globalThis.window = prev;
  }
}
const actorWindow = extra => ({
  _Ba: { _rJ: { _O$: { ins: { actorId: 12345, name: 'Test' } } } },
  ...extra,
});

async function withServer(fn) {
  const srv = monitor.server;
  await new Promise(resolve => srv.listen(0, '127.0.0.1', resolve));
  const port = srv.address().port;
  const request = (method, pathname, body, headers = {}) => new Promise((resolve, reject) => {
    const data = body === undefined ? '' : JSON.stringify(body);
    const req = http.request({
      host: '127.0.0.1', port, path: pathname, method,
      headers: {
        host: '127.0.0.1:3939', origin: 'http://127.0.0.1:3939',
        'content-type': 'application/json', 'content-length': Buffer.byteLength(data),
        ...headers,
      },
    }, res => {
      let text = '';
      res.on('data', d => { text += d; });
      res.on('end', () => {
        let json = null;
        try { json = text ? JSON.parse(text) : null; } catch (_) { /* HTML page */ }
        resolve({ status: res.statusCode, text, json });
      });
    });
    req.on('error', reject);
    req.end(data);
  });
  try { return await fn(request); }
  finally { await new Promise(resolve => srv.close(resolve)); }
}
const token = () => ({ 'x-kvpv-token': monitor.guard.token });

test('served UI script parses and carries tầng 1+2 panels', async () => {
  await withServer(async request => {
    const page = await request('GET', '/');
    assert.equal(page.status, 200);
    const script = page.text.match(/<script>([\s\S]*)<\/script>/)[1];
    assert.doesNotThrow(() => new Function(script), 'template escape must not kill the monitor');
    for (const marker of [
      'Trung tâm sự cố', 'Lập lịch &amp; chụp trace', 'Sức khoẻ (tick / drift / hàng đợi)',
      'Trung tâm chấm đỏ', 'Sổ KNB (chỉ đọc)', 'Auto-update (chỉ đọc)', 'Cảnh báo',
      'Chụp trace toàn cục', 'Chụp trace', 'Mượt (smooth)', 'Cân bằng (balanced)', 'Nhanh (fast)',
      'healthSamples.length>120', 'chưa có', 'chưa cấu hình', 'không nhập token',
      'Rã Phù Văn (rp63)', 'rp63) giữ thủ công',
    ]) assert.match(page.text, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), marker);
    // Watchdog is read-only: no toggle button, no token input anywhere.
    assert.match(page.text, /không có nút điều khiển, và dashboard không tự bật watchdog/);
    assert.doesNotMatch(page.text, /watchdog[^<]*onclick/i);
    assert.doesNotMatch(page.text, /type="password"/);
    assert.match(page.text, /fetch\('\/api\/trace'/);
    assert.match(page.text, /fetch\('\/api\/scheduler'/);
    assert.match(page.text, /fetch\('\/api\/alerts'/);
    assert.match(page.text, /localStorage\.setItem\(ALERT_CHANNEL_KEY/);
  });
});

test('POST trace/scheduler/alerts: guard token + origin, invalid input rejected', async () => {
  await withServer(async request => {
    for (const [pathname, body] of [
      ['/api/trace', { actor: '*' }],
      ['/api/scheduler', { actor: '12345', action: 'on' }],
      ['/api/alerts', { config: { channel: 'none' } }],
    ]) {
      const noToken = await request('POST', pathname, body);
      assert.equal(noToken.status, 403, pathname + ' without token');
      const badOrigin = await request('POST', pathname, body, { ...token(), origin: 'http://evil.example' });
      assert.equal(badOrigin.status, 403, pathname + ' cross-origin');
    }
    const badActor = await request('POST', '/api/trace', { actor: 'x' }, token());
    assert.equal(badActor.status, 400);
    assert.match(badActor.json.error, /không hợp lệ/);

    const badSchedActor = await request('POST', '/api/scheduler', { actor: '*', action: 'on' }, token());
    assert.equal(badSchedActor.status, 400, 'scheduler is per-actor, never global');
    const badAction = await request('POST', '/api/scheduler', { actor: '12345', action: 'turbo' }, token());
    assert.equal(badAction.status, 400);
    assert.match(badAction.json.error, /on\/off\/preset/);
    const badPreset = await request('POST', '/api/scheduler', { actor: '12345', action: 'preset', preset: 'ludicrous' }, token());
    assert.equal(badPreset.status, 400);
    assert.match(badPreset.json.error, /smooth\/balanced\/fast/);

    const badChannel = await request('POST', '/api/alerts', { config: { channel: 'sms' } }, token());
    assert.equal(badChannel.status, 400);
    const withTokenField = await request('POST', '/api/alerts', { config: { channel: 'telegram', token: 'abc' } }, token());
    assert.equal(withTokenField.status, 400, 'dashboard never accepts a bot token');
    assert.match(withTokenField.json.error, /không nhận token/);

    const alerts = await request('POST', '/api/alerts', { config: { channel: 'telegram' } }, token());
    assert.equal(alerts.status, 200);
    assert.equal(alerts.json.ok, true);
    assert.equal(alerts.json.sent, false, 'alerts never send for real yet');
    assert.match(alerts.json.note, /không gửi/);

    const trace = await request('POST', '/api/trace', { actor: '*' }, token());
    assert.equal(trace.status, 200);
    assert.equal(trace.json.ok, true);
    assert.match(trace.json.filename, /^kvpv-trace-all-\d+\.json$/);
    assert.ok(trace.json.bundle && typeof trace.json.bundle === 'object');
  });
});

test('scheduler expr: configure in actor tab, real state read back, wrong actor skipped', () => {
  const calls = [];
  const win = actorWindow({
    KVPV_V1: {
      timers: {
        configure: cfg => { calls.push(cfg); return { enabled: cfg.scheduler !== false }; },
        status: () => ({ scheduler: { enabled: true, budgetMs: 2, effectiveBudgetMs: 2, windowMs: 16, queueDepth: 3, tickMs: { p50: 1, p95: 9 }, deferred: 4, coalescedSkips: 1, overBudget: 0 } }),
      },
    },
  });
  const resolved = monitor.resolveSchedulerConfig('preset', 'smooth', {});
  assert.equal(resolved.error, undefined);
  assert.equal(resolved.config.scheduler, true);
  assert.deepEqual(Object.keys(resolved.config).sort(),
    ['budgetMs', 'maxDeferMs', 'pumpDelayMs', 'scheduler', 'windowMs'], 'whitelisted configure keys only');
  const out = evalInWindow(monitor.buildSchedulerExpr('12345', resolved.config), win);
  assert.equal(out.ok, true);
  assert.deepEqual(calls, [resolved.config]);
  assert.equal(out.scheduler.queueDepth, 3);
  const full = monitor.normalizeSchedulerFull(out.scheduler);
  assert.equal(full.enabled, true);
  assert.equal(full.tickP95Ms, 9);
  assert.equal(full.queueDepth, 3);
  assert.equal(full.budgetMs, 2);
  // Wrong actor tab: null so runInActorTab keeps looking, configure never runs.
  assert.equal(evalInWindow(monitor.buildSchedulerExpr('99999', { scheduler: false }), win), null);
  assert.equal(calls.length, 1);
  // Old build without timers.configure: explicit F5 error, not a dead button.
  const old = evalInWindow(monitor.buildSchedulerExpr('12345', { scheduler: true }),
    actorWindow({ KVPV_V1: { timers: { status: () => ({}) } } }));
  assert.equal(old.ok, false);
  assert.match(old.error, /F5/);
  // on/off + unknown action/preset validation is pure and total.
  assert.deepEqual(monitor.resolveSchedulerConfig('off', null, {}).config, { scheduler: false });
  assert.match(monitor.resolveSchedulerConfig('turbo', null, {}).error, /không hợp lệ/);
  assert.match(monitor.resolveSchedulerConfig('preset', 'nope', {}).error, /không hợp lệ/);
  // Cụm A preset output is whitelisted/clamped before it reaches the tab.
  const fromV2 = monitor.resolveSchedulerConfig('preset', 'fast',
    { schedulerPreset: () => ({ budgetMs: 999, windowMs: 1, evil: 'x', scheduler: true }) });
  assert.deepEqual(fromV2.config, { scheduler: true, budgetMs: 16, windowMs: 4 });
});

test('trace bundle is redacted: keys, gg_id URLs, bearer, 64-hex token', () => {
  const secretHex = 'a'.repeat(64);
  const status = {
    ok: true, at: 1700000000000, latestBuildId: 'abc123abc123',
    ops: { commit: 'deadbeefcafe', token: secretHex },
    rows: [{
      actor: '12345', name: 'Test', buildId: 'abc123abc123',
      url: 'https://play.example/game?gg_id=SECRETGG&x=1',
      nested: { password: 'hunter2', authorization: 'Bearer abc.def', note: 'token ' + secretHex },
    }, { actor: '99999', name: 'Other' }],
  };
  // Even a v2 bundle that leaks must come back scrubbed.
  const leakyV2 = { buildTraceBundle: scoped => ({ kind: 'v2', rows: scoped.rows, apiKey: 'LEAKEDKEY' }) };
  const out = monitor.buildTraceResponse(status, '12345', leakyV2);
  assert.equal(out.ok, true);
  const text = JSON.stringify(out.bundle);
  for (const secret of [secretHex, 'SECRETGG', 'hunter2', 'abc.def', 'LEAKEDKEY']) {
    assert.ok(!text.includes(secret), 'redacted: ' + secret);
  }
  assert.match(text, /đã ẩn/);
  assert.equal(out.bundle.rows.length, 1, 'actor-scoped trace excludes other actors');
  // Local fallback bundle (no v2 module) is redacted the same way.
  const local = monitor.buildTraceResponse(status, '*', {});
  assert.equal(local.ok, true);
  assert.ok(!JSON.stringify(local.bundle).includes(secretHex));
  assert.equal(local.bundle.rows.length, 2);
  // Invalid / unknown actor never yields a bundle.
  assert.equal(monitor.buildTraceResponse(status, 'x', {}).invalid, true);
  assert.equal(monitor.buildTraceResponse(status, '55555', {}).notFound, true);
});

test('v2 panels: missing module is nulls (chưa có), fake module flows through', () => {
  const status = { ok: true, at: 1700000000000, rows: [{ actor: '12345' }], ops: null };
  const missing = monitor.buildV2Panels(status, { channel: 'none' }, {});
  assert.equal(missing.available, false);
  for (const key of ['incidents', 'healthSample', 'topExpensive', 'redDot', 'knb', 'alerts']) {
    assert.equal(missing[key], null, key + ' missing -> panel shows chưa có');
  }
  const fake = {
    buildIncidents: () => [{ severity: 'high', title: 'Kẹt map', reason: 'không di chuyển', stuckMs: 180000 }],
    healthSample: (s, ts) => ({ at: ts, tickP95Ms: 12, driftMs: 30, queueDepth: 2 }),
    topExpensive: (s, n) => [{ module: '04-engine', costMs: 9 }].slice(0, n),
    redDotCenter: () => ({ lit: [63], automatic: 4, manual: 1, catalogOnly: 2, waitingTrace: 1 }),
    knbLedger: () => ({ balance: 1000, watchdog: { enabled: false } }),
    alertCenter: (s, cfg) => ({ channel: cfg.channel, configured: false, alerts: [] }),
    validateAlertConfig: cfg => ({ ok: cfg.channel !== 'telegram', errors: cfg.channel === 'telegram' ? ['chưa có kênh'] : [] }),
    timeline: () => [],
    dailyReport: () => ({}),
    dailyReportText: () => 'báo cáo ngày',
    schedulerPreset: () => ({ budgetMs: 3 }),
  };
  const panels = monitor.buildV2Panels(status, { channel: 'windows' }, fake);
  assert.equal(panels.available, true);
  assert.equal(panels.incidents[0].severity, 'high');
  assert.equal(panels.healthSample.tickP95Ms, 12);
  assert.equal(panels.topExpensive[0].module, '04-engine');
  assert.deepEqual(panels.redDot.lit, [63]);
  assert.equal(panels.knb.watchdog.enabled, false, 'watchdog state is data only, no toggle');
  assert.equal(panels.alerts.channel, 'windows');
  assert.equal(panels.dailyReportText, 'báo cáo ngày');
  // A throwing v2 function degrades its own panel, never the status payload.
  const throwing = monitor.buildV2Panels(status, null, { buildIncidents: () => { throw new Error('boom'); } });
  assert.equal(throwing.incidents, null);
  // Alert validation failure is surfaced; valid channel still never sends.
  const rejected = monitor.evaluateAlerts(status, { channel: 'telegram' }, fake);
  assert.equal(rejected.ok, false);
  assert.match(rejected.error, /chưa có kênh/);
  const accepted = monitor.evaluateAlerts(status, { channel: 'windows' }, fake);
  assert.equal(accepted.ok, true);
  assert.equal(accepted.sent, false);
  assert.equal(accepted.configured, false);
});

test('monitor source: v2 require is try/catch, status carries panels, rp63 untouched', () => {
  const src = read('monitor-local.cjs');
  assert.match(src, /try \{\s*dashboardV2 = require\('\.\/live\/dashboard-v2\.cjs'\);/);
  assert.match(src, /status\.v2=buildV2Panels\(status\)/);
  assert.match(src, /pathname === '\/api\/trace'/);
  assert.match(src, /pathname === '\/api\/scheduler'/);
  assert.match(src, /pathname === '\/api\/alerts'/);
  assert.match(src, /runManual\(63\)|runManual\(\$\{RED_DOT_MANUAL_ID\}\)/);
  assert.match(src, /body:JSON\.stringify\(\{actor\}\)/, 'rp63/trace clients send actor only');
  assert.doesNotMatch(src, /KVPV_SPEND\w*\.configure|spendWatchdog\s*\(/, 'no watchdog control path added');
});
