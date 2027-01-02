/* Dashboard v2 tier 3 (cluster C): module search/filter with counts,
 * today's timeline from real history/ops, existing-preset UI with the
 * named-preset storage limit stated, phone-responsive CSS, daily report
 * export (JSON + text) via dashboard-v2 contract or local fallback.
 *   node --test tests/logic/dashboard-v2-tier3.test.mjs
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
const require = createRequire(import.meta.url);
const dash = require(path.join(ROOT, 'dashboard/server.cjs'));
const { createLocalGuard } = require(path.join(ROOT, 'live/local-http-guard.cjs'));

const MODULES = [
  { file: '11-auto-tianquan.js', label: 'KVPV_TQ_AUTO_CONTROL', category: 'far', categoryName: 'Vòng xa & phó bản', group: '11' },
  { file: '75-dragon-boat-auto.js', label: 'Đua Thuyền Rồng', category: 'event', categoryName: 'Sự kiện & PvP', group: '75' },
  { file: '01-red-dot-module.js', label: 'KVPV_RED_DOT_MODULE', category: 'system', categoryName: 'Hệ thống & hỗ trợ', group: '01' }
];
const SETTINGS = { '11-auto-tianquan.js': true, '75-dragon-boat-auto.js': false, '01-red-dot-module.js': true };

test('UI script parses and tier-3 panels are present in Vietnamese', () => {
  const match = dash.PAGE.match(/<script>([\s\S]*)<\/script>/);
  assert.ok(match, 'page carries a script');
  assert.doesNotThrow(() => new Function(match[1]), 'UI script parses');
  for (const needle of [
    'id="q"', 'id="f"', 'id="cat"', 'id="clearFilter"', 'Xóa lọc',
    'Hiển thị ', 'kết quả lọc',
    'Preset theo nhân vật', 'id="presetPick"', 'id="presetApply"', 'id="goodName"', 'Lưu bản tốt có tên',
    'chưa lưu được nhiều preset đặt tên riêng cho từng nhân vật',
    'Việc trong ngày', 'id="timelineList"', 'Chưa có việc nào được ghi hôm nay',
    'Báo cáo ngày', 'id="reportJson"', 'id="reportText"', '/api/report/'
  ]) assert.ok(dash.PAGE.includes(needle), needle);
  // Phone responsive: media query, one column, big touch targets, table scroll.
  assert.match(dash.PAGE, /@media \(max-width:640px\)/);
  assert.match(dash.PAGE, /\.grid\{grid-template-columns:1fr\}/);
  assert.match(dash.PAGE, /min-height:42px/);
  assert.match(dash.PAGE, /\.tbl-wrap\{overflow-x:auto/);
});

test('filterModules: file/label/group search, diacritic folding, on/off, category', () => {
  const files = rows => rows.map(r => r.file);
  assert.deepEqual(files(dash.filterModules(MODULES, SETTINGS, { q: 'tianquan' })), ['11-auto-tianquan.js']);
  assert.deepEqual(files(dash.filterModules(MODULES, SETTINGS, { q: 'dua thuyen' })), ['75-dragon-boat-auto.js'], 'label without diacritics');
  assert.deepEqual(files(dash.filterModules(MODULES, SETTINGS, { q: 'Đua Thuyền' })), ['75-dragon-boat-auto.js'], 'label with diacritics');
  assert.deepEqual(files(dash.filterModules(MODULES, SETTINGS, { q: 'su kien' })), ['75-dragon-boat-auto.js'], 'group name search');
  assert.deepEqual(files(dash.filterModules(MODULES, SETTINGS, { q: 'vong xa' })), ['11-auto-tianquan.js']);
  assert.deepEqual(files(dash.filterModules(MODULES, SETTINGS, { f: 'on' })), ['11-auto-tianquan.js', '01-red-dot-module.js']);
  assert.deepEqual(files(dash.filterModules(MODULES, SETTINGS, { f: 'off' })), ['75-dragon-boat-auto.js']);
  assert.deepEqual(files(dash.filterModules(MODULES, SETTINGS, { cat: 'event' })), ['75-dragon-boat-auto.js']);
  assert.deepEqual(files(dash.filterModules(MODULES, SETTINGS, { q: 'module', f: 'off' })), [], 'combined filters');
  assert.equal(dash.filterModules(MODULES, SETTINGS, {}).length, 3);
  assert.equal(dash.foldVi('Đua Thuyền'), 'dua thuyen');
});

function statusFixture(now) {
  return {
    modules: MODULES,
    actors: [{ actor: '12345', scopeLock: 'ALL', modules: SETTINGS }],
    build: { buildId: 'abc123', extensionBuildId: 'def456', file: 'KVPV_V1_FULL.js', pending: null, failed: null, ops: null },
    ops: {
      at: now - 60_000, health: { level: 'ok', line: 'ổn' },
      lastGitCheck: { status: 'up-to-date', at: now - 120_000 }, spawnError: null, token: 'must-not-leak'
    },
    history: { entries: 2, canUndo: true, lastLabel: 'toggle x', lastAt: new Date(now - 30_000).toISOString(), good: { label: 'farm tối', at: new Date(now - 20_000).toISOString() } },
    historyEntries: [
      { at: new Date(now - 30_000).toISOString(), label: 'toggle 75-dragon-boat-auto.js' },
      { at: new Date(now - 3 * 24 * 3600_000).toISOString(), label: 'việc hôm kia' }
    ],
    historyGood: { at: new Date(now - 20_000).toISOString(), label: 'farm tối' }
  };
}

test('timeline fallback: only today, from history + ops, empty when no data', () => {
  const now = Date.now();
  const tl = dash.timelineFromState(statusFixture(now), null, now);
  assert.equal(tl.source, 'local');
  const labels = tl.events.map(e => e.label);
  assert.ok(labels.some(l => l.includes('toggle 75-dragon-boat-auto.js')));
  assert.ok(labels.some(l => l.includes('Lưu bản tốt: farm tối')));
  assert.ok(labels.some(l => l.includes('Snapshot ops')));
  assert.ok(labels.some(l => l.includes('Git check: up-to-date')));
  assert.ok(!labels.some(l => l.includes('hôm kia')), 'older days are not today');
  assert.ok(tl.events.every(e => e.at && e.kindLabel), 'events carry time + kind label');

  const empty = dash.timelineFromState({ modules: [], actors: [], build: {}, historyEntries: [], historyGood: null, ops: null }, null, now);
  assert.deepEqual(empty.events, [], 'no data -> no invented events');
});

test('timeline/report prefer dashboard-v2 contract, fall back on throw/empty', () => {
  const now = Date.now();
  const status = statusFixture(now);
  const v2 = {
    timeline: () => [{ at: now, kind: 'event', label: 'Sự kiện từ contract' }],
    dailyReport: () => ({ date: '2027-01-02', actors: [], token: 'must-not-leak' }),
    dailyReportText: () => 'Báo cáo từ contract\n',
    redact: value => {
      if (typeof value === 'string') return value;
      const copy = { ...value }; delete copy.token; return copy;
    }
  };
  const tl = dash.timelineFromState(status, v2, now);
  assert.equal(tl.source, 'dashboard-v2');
  assert.equal(tl.events[0].label, 'Sự kiện từ contract');

  const report = dash.reportFor(status, v2, now);
  assert.equal(report.date, '2027-01-02');
  assert.equal(report.token, undefined, 'contract redact applied');
  assert.equal(dash.reportTextFor(status, v2, now), 'Báo cáo từ contract\n');

  const broken = {
    timeline: () => { throw Error('boom'); },
    dailyReport: () => { throw Error('boom'); },
    dailyReportText: () => ''
  };
  assert.equal(dash.timelineFromState(status, broken, now).source, 'local');
  assert.equal(dash.reportFor(status, broken, now).source, 'fallback');
  assert.match(dash.reportTextFor(status, broken, now), /Báo cáo ngày KVPV/);

  const emptyContract = { timeline: () => [], dailyReport: () => ({}) };
  assert.ok(dash.timelineFromState(status, emptyContract, now).events.length > 0, 'empty contract does not hide local events');
  assert.equal(dash.reportFor(status, emptyContract, now).source, 'fallback');
});

test('fallback report shape, redaction and text', () => {
  const now = Date.now();
  const report = dash.reportFor(statusFixture(now), null, now);
  assert.equal(report.kind, 'kvpv-daily-report');
  assert.match(report.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(report.build.buildId, 'abc123');
  assert.equal(report.modules.total, 3);
  assert.deepEqual(
    report.actors.map(a => [a.actor, a.on, a.off]),
    [['12345', 2, 1]]
  );
  assert.deepEqual(report.actors[0].offFiles, ['75-dragon-boat-auto.js']);
  assert.equal(report.ops.token, undefined, 'secret-like keys redacted in fallback');
  assert.ok(report.timeline.length > 0);

  const text = dash.reportTextFor(statusFixture(now), null, now);
  assert.match(text, /Báo cáo ngày KVPV — \d{4}-\d{2}-\d{2}/);
  assert.match(text, /Actor 12345 \(scopeLock ALL\): 2 bật · 1 tắt/);
  assert.match(text, /Việc trong ngày:/);
  assert.ok(!text.includes('must-not-leak'));
});

function rawRequest(port, { method = 'GET', path: p = '/', headers = {}, body = '' }) {
  return new Promise((resolve, reject) => {
    const r = http.request({ host: '127.0.0.1', port, method, path: p, headers }, res => {
      let data = '';
      res.on('data', d => { data += d; });
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    });
    r.on('error', reject);
    r.end(body);
  });
}

test('HTTP: state timeline, report endpoints behind the local guard', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-dash-tier3-'));
  const guard = createLocalGuard();
  const now = Date.now();
  try {
    fs.mkdirSync(path.join(root, '.kvpv-live'), { recursive: true });
    fs.writeFileSync(path.join(root, '.kvpv-live', 'desktop-controls.json'), JSON.stringify({
      schema: 1,
      actors: { 12345: { revision: 'a'.repeat(32), modules: { '75-dragon-boat-auto.js': false }, scopeLock: 'ALL' } }
    }));
    fs.writeFileSync(path.join(root, '.kvpv-live', 'dashboard-history.json'), JSON.stringify({
      version: 1,
      entries: [{ at: new Date(now - 60_000).toISOString(), label: 'toggle 75-dragon-boat-auto.js', actors: {} }],
      good: { at: new Date(now - 30_000).toISOString(), label: 'farm tối', actors: {} }
    }));
    fs.writeFileSync(path.join(root, '.kvpv-live', 'ops-status.json'), JSON.stringify({
      at: now - 10_000, autoOptIn: true, extensionStamp: 'stamp', lastGitCheck: { status: 'ok', at: now - 20_000 }
    }));

    const server = dash.createDashboardServer({
      root, guard, dashboardV2: null,
      scenario: {
        scenarioState: () => ({ modules: [], scenarios: [], defaults: {}, autoHoldCount: 0 }),
        check: () => ({ ok: true, modules: 0, scenarios: 0, failures: [] })
      }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const port = server.address().port;
    const host = `127.0.0.1:${port}`;
    try {
      const stateRes = await rawRequest(port, { path: '/api/state', headers: { host } });
      assert.equal(stateRes.status, 200);
      const state = JSON.parse(stateRes.body).state;
      assert.equal(state.timeline.source, 'local');
      assert.ok(state.timeline.events.some(e => e.label.includes('toggle 75-dragon-boat-auto.js')), 'history event in timeline');
      assert.ok(state.timeline.events.some(e => e.kind === 'ops'), 'ops event in timeline');

      for (const p of ['/api/report/json', '/api/report/text']) {
        const noToken = await rawRequest(port, {
          method: 'POST', path: p,
          headers: { host, origin: `http://${host}`, 'content-type': 'application/json' }, body: '{}'
        });
        assert.equal(noToken.status, 403, p + ' without token rejected');
        const crossOrigin = await rawRequest(port, {
          method: 'POST', path: p,
          headers: { host, origin: 'https://evil.example', 'content-type': 'application/json', 'x-kvpv-token': guard.token }, body: '{}'
        });
        assert.equal(crossOrigin.status, 403, p + ' cross-origin rejected');
      }

      const auth = { host, origin: `http://${host}`, 'content-type': 'application/json', 'x-kvpv-token': guard.token };
      const jsonRes = await rawRequest(port, { method: 'POST', path: '/api/report/json', headers: auth, body: '{}' });
      assert.equal(jsonRes.status, 200);
      const jsonBody = JSON.parse(jsonRes.body);
      assert.match(jsonBody.filename, /^kvpv-bao-cao-\d{4}-\d{2}-\d{2}\.json$/);
      assert.equal(jsonBody.report.kind, 'kvpv-daily-report');
      assert.equal(jsonBody.report.actors[0].actor, '12345');
      assert.ok(jsonBody.report.actors[0].offFiles.includes('75-dragon-boat-auto.js'));

      const textRes = await rawRequest(port, { method: 'POST', path: '/api/report/text', headers: auth, body: '{}' });
      assert.equal(textRes.status, 200);
      const textBody = JSON.parse(textRes.body);
      assert.match(textBody.filename, /^kvpv-bao-cao-\d{4}-\d{2}-\d{2}\.txt$/);
      assert.match(textBody.text, /Báo cáo ngày KVPV/);
      assert.match(textBody.text, /Actor 12345/);
    } finally {
      await new Promise(resolve => server.close(resolve));
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
