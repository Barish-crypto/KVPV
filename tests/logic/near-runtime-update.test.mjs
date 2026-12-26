import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('near-runtime update cadence',()=>{
 assert.match(read('edge-addon/native/host.cjs'),/setInterval\(checkGit,10000\);setTimeout\(checkGit,2000\)/);
 assert.match(read('live/git-autoupdate.cjs'),/KVPV_UPDATE_FULL_TEST==='1'/);
 assert.match(read('edge-addon/background.js'),/sinceReload<10000/);
});
test('git-sync poller uses the same fast gate, not the full suite per SHA',()=>{
 const s=read('git-sync/auto-pull.cjs');
 // Both full-suite runs (pre-merge scratch + post-merge) are opt-in only;
 // an unconditional run held the shared update.lock for 10+ min per SHA and
 // quarantined pushed builds before they reached the tab (2026-12-26).
 assert.equal((s.match(/KVPV_UPDATE_FULL_TEST==='1'/g)||[]).length,2);
 assert.match(s,/readArtifact\(scratch\)/);
 assert.match(s,/KVPV_GIT_SYNC_MS\)\|\|10000/);
});
test('stale updater processes restart themselves after a merge',()=>{
 const s=read('git-sync/auto-pull.cjs');
 assert.match(s,/restartIfSelfChanged\(\)/);
 assert.match(s,/selfDigestAtStart/);
 // Host-side code is in the extension stamp: a stamp change reloads the
 // extension, drops the native port and respawns a fresh host process.
 const ops=read('live/ops-state.cjs');
 for(const f of ['edge-addon/native/host.cjs','live/git-autoupdate.cjs','live/update-approval.cjs'])
  assert.ok(ops.includes("'"+f+"'"),f+' must be in EXTENSION_FILES');
});
test('host updater ignores untracked files when gating on local edits',()=>{
 const s=read('live/git-autoupdate.cjs');
 assert.match(s,/--untracked-files=no/);
 assert.ok(!s.includes("['status','--porcelain']"),'bare porcelain counts untracked files as local edits');
});
test('quarantine is bounded cooldown, not permanent (live 09:01 build stuck)', async () => {
  const { createRequire } = await import('node:module');
  const { quarantineDecision, QUARANTINE_RETRY_MS, QUARANTINE_MAX_FAILURES } =
    createRequire(import.meta.url)('../../live/update-approval.cjs');
  const sha = 'a'.repeat(40), t0 = Date.parse('2026-12-26T02:01:00Z');
  const failed = n => ({ sha, reason: 'build: timeout', failures: n,
    at: new Date(t0).toISOString() });
  assert.equal(quarantineDecision({ remoteHead: sha, failed: failed(1), now: t0 + 30000 }).quarantined, true,
    'fresh failure still quarantined');
  const retry = quarantineDecision({ remoteHead: sha, failed: failed(1), now: t0 + QUARANTINE_RETRY_MS });
  assert.equal(retry.quarantined, false, 'transient gate failure retries after cooldown, no DUYET by hand');
  assert.equal(retry.retry, true);
  assert.equal(quarantineDecision({ remoteHead: sha, failed: failed(QUARANTINE_MAX_FAILURES), now: t0 + 86400000 }).quarantined, true,
    'genuinely broken SHA hard-stops after bounded attempts');
  assert.equal(quarantineDecision({ remoteHead: 'b'.repeat(40), failed: failed(5), now: t0 }).quarantined, false,
    'newer SHA never blocked');
});
test('scratch gate build uses warm cargo target, fetch bounded', () => {
  for (const f of ['live/git-autoupdate.cjs', 'git-sync/auto-pull.cjs'])
    assert.match(read(f), /KVPV_CARGO_TARGET_DIR:path\.join\(root,'rust-core','target'\)/, f);
  assert.match(read('build.cjs'), /KVPV_CARGO_TARGET_DIR/);
  assert.match(read('build.cjs'), /timeout:150000/, 'cargo spawn bounded');
  assert.match(read('live/git-autoupdate.cjs'), /fetch','--no-tags','origin','main'\],root,45000/);
  assert.match(read('live/update-approval.cjs'), /5 \* 60 \* 1000/, 'update.lock stale 5min with heartbeat');
});

test('update stuck >4min round: cargo skip, 60s cooldown, lock heartbeats, fast retry', async () => {
  const { createRequire } = await import('node:module');
  const { QUARANTINE_RETRY_MS } =
    createRequire(import.meta.url)('../../live/update-approval.cjs');
  assert.equal(QUARANTINE_RETRY_MS, 60000, 'single transient gate failure costs 60s, not 5min');
  const build = read('build.cjs');
  assert.match(build, /kvpv-rust-inputs\.sha256/, 'cargo skipped when rust inputs unchanged');
  assert.match(build, /rustStamp!==rustInputsHash/, 'rust change still runs cargo');
  assert.match(build, /5\*60\*1000/, 'build.lock orphaned/PID-reused steal after 5min');
  const approval = read('live/update-approval.cjs');
  assert.match(approval, /function touchUpdateLock/, 'update.lock heartbeat exported');
  assert.match(read('live/git-autoupdate.cjs'), /setInterval\(\(\)=>touchUpdateLock\(root\),30000\)/);
  assert.match(read('live/git-autoupdate.cjs'), /retryAt:quarantine\.retryAt/);
  const pull = read('git-sync/auto-pull.cjs');
  assert.match(pull, /holdingUpdateLock/, 'auto-pull heartbeats only its own lock');
  assert.match(pull, /10\*60\*1000/, 'instance pid lock stale by heartbeat mtime, not 24h age');
  const host = read('edge-addon/native/host.cjs');
  assert.match(host, /scheduleGitRetry\(3000\)/, 'busy lock retries in 3s, not next poll');
  assert.match(host, /r\.retryAt-Date\.now\(\)\+250/, 'quarantine retry scheduled at cooldown end');
  assert.match(read('live/verify.cjs'), /5\*60\*1000/, 'verify.lock stale 5min');
});
