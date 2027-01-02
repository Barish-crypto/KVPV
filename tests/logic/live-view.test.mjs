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
  assert.deepEqual(lv.screenshotParams(), { format: 'jpeg', quality: 55, fromSurface: true, captureBeyondViewport: false });
});

// Fake CDP socket: answers enable/capture, can emit console events,
// records every method sent so the read-only contract is pinned.
class FakeWs {
  constructor(url) {
    this.url = url;
    this.handlers = {};
    this.sent = [];
    FakeWs.instances.push(this);
    queueMicrotask(() => this.emit('open', {}));
  }
  addEventListener(name, fn) { (this.handlers[name] ||= []).push(fn); }
  emit(name, ev) { for (const fn of this.handlers[name] || []) fn(ev); }
  send(raw) {
    const msg = JSON.parse(raw);
    this.sent.push(msg.method);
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
    'chỉ xem', 'không gửi click/phím/lệnh vào game',
  ]) assert.ok(monitorSrc.includes(marker), marker);
  assert.match(monitorSrc, /const lv=\{on:false/);
  assert.match(monitorSrc, /document\.hidden/);
  assert.match(monitorSrc, /slice\(-500\)/);
  // No control path may sneak into the live-view module.
  assert.doesNotMatch(liveSrc, /Input\.|Runtime\.evaluate|dispatchMouse|dispatchKey/);
});
