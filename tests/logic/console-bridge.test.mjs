/* Console bridge (Abigail, 2026-12-20): extension captures in-game
 * console via CDP Runtime/Log, native host appends
 * .kvpv-live/console.jsonl, bridge serves GET /api/console to Muse.
 *   node --test tests/logic/console-bridge.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const require = createRequire(import.meta.url);

// Load the SW formatter the way importScripts would.
const sandbox = { self: {}, console };
vm.createContext(sandbox);
vm.runInContext(read('edge-addon/console-bridge.js'), sandbox);
const CB = sandbox.self.KVPV_CONSOLE_BRIDGE;
assert.ok(CB, 'console-bridge.js publishes KVPV_CONSOLE_BRIDGE');

test('formats consoleAPICalled / exceptionThrown / Log entries, bounded', () => {
  const log = CB.formatConsoleEvent('Runtime.consoleAPICalled', {
    type: 'log',
    args: [
      { type: 'string', value: '[KVPV CONTEXT] Map: Thiên Quan' },
      { type: 'object', description: 'Array(4)', preview: { description: 'Array(4)', properties: [{ name: '0', value: '1797768484669' }] } },
      { type: 'number', value: 42 }
    ],
    stackTrace: { callFrames: [{ url: 'KVPV_LIVE_FULL.js', lineNumber: 14915 }] }
  }, 7, 1000);
  assert.equal(log.level, 'log');
  assert.match(log.text, /\[KVPV CONTEXT\] Map: Thiên Quan/);
  assert.match(log.text, /42$/);
  assert.equal(log.line, 14916);
  assert.equal(log.tabId, 7);

  const exc = CB.formatConsoleEvent('Runtime.exceptionThrown', {
    exceptionDetails: {
      text: 'Uncaught', url: 'game.js', lineNumber: 10,
      exception: { description: 'TypeError: k is not defined' }
    }
  }, 7, 2000);
  assert.equal(exc.level, 'exception');
  assert.match(exc.text, /k is not defined/);

  const net = CB.formatConsoleEvent('Log.entryAdded', {
    entry: { source: 'network', level: 'error', text: 'Failed to load resource', url: 'https://x/y', lineNumber: 0 }
  }, 7, 3000);
  assert.equal(net.level, 'error');
  // console-api Log entries duplicate Runtime.consoleAPICalled: dropped.
  assert.equal(CB.formatConsoleEvent('Log.entryAdded', {
    entry: { source: 'console-api', level: 'log', text: 'dup' }
  }, 7, 3000), null);
  assert.equal(CB.formatConsoleEvent('Page.loadEventFired', {}, 7, 1), null);

  const long = CB.formatConsoleEvent('Runtime.consoleAPICalled', {
    type: 'error', args: [{ type: 'string', value: 'x'.repeat(5000) }]
  }, 7, 4000);
  assert.ok(long.text.length <= 601, 'text bounded');
});

test('buffer collapses repeats, caps size, drains in batches', () => {
  const buf = CB.createConsoleBuffer(10);
  for (let i = 0; i < 5; i++)
    buf.push({ at: 1000 + i * 100, tabId: 1, level: 'log', text: 's2c spam', url: '', line: 0 });
  assert.equal(buf.status().buffered, 1);
  for (let i = 0; i < 20; i++)
    buf.push({ at: 5000 + i * 2000, tabId: 1, level: 'log', text: 'line ' + i, url: '', line: 0 });
  assert.equal(buf.status().buffered, 10);
  assert.ok(buf.status().dropped > 0);
  const batch = buf.drain();
  assert.equal(batch.length, 10);
  assert.equal(buf.status().buffered, 0);
});

test('host storage: append/read/scrub/rotate bounds', () => {
  const { appendConsoleEntries, readConsoleEntries, consoleFile } =
    require(path.join(ROOT, 'live/console-log.cjs'));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-console-'));
  try {
    const n = appendConsoleEntries(tmp, [
      { at: 1000, tabId: 1, level: 'log', text: 'hello https://g/?token=SECRET123&x=1', url: '', line: 0 },
      { at: 2000, tabId: 1, level: 'error', text: 'boom', url: 'game.js', line: 5 },
      { at: 3000, tabId: 1, level: 'bogus', text: '', url: '', line: 0 },
      null, 'junk'
    ]);
    assert.equal(n, 2);
    const all = readConsoleEntries(tmp, {});
    assert.equal(all.length, 2);
    assert.ok(!all[0].text.includes('SECRET123'), 'token scrubbed before disk');
    assert.equal(readConsoleEntries(tmp, { since: 1500 }).length, 1);
    assert.equal(readConsoleEntries(tmp, { level: 'error' })[0].text, 'boom');
    assert.ok(fs.existsSync(consoleFile(tmp)));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('wiring: background enables Runtime/Log, host appends, bridge serves', () => {
  const bg = read('edge-addon/background.js');
  assert.match(bg, /importScripts\('core\.js','input-click\.js','console-bridge\.js'\)/);
  assert.match(bg, /'Runtime\.enable'/);
  assert.match(bg, /'Log\.enable'/);
  assert.match(bg, /enableConsoleDomains\(source\.tabId,params\.sessionId\)/, 'iframe session too');
  assert.match(bg, /type:'consoleLog'/);
  const host = read('edge-addon/native/host.cjs');
  assert.match(host, /message\.type==='consoleLog'/);
  assert.match(host, /appendConsoleEntries\(root,message\.entries\)/);
  const bridge = read('bridge/server.cjs');
  assert.match(bridge, /route === '\/api\/console'/);
  assert.match(bridge, /readConsoleEntries\(root/);
  const ops = read('live/ops-state.cjs');
  assert.match(ops, /'edge-addon\/console-bridge\.js'/, 'extension stamp covers new file');
});
