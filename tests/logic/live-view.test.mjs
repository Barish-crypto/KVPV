/* Live View panel: game screenshot + console stream over the monitor's
 * existing CDP connection. Pure logic (ring buffer, redact, event format,
 * tab picking, capture pacing), a fake-CDP session fixture, and endpoint
 * guard checks. Read-only: only Runtime/Log/Page.enable +
 * Page.captureScreenshot may ever be sent.
 *   node --test tests/logic/live-view.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const require = createRequire(import.meta.url);
const lv = require(path.join(ROOT, 'live/live-view.cjs'));
const monitor = require(path.join(ROOT, 'monitor-local.cjs'));
const monitorSrc = fs.readFileSync(path.join(ROOT, 'monitor-local.cjs'), 'utf8');
const liveSrc = fs.readFileSync(path.join(ROOT, 'live/live-view.cjs'), 'utf8');

test('ring buffer keeps newest 500 with monotonic seq and since() paging', () => {
  const buf = lv.createRingBuffer(500);
  for (let i = 0; i < 620; i++) buf.push({ at: i, level: 'log', text: 'line ' + i });
  assert.equal(buf.size, 500);
  assert.equal(buf.latestSeq, 620);
  assert.equal(buf.list()[0].text, 'line 120');
  assert.deepEqual(buf.since(618).map(e => e.text), ['line 618', 'line 619']);
  assert.equal(buf.since(0).length, 500);
  buf.clear();
  assert.equal(buf.size, 0);
  assert.equal(buf.latestSeq, 620, 'seq survives clear so clients do not replay');
});

test('redact hides gg_id, bearer, cookie/session/token pairs and 64-hex', () => {
  const out = lv.redactLogText(
    'open play.choingay.vn/1046?gg_id=123456&token=abc Bearer xyz.123 cookie=sessionid42 session: s3cr3t ' +
    'a'.repeat(64) + ' keep-this');
  assert.doesNotMatch(out, /123456|abc|xyz\.123|sessionid42|s3cr3t/);
  assert.doesNotMatch(out, /a{64}/);
  assert.match(out, /keep-this/);
  assert.match(out, /\[đã ẩn\]/);
  assert.ok(lv.redactLogText('x'.repeat(5000)).length <= 1000);
});

test('console events format to bounded redacted entries by level', () => {
  const log = lv.consoleEventToEntry('Runtime.consoleAPICalled', {
    type: 'log',
    args: [{ type: 'string', value: '[KVPV] boss hp' }, { type: 'number', value: 42 }],
  }, 1000);
  assert.deepEqual(log, { at: 1000, level: 'log', text: '[KVPV] boss hp 42', source: 'console' });

  const warn = lv.consoleEventToEntry('Runtime.consoleAPICalled', {
    type: 'warning', args: [{ type: 'string', value: 'token=leakme slow tick' }],
  }, 1001);
  assert.equal(warn.level, 'warn');
  assert.doesNotMatch(warn.text, /leakme/);

  const obj = lv.consoleEventToEntry('Runtime.consoleAPICalled', {
    type: 'error',
    args: [{ type: 'object', description: 'Object', preview: { properties: [{ name: 'hp', value: '10' }] } }],
  }, 1002);
  assert.equal(obj.level, 'error');
  assert.match(obj.text, /Object \{ hp: 10 \}/);

  const net = lv.consoleEventToEntry('Log.entryAdded', {
    entry: { level: 'error', source: 'network', text: 'Failed to load resource', timestamp: 2000 },
  }, 1003);
  assert.deepEqual(net, { at: 2000, level: 'error', text: 'Failed to load resource', source: 'network' });

  const exc = lv.consoleEventToEntry('Runtime.exceptionThrown', {
    exceptionDetails: { text: 'Uncaught', exception: { description: 'TypeError: boom\n at x.js:1' } },
  }, 1004);
  assert.equal(exc.level, 'error');
  assert.match(exc.text, /TypeError: boom/);
  assert.equal(lv.consoleEventToEntry('Runtime.consoleAPICalled', { type: 'log', args: [] }), null);
  assert.equal(lv.consoleEventToEntry('Page.loadEventFired', {}), null);
});

test('filter by level and keyword', () => {
  const entries = [
    { level: 'log', text: 'boss spawn' },
    { level: 'warn', text: 'slow tick' },
    { level: 'error', text: 'boss cast failed' },
  ];
  assert.equal(lv.filterEntries(entries, { levels: ['error'] }).length, 1);
  assert.equal(lv.filterEntries(entries, { keyword: 'BOSS' }).length, 2);
  assert.equal(lv.filterEntries(entries, { levels: ['log', 'warn'], keyword: 'boss' }).length, 1);
  assert.equal(lv.filterEntries(entries, {}).length, 3);
});

test('tab picking and public tab never leak the game URL', () => {
  const tabs = [
    { id: 'AAA', title: 'Game A', wsUrl: 'ws://127.0.0.1:9222/devtools/page/AAA', url: 'https://play.choingay.vn/1046?gg_id=999' },
    { id: 'BBB', title: 'Game B', wsUrl: 'ws://127.0.0.1:9222/devtools/page/BBB' },
  ];
  assert.equal(lv.pickTab(tabs, 'BBB').id, 'BBB');
  assert.equal(lv.pickTab(tabs, 'missing').id, 'AAA');
  assert.equal(lv.pickTab([], 'AAA'), null);
  const pub = lv.publicTab(tabs[0]);
  assert.deepEqual(Object.keys(pub).sort(), ['id', 'title']);
  assert.doesNotMatch(JSON.stringify(pub), /gg_id|999|ws:/);
});

test('capture pacing: off/paused/hidden/busy/throttled never capture', () => {
  const base = { watching: true, paused: false, hidden: false, inFlight: false, lastCaptureAt: 0, now: 10000, intervalMs: 1000 };
  assert.equal(lv.shouldCapture(base).ok, true);
  assert.equal(lv.shouldCapture({ ...base, watching: false }).reason, 'not_watching');
  assert.equal(lv.shouldCapture({ ...base, paused: true }).reason, 'paused');
  assert.equal(lv.shouldCapture({ ...base, hidden: true }).reason, 'hidden');
  assert.equal(lv.shouldCapture({ ...base, inFlight: true }).reason, 'busy');
  const throttled = lv.shouldCapture({ ...base, lastCaptureAt: 9500 });
  assert.equal(throttled.reason, 'throttled');
  assert.equal(throttled.retryInMs, 500);
  assert.equal(lv.normalizeIntervalMs(500), 500);
  assert.equal(lv.normalizeIntervalMs(123), 1000);
  assert.equal(lv.normalizeIntervalMs(undefined), 1000);
  assert.deepEqual(lv.screenshotParams(), { format: 'jpeg', quality: 70, fromSurface: true, captureBeyondViewport: false },
    'default medium quality is sharper than the old fixed 55');
});

// Fake CDP socket: answers enable/capture, can emit console events,
// records every method sent so the read-only contract is pinned.
class FakeWs {
  constructor(url) {
    this.url = url;
    this.handlers = {};
    this.sent = [];
    this.sentParams = [];
    FakeWs.instances.push(this);
    queueMicrotask(() => this.emit('open', {}));
  }
  addEventListener(name, fn) { (this.handlers[name] ||= []).push(fn); }
  emit(name, ev) { for (const fn of this.handlers[name] || []) fn(ev); }
  send(raw) {
    const msg = JSON.parse(raw);
    this.sent.push(msg.method);
    this.sentParams.push(msg.params || {});
    queueMicrotask(() => {
      const result = msg.method === 'Page.captureScreenshot'
        ? { data: Buffer.from('jpeg-bytes').toString('base64') }
        : {};
      this.emit('message', { data: JSON.stringify({ id: msg.id, result }) });
    });
  }
  pushEvent(method, params) {
    this.emit('message', { data: JSON.stringify({ method, params }) });
  }
  close() { this.emit('close', {}); }
}
FakeWs.instances = [];

test('fake CDP session: start, console stream, frame, backpressure, tab close', async () => {
  FakeWs.instances = [];
  let clock = 100000;
  const view = lv.createLiveView({
    listTabs: async () => [
      { id: 'AAA', title: 'Game A', wsUrl: 'ws://127.0.0.1:9222/devtools/page/AAA' },
      { id: 'BBB', title: 'Game B', wsUrl: 'ws://127.0.0.1:9222/devtools/page/BBB' },
    ],
    WebSocketImpl: FakeWs,
    now: () => clock,
  });

  const tabs = await view.tabs();
  assert.equal(tabs.tabs.length, 2);
  assert.equal(tabs.connected, false, 'listing tabs must not connect');

  const started = await view.start('BBB');
  assert.equal(started.connected, true);
  assert.equal(started.tabId, 'BBB');
  const sock = FakeWs.instances[0];
  assert.match(sock.url, /BBB$/);
  assert.deepEqual(sock.sent, ['Runtime.enable', 'Log.enable', 'Page.enable']);

  sock.pushEvent('Runtime.consoleAPICalled', { type: 'log', args: [{ type: 'string', value: 'hello gg_id=777' }] });
  sock.pushEvent('Log.entryAdded', { entry: { level: 'warning', source: 'console-api', text: 'careful', timestamp: clock } });
  sock.pushEvent('Runtime.exceptionThrown', { exceptionDetails: { text: 'Uncaught', exception: { description: 'Error: x' } } });
  const consoleOut = view.consoleSince(0);
  assert.equal(consoleOut.entries.length, 3);
  assert.doesNotMatch(consoleOut.entries[0].text, /777/);
  assert.equal(consoleOut.entries[2].level, 'error');
  assert.equal(view.consoleSince(consoleOut.latestSeq).entries.length, 0);

  const frame = await view.captureFrame({ intervalMs: 1000 });
  assert.equal(frame.captured, true);
  assert.ok(frame.frame);
  assert.equal(frame.frameAt, clock);
  // Same instant again: throttled, last frame returned, no second capture sent.
  const again = await view.captureFrame({ intervalMs: 1000 });
  assert.equal(again.captured, false);
  assert.equal(again.reason, 'throttled');
  assert.equal(again.frame, frame.frame);
  assert.equal(sock.sent.filter(m => m === 'Page.captureScreenshot').length, 1);
  // Paused/hidden also hold the frame without capturing.
  clock += 5000;
  assert.equal((await view.captureFrame({ intervalMs: 1000, paused: true })).reason, 'paused');
  assert.equal((await view.captureFrame({ intervalMs: 1000, hidden: true })).reason, 'hidden');
  assert.equal(sock.sent.filter(m => m === 'Page.captureScreenshot').length, 1);

  // Tab closes: state names it in Vietnamese, last frame + log survive.
  sock.close();
  const after = view.state();
  assert.equal(after.connected, false);
  assert.match(after.error, /Tab game đã đóng/);
  assert.equal(after.frameAgeMs, 5000);
  assert.equal(view.consoleSince(0).entries.length, 3);
  const noFrame = await view.captureFrame({ intervalMs: 500 });
  assert.equal(noFrame.reason, 'not_watching');
  assert.ok(noFrame.frame, 'last frame kept after disconnect');

  // Read-only contract: nothing but enable + capture was ever sent.
  assert.ok(sock.sent.every(m => ['Runtime.enable', 'Log.enable', 'Page.enable', 'Page.captureScreenshot'].includes(m)));
  view.stop();
});

test('no game tab and CDP down report Vietnamese reasons, no fake frame', async () => {
  const empty = lv.createLiveView({ listTabs: async () => [], WebSocketImpl: FakeWs });
  const out = await empty.start('');
  assert.equal(out.ok, false);
  assert.match(out.error, /Chưa thấy tab game/);
  assert.equal(out.frameAt, null);
  empty.stop();

  const down = lv.createLiveView({
    listTabs: async () => { throw new Error('Không kết nối được CDP cổng 9222 (ECONNREFUSED)'); },
    WebSocketImpl: FakeWs,
  });
  const tabsOut = await down.tabs();
  assert.equal(tabsOut.ok, false);
  assert.match(tabsOut.error, /Không kết nối được CDP/);
  down.stop();
});

test('endpoint guard: /api/liveview needs token+origin like dashboard v2', async () => {
  const srv = monitor.server;
  await new Promise(resolve => srv.listen(0, '127.0.0.1', resolve));
  const port = srv.address().port;
  const request = (body, headers = {}) => new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request({
      host: '127.0.0.1', port, path: '/api/liveview', method: 'POST',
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
    const noToken = await request({ action: 'tabs' });
    assert.equal(noToken.status, 403);
    const badOrigin = await request({ action: 'tabs' }, {
      'x-kvpv-token': monitor.guard.token, origin: 'http://evil.example',
    });
    assert.equal(badOrigin.status, 403);
    const debugNoToken = await request({ action: 'debug' });
    assert.equal(debugNoToken.status, 403, 'debug package keeps the same guard');
    const badAction = await request({ action: 'click' }, { 'x-kvpv-token': monitor.guard.token });
    assert.equal(badAction.status, 400);
    assert.match(badAction.json.error, /không hợp lệ/);
    const stop = await request({ action: 'stop' }, { 'x-kvpv-token': monitor.guard.token });
    assert.equal(stop.status, 200);
    assert.equal(stop.json.connected, false);
  } finally {
    await new Promise(resolve => srv.close(resolve));
  }
});

test('UI panel is off by default, view-only, hidden tab stops capture', () => {
  for (const marker of [
    'Live View — màn hình game + console (chỉ xem)', 'Bật Live View', 'Tạm dừng chụp',
    'lvLvlLog', 'lvLvlWarn', 'lvLvlError', 'lvKeyword', 'lvAutoScroll', 'Xóa log',
    'Gói debug cho Muse', 'Copy tóm tắt', 'hiện log game', 'lvQualitySel', 'Chất lượng ảnh',
    'chỉ xem', 'không gửi click/phím/lệnh vào game',
  ]) assert.ok(monitorSrc.includes(marker), marker);
  assert.match(monitorSrc, /const lv=\{on:false/);
  assert.match(monitorSrc, /document\.hidden/);
  assert.match(monitorSrc, /slice\(-500\)/);
  // No control path may sneak into the live-view module.
  assert.doesNotMatch(liveSrc, /Input\.|Runtime\.evaluate|dispatchMouse|dispatchKey/);
});

// Fixture from Rivera's live screenshot: analytics JSON with raw
// account/device/distinct ids drowning the KVPV line.
const ANALYTICS_LINE = '{"#time":"2027-01-02 16:56:34.166","#distinct_id":"1a2d588e2edd9c-008077938d6b4d8-26071051-2073600-1a2d588e2eee66","#account_id":"179027593749874617848538","#event_name":"ta_page_hide","properties":{"#device_id":"1a2d588e2edd9c-008077938d6b4d8-26071051-2073600-1a2d588e2eee66","#lib_version":"2.5.0"}}';

test('analytics noise hidden by default, ids redacted, KVPV/error never hidden', () => {
  const noise = lv.consoleEventToEntry('Runtime.consoleAPICalled', {
    type: 'log', args: [{ type: 'string', value: ANALYTICS_LINE }],
  }, 5000);
  assert.equal(noise.noise, true);
  assert.doesNotMatch(noise.text, /179027593749874617848538|1a2d588e2edd9c|1a2d588e2eee66/);
  assert.match(noise.text, /ta_page_hide/, 'event name stays as debug context');

  const kvpv = lv.consoleEventToEntry('Runtime.consoleAPICalled', {
    type: 'log', args: [{ type: 'string', value: '[KVPV ATTR] panel1.close native_unknown no_matching_close 45' }],
  }, 5001);
  assert.equal(kvpv.noise, undefined);
  const err = lv.consoleEventToEntry('Runtime.consoleAPICalled', {
    type: 'error', args: [{ type: 'string', value: '#event_name ta_page_hide boom' }],
  }, 5002);
  assert.equal(err.noise, undefined, 'error level is never noise');
  const kvpvAnalytics = lv.consoleEventToEntry('Runtime.consoleAPICalled', {
    type: 'log', args: [{ type: 'string', value: '[KVPV] saw #event_name ta_page_hide' }],
  }, 5003);
  assert.equal(kvpvAnalytics.noise, undefined, 'KVPV lines are never noise');

  const entries = [noise, kvpv, err];
  assert.deepEqual(lv.filterEntries(entries, {}).map(e => e.level), ['log', 'error']);
  assert.equal(lv.filterEntries(entries, { showGame: true }).length, 3);
  // Bare UUIDs and long *_id numbers redact even outside analytics JSON.
  assert.doesNotMatch(
    lv.redactLogText('user_id=123456789012 id 123e4567-e89b-12d3-a456-426614174000 keep rp63'),
    /123456789012|123e4567/);
  assert.match(lv.redactLogText('keep rp63'), /rp63/);
});

test('quality tiers: default medium, fast+large frame steps down', () => {
  assert.equal(lv.normalizeQuality('high'), 'high');
  assert.equal(lv.normalizeQuality('bogus'), 'medium');
  assert.equal(lv.screenshotParams('low').quality, 45);
  assert.equal(lv.screenshotParams('high', 1000, 2_000_000).quality, 85, 'slow cadence keeps sharp');
  assert.deepEqual(lv.effectiveQuality('high', 500, 700_000),
    { quality: 'medium', jpegQuality: 70, downgraded: true });
  assert.deepEqual(lv.effectiveQuality('high', 500, 1_300_000),
    { quality: 'low', jpegQuality: 45, downgraded: true });
  assert.equal(lv.effectiveQuality('medium', 500, 100_000).downgraded, false);
});

test('debug package: screenshot+console+trace+incidents+build, no raw ids/token', () => {
  const status = {
    at: 1700000000000, ok: true, latestBuildId: '525199224aa6',
    ops: { commit: 'de900b3abc12', diskBuild: '525199224aa6' },
    rows: [{
      actor: '12345', loaded: true, buildId: '525199224aa6',
      scheduler: { enabled: true, tickP95Ms: 0.1, deferred: 2, overBudget: 0 },
      modules: [
        { g: 'KVPV_A', k: 'Module A', r: 'hồ sơ BẬT, chưa chạy' },
        { g: 'KVPV_B', k: 'Module B', r: 'hồ sơ BẬT, chưa chạy' },
      ],
      account_id: '179027593749874617848538',
    }],
  };
  const shot = Buffer.from('jpeg-bytes-'.repeat(600)).toString('base64');
  const snapshot = {
    connected: true, tabTitle: 'Kiếm Vũ Phong Vân', error: '', frameAgeMs: 120,
    frame: { data: shot, at: 1700000000000, bytes: 6600, quality: 'debug', jpegQuality: 80 },
    entries: [
      { at: 1, level: 'log', source: 'console', noise: true, text: ANALYTICS_LINE },
      { at: 2, level: 'log', source: 'console', text: '[KVPV ATTR] panel1.close native_unknown token=leakme' },
      { at: 3, level: 'error', source: 'exception', text: 'TypeError: boom' },
    ],
  };
  const out = monitor.buildDebugPackage(status, snapshot, { actor: '12345', at: 1700000000000 });
  assert.equal(out.ok, true);
  assert.match(out.filename, /^kvpv-debug-\d{8}-\d{6}\.json$/);
  const pkg = out.package;
  assert.equal(pkg.kind, 'kvpv-debug-package');
  assert.equal(pkg.screenshot.dataBase64, shot, 'screenshot attached after redaction, never truncated');
  assert.equal(pkg.screenshot.jpegQuality, 80);
  assert.equal(pkg.console.total, 3);
  assert.equal(pkg.console.noise, 1);
  assert.ok(pkg.trace, 'module trace included');
  assert.equal(pkg.build.commit, 'de900b3abc12');
  assert.equal(pkg.scheduler['12345'].tickP95Ms, 0.1);
  const grouped = pkg.incidents.find(i => i.reason === 'module_not_running');
  assert.equal(grouped.count, 2);
  assert.deepEqual(grouped.modules, ['Module A', 'Module B']);
  assert.match(out.summary, /Sự cố: 2 \(1 nhóm\)/);
  assert.match(out.summary, /panel1\.close/);
  assert.doesNotMatch(out.summary, /ta_page_hide/, 'summary excludes analytics noise');
  const whole = JSON.stringify(pkg);
  assert.doesNotMatch(whole, /179027593749874617848538|1a2d588e2edd9c|leakme/);
});

test('fake CDP debug frame captures at q80, summary needs no capture', async () => {
  FakeWs.instances = [];
  const view = lv.createLiveView({
    listTabs: async () => [{ id: 'AAA', title: 'Game A', wsUrl: 'ws://127.0.0.1:9222/devtools/page/AAA' }],
    WebSocketImpl: FakeWs,
    now: () => 200000,
  });
  await view.start('AAA');
  const sock = FakeWs.instances[0];
  sock.pushEvent('Runtime.consoleAPICalled', { type: 'log', args: [{ type: 'string', value: ANALYTICS_LINE }] });
  sock.pushEvent('Runtime.consoleAPICalled', { type: 'log', args: [{ type: 'string', value: '[KVPV] stuck reason=x' }] });
  const dbg = await view.captureDebugFrame();
  assert.equal(dbg.captured, true);
  assert.equal(dbg.jpegQuality, 80);
  const captureParams = sock.sentParams[sock.sent.lastIndexOf('Page.captureScreenshot')];
  assert.equal(captureParams.quality, 80);
  const snap = view.debugSnapshot();
  assert.equal(snap.entries.length, 2);
  assert.equal(snap.entries[0].noise, true);
  assert.equal(snap.frame.quality, 'debug');
  const summary = lv.debugSummaryText({ at: 200000, tabTitle: 'Game A', incidents: [], entries: snap.entries });
  assert.match(summary, /\[KVPV\] stuck/);
  assert.doesNotMatch(summary, /ta_page_hide|1790275937/);
  assert.ok(sock.sent.every(m => ['Runtime.enable', 'Log.enable', 'Page.enable', 'Page.captureScreenshot'].includes(m)),
    'debug path stays view-only');
  view.stop();
});
