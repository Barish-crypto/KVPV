/* Claude-play bridge security tests. Pure Node, fake game deps, no CDP:
 *   node --test tests/security/bridge.test.cjs
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

const {
  createBridgeServer, resolveBind, isTailnetIp, loadOrCreateToken, rotateToken
} = require('../../bridge/server.cjs');
const { createTraceRecorder } = require('../../bridge/trace.cjs');

const ACTOR = '123456789012';
const TOKEN = 'a'.repeat(64);

function fakeDeps(overrides = {}) {
  const calls = { allOff: 0, toggle: [], preset: [], skill: [], click: 0 };
  const row = () => ({
    actor: ACTOR, name: 'SecretName', loaded: true, isDead: false, hpPct: 90,
    targetHpPct: null, map: 'OUTSIDE', dailyJob: '', redDotPending: '',
    eventHold: '', buildId: 'abc123', initErrors: [], activeCount: 1, total: 2,
    skillPackage: null, pkgInfo: null, skill: null,
    modules: [{ id: 'KVPV_DAILY', on: true, canToggle: true, r: '' }],
    extra: { actor: ACTOR, allowKNB: false, captcha: false, daily: null, boss: {}, redDot: null }
  });
  return {
    calls,
    snapshot: async () => ({ ok: true, latestBuildId: 'abc123', rows: [row()] }),
    toggleModule: async (actor, id, enable) => { calls.toggle.push([actor, id, enable]); return { ok: true }; },
    applyPreset: async (actor, preset) => { calls.preset.push([actor, preset]); return { ok: true }; },
    pressSkill: async (actor, code) => { calls.skill.push([actor, code]); return { ok: true }; },
    allOff: async () => { calls.allOff++; return { ok: true }; },
    screenshot: async () => ({ ok: true, jpeg: Buffer.from([0xff, 0xd8, 0xff]) }),
    rawClick: async () => { calls.click++; return { ok: true }; },
    rawKey: async () => ({ ok: true }),
    ...overrides
  };
}

async function startBridge(t, opts = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-bridge-test-'));
  const deps = opts.deps || fakeDeps();
  const bridge = createBridgeServer({
    root, bind: '127.0.0.1', port: 0, token: TOKEN, deps,
    rawInput: opts.rawInput === true,
    consoleOnly: opts.consoleOnly === true,
    heartbeatTimeoutMs: opts.heartbeatTimeoutMs || 60 * 1000,
    now: opts.now
  });
  const addr = await bridge.listen();
  t.after(async () => { await bridge.close(); fs.rmSync(root, { recursive: true, force: true }); });
  const call = (method, route, body, token = TOKEN) => new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const req = http.request({
      host: '127.0.0.1', port: addr.port, path: route, method,
      headers: {
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {})
      }
    }, res => {
      let buf = '';
      res.on('data', d => { buf += d; });
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(buf); } catch (_) {}
        resolve({ status: res.statusCode, json, body: buf });
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
  return { bridge, deps, call, root };
}

test('bind policy: loopback default, tailnet explicit, public refused', () => {
  assert.equal(resolveBind({}), '127.0.0.1');
  assert.equal(resolveBind({ KVPV_BRIDGE_BIND: '100.101.2.3' }), '100.101.2.3');
  assert.equal(isTailnetIp('100.64.0.1'), true);
  assert.equal(isTailnetIp('100.128.0.1'), false);
  assert.throws(() => resolveBind({ KVPV_BRIDGE_BIND: '0.0.0.0' }), /từ chối/);
  assert.throws(() => resolveBind({ KVPV_BRIDGE_BIND: '8.8.8.8' }), /từ chối/);
  assert.throws(() => resolveBind({ KVPV_BRIDGE_BIND: '192.168.1.5' }), /từ chối/);
});

test('token: 32-byte hex file, rotate kills the old one', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-bridge-token-'));
  try {
    const first = loadOrCreateToken(root);
    assert.match(first.token, /^[0-9a-f]{64}$/);
    assert.equal(first.created, true);
    assert.equal(loadOrCreateToken(root).token, first.token);
    const rotated = rotateToken(root);
    assert.notEqual(rotated.token, first.token);
    assert.equal(loadOrCreateToken(root).token, rotated.token);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('auth: wrong/missing token blocked on every route incl health', async (t) => {
  const { call } = await startBridge(t);
  assert.equal((await call('GET', '/api/health', null, 'b'.repeat(64))).status, 403);
  assert.equal((await call('GET', '/api/health', null, null)).status, 403);
  assert.equal((await call('GET', '/api/state', null, 'x')).status, 403);
  assert.equal((await call('GET', '/api/health')).status, 200);
});

test('allowlist: no eval route, unknown module/preset/skill rejected', async (t) => {
  const { call, deps } = await startBridge(t);
  await call('POST', '/api/session/start', { reason: 'test' });
  assert.equal((await call('POST', '/api/eval', { code: '1+1', reason: 'x' })).status, 404);
  assert.equal((await call('POST', '/api/module', { id: 'KVPV_EVIL;evil()', enable: true, reason: 'x' })).status, 400);
  assert.equal((await call('POST', '/api/preset', { preset: 'spend_all', reason: 'x' })).status, 400);
  assert.equal((await call('POST', '/api/skill', { code: 'KeyZ', reason: 'x' })).status, 400);
  assert.equal((await call('POST', '/api/module', { id: 'KVPV_DAILY', enable: true })).status, 400); // reason required
  assert.equal(deps.calls.toggle.length, 0);
  const ok = await call('POST', '/api/module', { id: 'KVPV_DAILY', enable: false, reason: 'pause daily' });
  assert.equal(ok.status, 200);
  assert.deepEqual(deps.calls.toggle, [[ACTOR, 'KVPV_DAILY', false]]);
});

test('raw click off by default, on only when explicitly enabled', async (t) => {
  const off = await startBridge(t);
  await off.call('POST', '/api/session/start', { reason: 'test' });
  const blocked = await off.call('POST', '/api/click', { x: 0.5, y: 0.5, reason: 'close popup' });
  assert.equal(blocked.status, 403);
  assert.equal(off.deps.calls.click, 0);

  const on = await startBridge(t, { rawInput: true });
  await on.call('POST', '/api/session/start', { reason: 'test' });
  assert.equal((await on.call('POST', '/api/click', { x: 2, y: 0.5, reason: 'bad coords' })).status, 400);
  assert.equal((await on.call('POST', '/api/click', { x: 0.5, y: 0.5, reason: 'close popup' })).status, 200);
  assert.equal(on.deps.calls.click, 1);
});

test('actor drift / allowKNB / captcha stops the session with all_off', async (t) => {
  for (const mutate of [
    row => { row.actor = '999999999999'; row.extra.actor = '999999999999'; },
    row => { row.extra.allowKNB = true; },
    row => { row.extra.captcha = true; }
  ]) {
    let first = true;
    const deps = fakeDeps({
      snapshot: async () => {
        const row = {
          actor: ACTOR, loaded: true, modules: [], buildId: 'abc123',
          extra: { actor: ACTOR, allowKNB: false, captcha: false }
        };
        if (!first) mutate(row);
        first = false;
        return { ok: true, latestBuildId: 'abc123', rows: [row] };
      }
    });
    const { call } = await startBridge(t, { deps });
    assert.equal((await call('POST', '/api/session/start', { reason: 'test' })).status, 200);
    const out = await call('POST', '/api/preset', { preset: 'activities_on', reason: 'go' });
    assert.equal(out.status, 409);
    assert.equal(deps.calls.allOff, 1);
    assert.equal(deps.calls.preset.length, 0);
    // Locked: further actions refused until bridge restart.
    assert.equal((await call('POST', '/api/preset', { preset: 'activities_on', reason: 'go' })).status, 423);
  }
});

test('watchdog: heartbeat timeout triggers all_off and lock', async (t) => {
  const { call, deps, bridge } = await startBridge(t, { heartbeatTimeoutMs: 300 });
  await call('POST', '/api/session/start', { reason: 'test' });
  await new Promise(r => setTimeout(r, 900));
  assert.equal(deps.calls.allOff, 1);
  assert.equal(bridge.state.locked, true);
  assert.equal(bridge.state.lockReason, 'heartbeat_timeout');
});

test('rate limit: reads capped, actions 1/s', async (t) => {
  const { call } = await startBridge(t);
  await call('POST', '/api/session/start', { reason: 'test' });
  const first = await call('POST', '/api/skill', { code: 'Digit1', reason: 'cast' });
  const second = await call('POST', '/api/skill', { code: 'Digit1', reason: 'cast again' });
  assert.equal(first.status, 200);
  assert.equal(second.status, 429);
});

test('state and trace scrub actor identity', async (t) => {
  const { call, bridge, root } = await startBridge(t);
  await call('POST', '/api/session/start', { reason: 'test' });
  const state = await call('GET', '/api/state');
  assert.equal(state.status, 200);
  const text = JSON.stringify(state.json);
  assert.ok(!text.includes(ACTOR), 'actor id must not leave the bridge');
  assert.ok(!text.includes('SecretName'), 'character name must not leave the bridge');
  assert.match(text, /actor_[0-9a-f]{16}/);

  await call('POST', '/api/module', { id: 'KVPV_DAILY', enable: true, reason: 'go daily' });
  const traceText = fs.readFileSync(bridge.trace.eventsFile, 'utf8');
  assert.ok(!traceText.includes(ACTOR));
  assert.ok(!traceText.includes('SecretName'));
  assert.ok(!traceText.includes(TOKEN));
  const journal = fs.readFileSync(bridge.journalFile, 'utf8');
  assert.ok(!journal.includes(ACTOR));
  assert.ok(root.length > 0);
});

test('trace cap deletes oldest sessions', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-trace-cap-'));
  try {
    const old = createTraceRecorder({ root, sessionId: 'old-session', capBytes: 10 });
    old.record('state', { blob: 'x'.repeat(2000) }, ACTOR);
    old.close();
    const fresh = createTraceRecorder({ root, sessionId: 'new-session', capBytes: 10 });
    fresh.record('state', { ok: true }, ACTOR);
    fresh.close();
    assert.equal(fs.existsSync(path.join(root, '.kvpv-live', 'traces', 'old-session')), false);
    assert.equal(fs.existsSync(path.join(root, '.kvpv-live', 'traces', 'new-session')), true);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('console relay mode serves only GET /api/console', async (t) => {
  const { call, deps } = await startBridge(t, { consoleOnly: true });
  const ok = await call('GET', '/api/console?limit=5');
  assert.equal(ok.status, 200);
  assert.equal(ok.json.ok, true);
  for (const [method, route, body] of [
    ['GET', '/api/health'], ['GET', '/api/state'], ['GET', '/api/screenshot'],
    ['POST', '/api/session/start', { reason: 'x' }],
    ['POST', '/api/module', { id: 'KVPV_DAILY', enable: true, reason: 'x' }],
    ['POST', '/api/stop-all', { reason: 'x' }]
  ]) {
    const r = await call(method, route, body);
    assert.equal(r.status, 403, route);
    assert.equal(r.json.error, 'console_only_relay', route);
  }
  assert.equal(deps.calls.toggle.length, 0);
  assert.equal(deps.calls.allOff, 0);
});

test('relay token file is separate from bridge token', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-relay-token-'));
  try {
    const bridge = loadOrCreateToken(root);
    const relay = loadOrCreateToken(root, 'relay-token.txt');
    assert.notEqual(bridge.token, relay.token);
    assert.match(relay.file, /relay-token\.txt$/);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});
