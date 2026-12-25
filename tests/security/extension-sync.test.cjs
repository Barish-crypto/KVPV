'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {
  approvalFile, recordPending, readSyncState,
  recordFailedUpdate, readFailedUpdate, clearFailedUpdate,
  quarantineDecision, checkQuarantine, consumeApproval
} = require('../../live/update-approval.cjs');
const { payloadPackets } = require('../../edge-addon/native/protocol.cjs');
const { GameBridge, gameTabCandidates } = require('../../live/core.cjs');

const SHA = 'a'.repeat(40);
const NEXT = 'b'.repeat(40);

function tmpRoot() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-sync-test-'));
  fs.mkdirSync(path.join(root, '.git'), { recursive: true });
  return root;
}

test('quarantine: failed SHA recorded, approval consumed, newer SHA not blocked', () => {
  const root = tmpRoot();
  fs.writeFileSync(approvalFile(root), SHA + '\n');
  const record = recordFailedUpdate(root, { sha: SHA, reason: 'verify: boom' });
  consumeApproval(root, SHA);
  assert.equal(record.failures, 1);
  assert.equal(fs.existsSync(approvalFile(root)), false, 'approval consumed');
  assert.equal(checkQuarantine(root, SHA).quarantined, true);
  assert.equal(checkQuarantine(root, NEXT).quarantined, false, 'newer commit not blocked');
  // second failure of same SHA increments
  assert.equal(recordFailedUpdate(root, { sha: SHA, reason: 'verify: boom2' }).failures, 2);
  assert.equal(readFailedUpdate(root).reason, 'verify: boom2');
  // explicit re-approval path clears quarantine
  clearFailedUpdate(root);
  assert.equal(checkQuarantine(root, SHA).quarantined, false);
});

test('quarantineDecision pure + readSyncState visibility', () => {
  assert.deepEqual(quarantineDecision({ remoteHead: SHA, failed: null }), { quarantined: false });
  const root = tmpRoot();
  recordPending(root, { from: NEXT, to: SHA });
  recordFailedUpdate(root, { sha: SHA, reason: 'build: x' });
  const sync = readSyncState(root);
  assert.equal(sync.pending.sha, SHA);
  assert.equal(sync.failed.sha, SHA);
  assert.equal(sync.failed.reason, 'build: x');
});

test('emit payload carries build + commit SHA', () => {
  const packets = [...payloadPackets({
    build: 'c'.repeat(12), commit: 'd'.repeat(12),
    bytes: Buffer.from('hello'), modules: ['a.mjs'], actor: null
  })];
  assert.equal(packets[0].type, 'begin');
  assert.equal(packets[0].build, 'c'.repeat(12));
  assert.equal(packets[0].commit, 'd'.repeat(12));
  assert.equal(packets.at(-1).type, 'end');
});

test('attachAll candidates from debugger targets (inactive alt tab found)', () => {
  const targets = [
    { type: 'page', tabId: 1, url: 'https://play.choingay.vn/1046' },
    { type: 'page', tabId: 2, url: 'https://play.choingay.vn/1046/' }, // inactive alt
    { type: 'page', tabId: 2, url: 'https://play.choingay.vn/1046/' }, // dupe
    { type: 'iframe', tabId: 3, url: 'https://play.choingay.vn/1046' },
    { type: 'page', tabId: 4, url: 'https://example.com/' },
    { type: 'page', url: 'https://play.choingay.vn/1046' }
  ];
  assert.deepEqual(gameTabCandidates(targets), [1, 2]);
  const many = Array.from({ length: 9 }, (_, i) => ({ type: 'page', tabId: i + 1, url: 'https://play.choingay.vn/1046', attached: i === 7 }));
  assert.deepEqual(gameTabCandidates(many), [8, 1, 2, 3], 'cap 4 tabs, already-attached first');
  assert.equal(gameTabCandidates(many, 32).length, 9);
});

test('duplicate same-actor tab never receives FULL (claim before inject)', async () => {
  const mk = (sid) => {
    const cdp = { on() {}, async send() { return {}; } };
    const bridge = new GameBridge(cdp, () => {});
    const context = { sessionId: sid, id: 1, uniqueId: sid + 'u', auxData: { frameId: 'f', isDefault: true } };
    bridge.contexts.set(sid + '/1', context);
    bridge.injected = 0;
    bridge.evaluate = async (ctx, expr) => {
      if (String(expr).includes('KVPV_LIVE_FULL')) { bridge.injected++; return { ready: true, loaded: 'c'.repeat(12) }; }
      return { ready: true, actor: '98765', hasRuntime: false, loaded: null, runtimeModules: null };
    };
    return { bridge, context };
  };
  const payload = { build: 'c'.repeat(12), full: 'window.KVPV_V1={};', modules: [] };
  const a = mk('sa'), b = mk('sb');
  const pa = a.bridge.scanContext(a.context, 'sa/1', payload, [], '');
  await new Promise((r) => setTimeout(r, 50)); // a claimed actor, injection queued/deferred
  await b.bridge.scanContext(b.context, 'sb/1', payload, [], '');
  assert.equal(b.bridge.injected, 0, 'duplicate tab got no FULL');
  await pa;
  assert.equal(a.bridge.injected, 1, 'first tab injected once through the gate');
});

test('build mismatch hot-swaps in place, no tab reload (no F5)', async () => {
  const sends = [];
  const logs = [];
  const cdp = { on() {}, async send(method, params, sessionId) { sends.push({ method, sessionId }); return {}; } };
  const bridge = new GameBridge(cdp, (t) => logs.push(t));
  const context = { sessionId: 's1', id: 1, uniqueId: 'u1', auxData: { frameId: 'f1', isDefault: true } };
  bridge.contexts.set('s1/1', context);
  bridge.evaluate = async (ctx, expr) => {
    if (String(expr).includes('KVPV_LIVE_FULL')) return { ready: true, loaded: 'b'.repeat(12) };
    return { ready: true, actor: '12345', hasRuntime: true, loaded: 'a'.repeat(12), runtimeModules: [] };
  };
  const payload = { build: 'b'.repeat(12), full: 'window.KVPV_V1={};', modules: [] };
  await bridge.scanContext(context, 's1/1', payload, [], '');
  assert.equal(sends.filter((x) => x.method === 'Page.reload').length, 0, 'hot swap must not reload');
  assert.ok(logs.some((l) => l.includes('HOT SWAP')));
  assert.deepEqual(bridge.statusBuilds(), [{ actor: '12345', build: 'b'.repeat(12) }]);
});

test('failed hot swap falls back to one bounded reload (no loop)', async () => {
  const sends = [];
  const logs = [];
  const cdp = { on() {}, async send(method, params, sessionId) { sends.push({ method, sessionId }); return {}; } };
  const bridge = new GameBridge(cdp, (t) => logs.push(t));
  const context = { sessionId: 's1', id: 1, uniqueId: 'u1', auxData: { frameId: 'f1', isDefault: true } };
  bridge.contexts.set('s1/1', context);
  bridge.evaluate = async (ctx, expr) => {
    if (String(expr).includes('KVPV_LIVE_FULL')) throw Error('swap boom');
    return { ready: true, actor: '12345', hasRuntime: true, loaded: 'a'.repeat(12), runtimeModules: [] };
  };
  const payload = { build: 'b'.repeat(12), full: 'x', modules: [] };
  await bridge.scanContext(context, 's1/1', payload, [], '');
  await bridge.scanContext(context, 's1/1', payload, [], '');
  const reloads = sends.filter((x) => x.method === 'Page.reload');
  assert.equal(reloads.length, 1, 'exactly one bounded reload');
  assert.ok(logs.some((l) => l.includes('HOT SWAP ERROR')));
  assert.ok(logs.some((l) => l.includes('BUILD UPDATE')));
});

test('host emits on update and watches disk build (source contract)', () => {
  const host = fs.readFileSync(path.join(__dirname, '../../edge-addon/native/host.cjs'), 'utf8');
  assert.match(host, /r\.status==='updated'[\s\S]{0,300}build\(\)/, 'updated -> build/emit');
  assert.match(host, /disk!==current\.build[\s\S]{0,200}build\(\)/, 'disk build change -> emit');
  assert.match(host, /type:'syncState'/, 'sync visibility message');
  const bg = fs.readFileSync(path.join(__dirname, '../../edge-addon/background.js'), 'utf8');
  assert.match(bg, /gameTabCandidates\(targets,32\)/);
  assert.match(bg, /setBadgeText/);
});

test('generated edge core exports every core.* background uses', () => {
  const vm = require('node:vm');
  const coreSrc = fs.readFileSync(path.join(__dirname, '../../edge-addon/core.js'), 'utf8');
  const sandbox = { self: {}, console, setTimeout, clearTimeout, setInterval, clearInterval };
  vm.createContext(sandbox);
  vm.runInContext(coreSrc, sandbox);
  const core = sandbox.self.KVPV_EDGE_CORE;
  assert.ok(core, 'KVPV_EDGE_CORE exported');
  const bg = fs.readFileSync(path.join(__dirname, '../../edge-addon/background.js'), 'utf8');
  const used = [...new Set([...bg.matchAll(/\bcore\.(\w+)\s*\(/g)].map((m) => m[1]))];
  assert.ok(used.length >= 3);
  for (const name of used) assert.equal(typeof core[name], 'function', 'core.' + name + ' exported');
});

test('verified digest covers esm/data and config build inputs', () => {
  const { sourceDigest } = require('../../live/verified.cjs');
  const root = tmpRoot();
  for (const d of ['esm/data', 'config', 'tools', 'windows-app']) fs.mkdirSync(path.join(root, d), { recursive: true });
  fs.writeFileSync(path.join(root, 'windows-app/control-schema.json'), '{}');
  fs.writeFileSync(path.join(root, 'tools/generate-module-scenarios.cjs'), 'x');
  fs.writeFileSync(path.join(root, 'esm/data/skill-catalog.generated.mjs'), 'a');
  fs.writeFileSync(path.join(root, 'config/module-scenarios.json'), '{}');
  const d1 = sourceDigest(root);
  fs.writeFileSync(path.join(root, 'esm/data/skill-catalog.generated.mjs'), 'b');
  assert.notEqual(sourceDigest(root), d1, 'skill-catalog change changes digest');
  const d2 = sourceDigest(root);
  fs.writeFileSync(path.join(root, 'config/module-scenarios.json'), '{"x":1}');
  assert.notEqual(sourceDigest(root), d2, 'config change changes digest');
});

test('approval expires after TTL; lock stale-steal', () => {
  const { approvalDecision, acquireUpdateLock, APPROVAL_TTL_MS } = require('../../live/update-approval.cjs');
  const now = 1800000000000;
  assert.equal(approvalDecision({ remoteHead: SHA, approvedFileContent: SHA + '@' + now, now }).approved, true);
  assert.equal(approvalDecision({ remoteHead: SHA, approvedFileContent: SHA + '@' + (now - APPROVAL_TTL_MS - 1), now }).via, 'approval_expired');
  assert.equal(approvalDecision({ remoteHead: SHA, approvedFileContent: SHA, now, approvedFileMtimeMs: now - APPROVAL_TTL_MS - 1 }).approved, false);
  const root = tmpRoot();
  fs.mkdirSync(path.join(root, '.kvpv-live'), { recursive: true });
  fs.writeFileSync(path.join(root, '.kvpv-live', 'update.lock'), process.pid + '@' + (Date.now() - 31 * 60 * 1000));
  // same pid but stale timestamp from a previous life: still ours, no steal needed
  const release = acquireUpdateLock(root);
  assert.equal(typeof release, 'function');
  release();
});
