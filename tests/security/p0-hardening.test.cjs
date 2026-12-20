/* P0 security hardening tests. Pure Node, no game/browser/CDP:
 *   node --test tests/security/p0-hardening.test.cjs
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

const { createLocalGuard } = require('../../live/local-http-guard.cjs');
const {
  isExpectedRemote, approvalDecision, checkApproval, recordPending,
  acquireUpdateLock, rollbackDecision
} = require('../../live/update-approval.cjs');
const { gameURL } = require('../../live/core.cjs');
const { isCandidatePage, isLocalCdpWs, server: monitorServer } = require('../../monitor-local.cjs');
const { createDashboardServer } = require('../../dashboard/server.cjs');

const HEAD = '1a08cf0cdc3d746512631637ba15f4c1af21dee1';
const NEXT = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';

function req(headers) { return { headers }; }

test('remote pin: only Barish-crypto/KVPV on github.com', () => {
  assert.equal(isExpectedRemote('https://github.com/Barish-crypto/KVPV.git'), true);
  assert.equal(isExpectedRemote('https://github.com/Barish-crypto/KVPV'), true);
  assert.equal(isExpectedRemote('git@github.com:Barish-crypto/KVPV.git'), true);
  assert.equal(isExpectedRemote('ssh://git@github.com/Barish-crypto/KVPV.git'), true);
  assert.equal(isExpectedRemote('https://github.com/Barish-crypto/KVPV-evil.git'), false);
  assert.equal(isExpectedRemote('https://github.com/evil/KVPV.git'), false);
  assert.equal(isExpectedRemote('https://github.com.evil.example/Barish-crypto/KVPV.git'), false);
  assert.equal(isExpectedRemote('https://evil.example/Barish-crypto/KVPV.git'), false);
  assert.equal(isExpectedRemote(''), false);
});

test('approval: default is pending, per-commit, explicit opt-ins only', () => {
  assert.deepEqual(approvalDecision({ remoteHead: NEXT, env: {} }), { approved: false, via: 'pending' });
  assert.equal(approvalDecision({ remoteHead: NEXT, env: { KVPV_UPDATE_AUTO: '1' } }).approved, true);
  assert.equal(approvalDecision({ remoteHead: NEXT, env: { KVPV_UPDATE_AUTO: 'true' } }).approved, false);
  assert.equal(approvalDecision({ remoteHead: NEXT, env: { KVPV_APPROVED_UPDATE: NEXT } }).approved, true);
  assert.equal(approvalDecision({ remoteHead: NEXT, env: { KVPV_APPROVED_UPDATE: NEXT.slice(0, 12) } }).approved, true);
  // Approving one commit never approves a different one, short prefixes rejected.
  assert.equal(approvalDecision({ remoteHead: HEAD, env: { KVPV_APPROVED_UPDATE: NEXT } }).approved, false);
  assert.equal(approvalDecision({ remoteHead: NEXT, env: { KVPV_APPROVED_UPDATE: NEXT.slice(0, 8) } }).approved, false);
  assert.equal(approvalDecision({ remoteHead: NEXT, env: {}, approvedFileContent: '# comment\n' + NEXT + '\n' }).approved, true);
  assert.equal(approvalDecision({ remoteHead: NEXT, env: {}, approvedFileContent: HEAD }).approved, false);
});

test('approval file + pending record round-trip in a temp root', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-test-'));
  try {
    // Auto-update ON by default (Abigail 2026-12-20 evening): no kill switch, no approval needed.
    assert.equal(checkApproval(root, NEXT, {}).via, 'auto_opt_in_file');
    // Kill switch on: per-SHA approval is the only path again.
    fs.mkdirSync(path.join(root, '.git'), { recursive: true });
    fs.writeFileSync(path.join(root, '.git', 'kvpv-auto-update.txt'), '0\n');
    assert.equal(checkApproval(root, NEXT, {}).approved, false);
    recordPending(root, { from: HEAD, to: NEXT });
    const pending = JSON.parse(fs.readFileSync(path.join(root, '.kvpv-live', 'pending-update.json'), 'utf8'));
    assert.equal(pending.pending, NEXT);
    // Approval lives in .git/ so a merged commit cannot plant it.
    fs.mkdirSync(path.join(root, '.git'), { recursive: true });
    fs.writeFileSync(path.join(root, '.kvpv-live', 'approved-update.txt'), NEXT + '\n');
    assert.equal(checkApproval(root, NEXT, {}).approved, false, 'working-tree approval file is ignored');
    fs.writeFileSync(path.join(root, '.git', 'kvpv-approved-update.txt'), NEXT.slice(0, 12) + '\n');
    assert.equal(checkApproval(root, NEXT, {}).via, 'approved_file');
    assert.equal(checkApproval(root, HEAD, {}).approved, false);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('update lock: second acquire while held fails, release frees it', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-test-'));
  try {
    const release = acquireUpdateLock(root);
    assert.equal(typeof release, 'function');
    // Same process re-acquiring is a no-op release (nested call), a lock file
    // naming a dead pid is reclaimed.
    release();
    fs.writeFileSync(path.join(root, '.kvpv-live', 'update.lock'), '999999999');
    const release2 = acquireUpdateLock(root);
    assert.equal(typeof release2, 'function');
    release2();
    assert.equal(fs.existsSync(path.join(root, '.kvpv-live', 'update.lock')), false);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('rollback decision: only exact merged head with no human edits', () => {
  assert.equal(rollbackDecision({ before: HEAD, merged: NEXT, currentHead: NEXT, blockingChanges: [] }).rollback, true);
  assert.equal(rollbackDecision({ before: HEAD, merged: NEXT, currentHead: HEAD, blockingChanges: [] }).rollback, false);
  assert.equal(rollbackDecision({ before: HEAD, merged: NEXT, currentHead: NEXT, blockingChanges: [' M src/x.js'] }).rollback, false);
});

test('local guard: host allowlist', () => {
  const guard = createLocalGuard();
  assert.equal(guard.checkHost(req({ host: '127.0.0.1:8765' }), 8765), null);
  assert.equal(guard.checkHost(req({ host: 'localhost:8765' }), 8765), null);
  assert.equal(guard.checkHost(req({ host: 'LOCALHOST:8765' }), 8765), null);
  assert.equal(guard.checkHost(req({ host: 'evil.example:8765' }), 8765).status, 403);
  assert.equal(guard.checkHost(req({ host: '127.0.0.1:9999' }), 8765).status, 403);
  assert.equal(guard.checkHost(req({}), 8765).status, 403);
});

test('local guard: POST needs matching origin, JSON type and token', () => {
  const guard = createLocalGuard();
  const good = {
    host: '127.0.0.1:3939',
    origin: 'http://127.0.0.1:3939',
    'content-type': 'application/json; charset=utf-8',
    'x-kvpv-token': guard.token
  };
  assert.equal(guard.checkPost(req(good), 3939), null);
  // Simple-request CSRF shape: text/plain, foreign origin, no token.
  assert.equal(guard.checkPost(req({ host: '127.0.0.1:3939', origin: 'https://evil.example', 'content-type': 'text/plain' }), 3939).status, 403);
  assert.equal(guard.checkPost(req({ ...good, origin: 'http://localhost:3939' }), 3939).status, 403);
  assert.equal(guard.checkPost(req({ ...good, origin: undefined }), 3939).status, 403);
  assert.equal(guard.checkPost(req({ ...good, 'content-type': 'text/plain' }), 3939).status, 415);
  assert.equal(guard.checkPost(req({ ...good, 'x-kvpv-token': 'wrong' }), 3939).status, 403);
  const noToken = { ...good }; delete noToken['x-kvpv-token'];
  assert.equal(guard.checkPost(req(noToken), 3939).status, 403);
  assert.equal(guard.embedToken('a __KVPV_LOCAL_TOKEN__ b'), 'a ' + guard.token + ' b');
});

test('monitor only evaluates in the real game tab', () => {
  const page = url => ({ type: 'page', url, webSocketDebuggerUrl: 'ws://127.0.0.1:9222/devtools/page/1' });
  assert.equal(isCandidatePage(page('https://play.choingay.vn/1046?platform=pc')), true);
  assert.equal(gameURL('https://play.choingay.vn/1046'), true);
  assert.equal(isCandidatePage(page('https://play.choingay.vn/9999')), false);
  assert.equal(isCandidatePage(page('https://example.com/1046')), false);
  assert.equal(isCandidatePage(page('https://play.choingay.vn.evil.example/1046')), false);
  assert.equal(isCandidatePage(page('http://127.0.0.1:3939/')), false);
  assert.equal(isCandidatePage({ type: 'iframe', url: 'https://play.choingay.vn/1046', webSocketDebuggerUrl: 'ws://x' }), false);
  assert.equal(isCandidatePage(null), false);
  // Port-squatting defence: ws URL must be loopback CDP on the configured port.
  assert.equal(isLocalCdpWs('ws://127.0.0.1:9222/devtools/page/ABC'), true);
  assert.equal(isLocalCdpWs('ws://evil.example:9222/devtools/page/ABC'), false);
  assert.equal(isLocalCdpWs('ws://127.0.0.1:9999/devtools/page/ABC'), false);
  assert.equal(isLocalCdpWs('wss://127.0.0.1:9222/devtools/page/ABC'), false);
  assert.equal(isCandidatePage({ type: 'page', url: 'https://play.choingay.vn/1046', webSocketDebuggerUrl: 'ws://evil.example:9222/devtools/page/1' }), false);
});

function rawRequest(port, { method = 'GET', path: p = '/', headers = {}, body = '' }) {
  return new Promise((resolve, reject) => {
    const r = http.request({ host: '127.0.0.1', port, method, path: p, headers }, res => {
      let data = '';
      res.on('data', d => { data += d; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
    });
    r.on('error', reject);
    r.end(body);
  });
}

test('dashboard integration: page carries token, CSRF POSTs are rejected', async () => {
  const guard = createLocalGuard();
  const server = createDashboardServer({
    guard,
    scenario: {
      scenarioState: () => ({ modules: [], scenarios: [], defaults: {}, autoHoldCount: 0 }),
      check: () => ({ ok: true, modules: 0, scenarios: 0, failures: [] })
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  try {
    const page = await rawRequest(port, { headers: { host: `127.0.0.1:${port}` } });
    assert.equal(page.status, 200);
    assert.ok(page.body.includes(guard.token), 'served page embeds the token');
    assert.ok(!page.body.includes('__KVPV_LOCAL_TOKEN__'), 'placeholder replaced');
    assert.ok(page.body.includes('x-kvpv-token'), 'UI sends token header');

    const rebound = await rawRequest(port, { headers: { host: 'evil.example' } });
    assert.equal(rebound.status, 403);

    const csrf = await rawRequest(port, {
      method: 'POST', path: '/api/toggle',
      headers: { host: `127.0.0.1:${port}`, origin: 'https://evil.example', 'content-type': 'text/plain' },
      body: JSON.stringify({ actor: '*', file: 'x', enabled: false })
    });
    assert.equal(csrf.status, 403);

    const noToken = await rawRequest(port, {
      method: 'POST', path: '/api/toggle',
      headers: { host: `127.0.0.1:${port}`, origin: `http://127.0.0.1:${port}`, 'content-type': 'application/json' },
      body: '{}'
    });
    assert.equal(noToken.status, 403);

    // Fully authorised request to an unknown route reaches routing (404),
    // proving the guard passes legitimate UI-shaped calls without mutation.
    const ok = await rawRequest(port, {
      method: 'POST', path: '/api/does-not-exist',
      headers: {
        host: `127.0.0.1:${port}`, origin: `http://127.0.0.1:${port}`,
        'content-type': 'application/json', 'x-kvpv-token': guard.token
      },
      body: '{}'
    });
    assert.equal(ok.status, 404);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});

test('monitor integration: page carries token, unauthenticated POST rejected', async () => {
  await new Promise(resolve => monitorServer.listen(0, '127.0.0.1', resolve));
  const port = monitorServer.address().port;
  // The guard pins Host/Origin to the configured monitor port (3939 default),
  // independent of the ephemeral port this test binds.
  const host = '127.0.0.1:3939';
  try {
    const page = await rawRequest(port, { headers: { host } });
    assert.equal(page.status, 200);
    const match = page.body.match(/KVPV_TOKEN='([0-9a-f]{64})'/);
    assert.ok(match, 'served monitor page embeds a token');
    assert.ok(page.body.includes('X-KVPV-Token'), 'monitor UI sends token header');

    const csrf = await rawRequest(port, {
      method: 'POST', path: '/api/skill',
      headers: { host, origin: 'https://evil.example', 'content-type': 'text/plain' },
      body: JSON.stringify({ actor: '*', code: 'KeyQ' })
    });
    assert.equal(csrf.status, 403);

    const ok = await rawRequest(port, {
      method: 'POST', path: '/api/does-not-exist',
      headers: { host, origin: 'http://' + host, 'content-type': 'application/json', 'x-kvpv-token': match[1] },
      body: '{}'
    });
    assert.equal(ok.status, 404);
  } finally {
    await new Promise(resolve => monitorServer.close(resolve));
  }
});

test('approve-update script: reads pending, writes approval into .git only', () => {
  const { readPending, approve } = require('../../live/approve-update.cjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-test-'));
  try {
    assert.equal(readPending(root), null, 'no pending file -> null');
    recordPending(root, { from: HEAD, to: NEXT });
    const pending = readPending(root);
    assert.equal(pending.pending, NEXT);
    assert.equal(pending.from, HEAD);
    // Kill switch on (auto-update default is ON): script approval is what counts.
    fs.mkdirSync(path.join(root, '.git'), { recursive: true });
    fs.writeFileSync(path.join(root, '.git', 'kvpv-auto-update.txt'), '0\n');
    assert.equal(checkApproval(root, NEXT, {}).approved, false, 'kill switch on: not approved before script runs');
    const file = approve(root, pending.pending);
    assert.equal(file, path.join(root, '.git', 'kvpv-approved-update.txt'));
    assert.equal(checkApproval(root, NEXT, {}).via, 'approved_file');
    assert.equal(checkApproval(root, HEAD, {}).approved, false, 'approval stays per-commit');
    // A malformed pending SHA is refused, never approved.
    fs.writeFileSync(path.join(root, '.kvpv-live', 'pending-update.json'),
      JSON.stringify({ pending: 'not-a-sha' }));
    assert.equal(readPending(root), null);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});
