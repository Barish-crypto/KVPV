/* Cụm B dashboard: rp63 manual button path, scheduler health pill, and the
 * provable status bugs fixed alongside (build object id, skill.auto crash,
 * ops snapshot never rendered/stale, dashboard lastGitCheck/always-on).
 *   node --test tests/logic/monitor-rp63-scheduler.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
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

test('buildRedDotManualExpr: only rp63, actor-scoped, reason passthrough', () => {
  const calls = [];
  const win = actorWindow({
    KVPV_V1: {},
    KVPV_RED_DOT_MODULE: { runManual: id => { calls.push(id); return { ok: true, id, reason: 'manual_dispatched' }; } },
  });
  const out = evalInWindow(monitor.buildRedDotManualExpr('12345'), win);
  assert.deepEqual(calls, [63]);
  assert.deepEqual(out, { ok: true, id: 63, reason: 'manual_dispatched' });
  // Wrong actor tab: null so runInActorTab keeps looking, handler never runs.
  assert.equal(evalInWindow(monitor.buildRedDotManualExpr('99999'), win), null);
  assert.deepEqual(calls, [63]);
  // Old build without runManual: explicit F5 error, not a dead button.
  const old = evalInWindow(monitor.buildRedDotManualExpr('12345'), actorWindow({ KVPV_V1: {}, KVPV_RED_DOT_MODULE: {} }));
  assert.equal(old.ok, false);
  assert.equal(old.reason, 'run_manual_missing');
  assert.match(old.error, /F5/);
  // Refusals keep their reason for the toast.
  const clear = evalInWindow(monitor.buildRedDotManualExpr('12345'),
    actorWindow({ KVPV_V1: {}, KVPV_RED_DOT_MODULE: { runManual: () => ({ ok: false, id: 63, reason: 'red_dot_clear' }) } }));
  assert.deepEqual(clear, { ok: false, id: 63, reason: 'red_dot_clear' });
});

test('redDotManual handler validates actor before any CDP work', async () => {
  for (const bad of ['', '*', 'abc', '0123', '123', null, undefined]) {
    const out = await monitor.redDotManual(bad);
    assert.equal(out.ok, false, String(bad));
    assert.match(out.error, /không hợp lệ/);
  }
  assert.equal(monitor.RED_DOT_MANUAL_ID, 63);
});

test('POST /api/reddot-manual: guard token, id locked to 63', async () => {
  const srv = monitor.server;
  await new Promise(resolve => srv.listen(0, '127.0.0.1', resolve));
  const port = srv.address().port;
  const post = (body, headers = {}) => new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request({
      host: '127.0.0.1', port, path: '/api/reddot-manual', method: 'POST',
      headers: {
        host: '127.0.0.1:3939', origin: 'http://127.0.0.1:3939',
        'content-type': 'application/json', 'content-length': Buffer.byteLength(data),
        ...headers,
      },
    }, res => {
      let text = '';
      res.on('data', d => { text += d; });
      res.on('end', () => resolve({ status: res.statusCode, json: JSON.parse(text) }));
    });
    req.on('error', reject);
    req.end(data);
  });
  try {
    const noToken = await post({ actor: '12345' });
    assert.equal(noToken.status, 403, 'same guard token as other POSTs');
    const token = { 'x-kvpv-token': monitor.guard.token };
    const wrongId = await post({ actor: '12345', id: 64 }, token);
    assert.equal(wrongId.status, 400);
    assert.match(wrongId.json.error, /rp63/);
    const badActor = await post({ actor: 'x' }, token);
    assert.equal(badActor.status, 200);
    assert.equal(badActor.json.ok, false);
    assert.match(badActor.json.error, /không hợp lệ/);
  } finally {
    await new Promise(resolve => srv.close(resolve));
  }
});

test('rp63 UI: confirm names item consumption + god-rune guard, toast+log', () => {
  const src = read('monitor-local.cjs');
  assert.match(src, /Rã Phù Văn \(rp63\)/);
  assert.match(src, /TIÊU VẬT PHẨM/);
  assert.match(src, /rune thần \(subtype ≥ 90\) được bỏ qua/);
  assert.match(src, /fetch\('\/api\/reddot-manual'/);
  assert.match(src, /body:JSON\.stringify\(\{actor\}\)/, 'client sends actor only, never an id');
  assert.match(src, /red_dot_clear:'chấm đỏ 63 không sáng/);
});

test('normalizeScheduler + schedulerPill: missing is "chưa có", never zero', () => {
  assert.equal(monitor.normalizeScheduler(null), null);
  assert.equal(monitor.normalizeScheduler('x'), null);
  const empty = monitor.schedulerPill({});
  assert.match(empty.text, /Lập lịch: chưa có/);
  assert.equal(empty.cls, 'warn');
  const withDrift = monitor.schedulerPill({ perf: { probeDrift: 42.4 } });
  assert.match(withDrift.text, /chưa có · drift 42ms/);
  const full = monitor.schedulerPill({
    scheduler: { enabled: true, tickP50Ms: 3, tickP95Ms: 18, deferred: 2, coalescedSkips: 7, overBudget: 0, bands: { fast: 5 } },
    perf: { probeDrift: 12 },
  });
  assert.match(full.text, /p95 18ms/);
  assert.match(full.text, /tổng hoãn 2/);
  assert.match(full.text, /gộp 7/);
  assert.match(full.title, /bands/);
  const off = monitor.schedulerPill({ scheduler: { enabled: false } });
  assert.match(off.text, /Lập lịch: TẮT/);
  const bad = monitor.normalizeScheduler({ enabled: 'yes', tickP95Ms: -1, deferred: 'x', bands: [1, 2, 3, 4, 5, 6, 7, 8, 9] });
  assert.deepEqual(bad, { enabled: null, tickP50Ms: null, tickP95Ms: null, deferred: null, queueDepth: null, coalescedSkips: null, overBudget: null, bands: [1, 2, 3, 4, 5, 6, 7, 8] });
});

test('EVAL_EXPR: build object id, scheduler, drift null, daily/cast-stall ON', () => {
  const win = actorWindow({
    KVPV_V1: {
      build: { id: 'd45943178f3c', sourceBuild: 'd45943178f3c' },
      timers: { status: () => ({ intervals: 40, coalescedSkips: 9, scheduler: { enabled: true, tickMs: { n: 10, p50: 2, p95: 15, max: 20 }, bands: [1, 2] }, deferred: 1, overBudget: 0 }) },
    },
    KVPV_DAILY: { quickState: () => ({ running: false, owner: 'red-dot', job: 'x' }), status: () => ({ running: false }) },
    KVPV_CAST_STALL_BOT: { status: () => ({ recoveries: 3 }) },
  });
  const row = evalInWindow(monitor.EVAL_EXPR, win);
  assert.equal(row.buildId, 'd45943178f3c', 'not "[object Obj"');
  assert.equal(row.scheduler.tickP95Ms, 15);
  assert.equal(row.perf.scheduler.deferred, 1);
  assert.equal(row.perf.probeDrift, null, 'no probe sample is null, not healthy 0');
  const byG = Object.fromEntries(row.modules.map(m => [m.g, m]));
  assert.equal(byG.KVPV_DAILY.on, true, 'red-dot owner daily is ON');
  assert.equal(byG.KVPV_CAST_STALL_BOT.on, true, 'status presence is the ON signal');
  monitor.applyProfileState(row, []);
  assert.match(row.schedulerPill.text, /p95 15ms/);
});

test('EVAL_EXPR without scheduler (old tab): scheduler null, pill chưa có', () => {
  const win = actorWindow({
    KVPV_V1: { build: { id: 'abc123abc123' }, timers: { status: () => ({ intervals: 1, coalescedSkips: 0 }) } },
  });
  const row = evalInWindow(monitor.EVAL_EXPR, win);
  assert.equal(row.scheduler, null);
  monitor.applyProfileState(row, []);
  assert.match(row.schedulerPill.text, /chưa có/);
});

test('live/core moduleMonitor: build id, scheduler, no hard-coded ON rows', () => {
  const core = read('live/core.cjs');
  assert.match(core, /buildId:String\(W\.KVPV_V1\?\.build\?\.id/);
  assert.doesNotMatch(core, /buildId:String\(W\.KVPV_V1\?\.build\|\|/);
  assert.match(core, /scheduler:\(\(\)=>\{const sch=timers\?\.scheduler/);
  assert.match(core, /tickP95Ms:n\(sch\.tickP95Ms\?\?sch\.tickMs\?\.p95\)/);
  assert.match(core, /on:Boolean\(csbRaw\)/);
  assert.match(core, /on:Boolean\(dstRaw\)/);
  assert.doesNotMatch(core, /Tu La\/Hồng Hoang',tier:tierOf\('03-daily-core\.js'\),on:true/);
  assert.match(core, /perf:\(perf\|\|gov\|\|timers\)\?/, 'perf survives missing freeze-heal');
});

test('monitor UI bugs: skill.auto crash, ops line, stale age', () => {
  const src = read('monitor-local.cjs');
  assert.match(src, /const autoBtn=c\.skill\?\.auto\?/, 'null skill must not break render');
  assert.doesNotMatch(src, /const autoBtn=c\.skill\.auto\?/);
  assert.match(src, /id="opsLine"/);
  assert.match(src, /function renderOpsLine\(\)/);
  assert.match(src, /snapshot '\+age/);
  assert.match(src, /DỮ LIỆU CŨ/);
  assert.match(src, /opsHealthSummary\(\{ \.\.\.ops, now \}\)/, 'monitor health from raw snapshot');
});

test('dashboard buildInfo: ops survives corrupt MANIFEST, fields normalized', () => {
  const { buildInfo } = require(path.join(ROOT, 'dashboard/server.cjs'));
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-dash-'));
  try {
    fs.mkdirSync(path.join(root, '.kvpv-live'));
    const at = Date.now() - 20 * 60000;
    fs.writeFileSync(path.join(root, '.kvpv-live', 'ops-status.json'), JSON.stringify({
      at, lastGitCheck: { status: 'up_to_date', at },
      planner: { effectiveSamples: 5, maeSamples: 5, maeMinutes: 2, evDelta: 1, junk: 'x'.repeat(5000) },
    }));
    fs.writeFileSync(path.join(root, 'MANIFEST.json'), '{corrupt');
    const info = buildInfo(root);
    assert.equal(info.buildId, '');
    assert.ok(info.ops, 'ops not nulled by manifest failure');
    assert.equal(info.ops.autoOptIn, null, 'absent field is unknown, not kill-switch');
    assert.deepEqual(info.ops.lastGitCheck, { status: 'up_to_date', at });
    assert.ok(info.ops.ageMs >= 20 * 60000);
    assert.equal(info.ops.health.level, 'bad', 'stale snapshot is bad, not ok');
    assert.match(info.ops.health.line, /snapshot ops cũ/);
    assert.equal(info.ops.planner.junk, undefined, 'planner bounded');
    const src = read('dashboard/server.cjs');
    assert.doesNotMatch(src, /new Date\(o\.lastGitCheck\)/, 'object is not a Date');
    assert.match(src, /o\.lastGitCheck\.status/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('served UI scripts parse (single-backslash \\n once killed the monitor)', async () => {
  const get = (srv, host) => new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port: srv.address().port, path: '/', headers: { host } }, res => {
      let b = '';
      res.on('data', d => { b += d; });
      res.on('end', () => resolve(b));
    }).on('error', reject);
  });
  const dash = require(path.join(ROOT, 'dashboard/server.cjs')).createDashboardServer({ root: ROOT });
  await new Promise(r => monitor.server.listen(0, '127.0.0.1', r));
  await new Promise(r => dash.listen(0, '127.0.0.1', r));
  try {
    for (const [srv, host] of [[monitor.server, '127.0.0.1:3939'], [dash, '127.0.0.1:' + dash.address().port]]) {
      const html = await get(srv, host);
      const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
      assert.doesNotThrow(() => new Function(script), host);
    }
    const monHtml = await get(monitor.server, '127.0.0.1:3939');
    assert.match(monHtml, /Rã Phù Văn \(rp63\)/);
    assert.match(monHtml, /id="opsLine"/);
  } finally {
    await new Promise(r => monitor.server.close(r));
    await new Promise(r => dash.close(r));
  }
});

test('module-dashboard always-on: marked, toggle-off refused, writes forced', () => {
  const md = require(path.join(ROOT, 'live/module-dashboard.cjs'));
  const catalog = {
    selectableOrder: ['08-range-evidence.js', '50-companion-combat.js', '11-auto-tianquan.js'],
    schema: { '08-range-evidence.js': ['KVPV_SKILL_PACKAGE_PLAYER'], '50-companion-combat.js': ['KVPV_COMPANION_COMBAT'], '11-auto-tianquan.js': ['KVPV_TQ_AUTO_CONTROL'] },
  };
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-mod-'));
  try {
    const state = md.dashboardState(root, catalog);
    assert.deepEqual(state.modules.map(m => m.alwaysOn), [true, true, false]);
    assert.throws(() => md.applyModuleToggle(root, '12345', '08-range-evidence.js', false, catalog), /luôn bật/);
    const src = read('dashboard/server.cjs');
    assert.match(src, /x\.alwaysOn===true/, 'switch disabled instead of dead');
    assert.match(src, /LUÔN BẬT — skill package/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
