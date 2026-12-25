import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('near-runtime update cadence',()=>{
 assert.match(read('edge-addon/native/host.cjs'),/setInterval\(checkGit,30000\);setTimeout\(checkGit,5000\)/);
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
 assert.match(s,/KVPV_GIT_SYNC_MS\)\|\|30000/);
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
