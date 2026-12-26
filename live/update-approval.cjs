/* Shared safety gate for both GitHub updaters (native-host git-autoupdate and
 * git-sync/auto-pull).
 *
 * AUTO-UPDATE IS ON BY DEFAULT (Abigail, 2026-12-20 19:45: fixes pushed to
 * GitHub overnight must apply live with no manual step -- no per-commit
 * approval, no git pull, no extension reload by hand). A fetched commit from
 * the pinned remote (Barish-crypto/KVPV, main, fast-forward only) is merged
 * automatically, but only after the scratch-worktree build + logic/security
 * tests pass; a post-merge verify failure rolls back and quarantines that
 * SHA, and local source edits always block the update.
 *
 * Kill switch (one-time, local only): write 0/off into
 * .git/kvpv-auto-update.txt (TAT_TU_CAP_NHAT.bat) or set
 * KVPV_UPDATE_AUTO=0. Then updates fall back to per-commit approval: the
 * commit SHA (full, or a >=12 char prefix) in .git/kvpv-approved-update.txt
 * (DUYET_CAP_NHAT.bat), or KVPV_APPROVED_UPDATE=<sha>. KVPV_UPDATE_AUTO=1
 * forces auto even with the kill-switch file present.
 * The switch/approval files live inside .git/ on purpose: a file under the
 * working tree (even gitignored) could be planted by a merged commit. Git
 * never writes into .git/ on merge.
 * While an update is waiting, .kvpv-live/pending-update.json records which
 * commit is pending so the user can see exactly what they would approve.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const EXPECTED_REMOTE = /^(?:https:\/\/github\.com(?::\d+)?\/|git:\/\/github\.com(?::\d+)?\/|git@github\.com:|ssh:\/\/git@github\.com(?::\d+)?\/)Barish-crypto\/KVPV(?:\.git)?\/?$/i;

function isExpectedRemote(url) {
  return EXPECTED_REMOTE.test(String(url || '').trim().replace(/^["'“”‘’]|["'“”‘’.;,]$/g, ''));
}

function shaMatches(approved, remoteHead) {
  const a = String(approved || '').trim().replace(/^["'“”‘’]|["'“”‘’.;,]$/g, '').toLowerCase();
  const head = String(remoteHead || '').trim().toLowerCase();
  return /^[0-9a-f]{12,40}$/.test(a) && head.startsWith(a);
}

// Pure decision, separated from IO so it can be unit-tested.
const APPROVAL_TTL_MS = 7 * 24 * 60 * 60 * 1000;
function approvalDecision({ remoteHead, env = {}, approvedFileContent = '', now = Date.now(), approvedFileMtimeMs = null, autoOptIn = false }) {
  if (String(env.KVPV_UPDATE_AUTO || '') === '1') return { approved: true, via: 'env_auto_opt_in' };
  // Default ON (Abigail 2026-12-20): readAutoOptIn() returns true unless the
  // kill-switch file .git/kvpv-auto-update.txt says 0/off
  // (TAT_TU_CAP_NHAT.bat). KVPV_UPDATE_AUTO=0 is the env kill switch; it
  // blocks only the automatic path, per-SHA approval below still works.
  // Unlike an env var, the running browser/host sees the file on the next
  // poll without a restart; like the approval file it lives in .git/ so a
  // merged commit cannot plant or remove it.
  if (autoOptIn === true && String(env.KVPV_UPDATE_AUTO || '') !== '0') return { approved: true, via: 'auto_opt_in_file' };
  if (shaMatches(env.KVPV_APPROVED_UPDATE, remoteHead)) return { approved: true, via: 'env_approved_sha' };
  for (const raw of String(approvedFileContent || '').replace(/[\0\uFFFD]/g, '').split(/\r?\n/)) {
    const line = raw.trim().replace(/^["'“”‘’]|["'“”‘’.;,]$/g, '');
    const at = line.indexOf('@');
    const sha = at >= 0 ? line.slice(0, at) : line;
    if (!shaMatches(sha, remoteHead)) continue;
    // Approvals expire: a SHA approved today must not auto-apply if it only
    // shows up at the remote head months later. Timestamped lines carry
    // their own time; legacy bare lines fall back to the file mtime.
    const stamp = at >= 0 ? Number(line.slice(at + 1)) : approvedFileMtimeMs;
    if (Number.isFinite(stamp) && stamp > 0 && (now - stamp > APPROVAL_TTL_MS || stamp - now > 3600000)) {
      return { approved: false, via: 'approval_expired' };
    }
    return { approved: true, via: 'approved_file' };
  }
  return { approved: false, via: 'pending' };
}

function stateDir(root) { return path.join(root, '.kvpv-live'); }

function approvalFile(root) {
  const dotGit = path.join(root, '.git');
  try {
    const stat = fs.statSync(dotGit);
    if (stat.isDirectory()) return path.join(dotGit, 'kvpv-approved-update.txt');
    // Linked worktree: .git is a file containing "gitdir: <path>".
    const match = fs.readFileSync(dotGit, 'utf8').match(/^gitdir:\s*(.+)$/m);
    if (match) return path.join(path.resolve(root, match[1].trim()), 'kvpv-approved-update.txt');
  } catch (_) {}
  return path.join(dotGit, 'kvpv-approved-update.txt');
}

function autoUpdateFile(root) {
  return path.join(path.dirname(approvalFile(root)), 'kvpv-auto-update.txt');
}

// Auto-update default ON: only an explicit local kill switch turns it off.
// Missing file (fresh clone, never ran a BAT) means ON, so a pushed fix
// applies overnight with zero manual steps once the poller/host is running.
function readAutoOptIn(root) {
  // Default ON since Abigail's 2026-12-20 evening order: new tested builds
  // apply without manual pull/reload. The file is now a kill switch —
  // TAT_TU_CAP_NHAT.bat writes 0/off; BAT_BAT writes 1. Missing file = ON.
  // It lives in .git/ so a merged commit cannot plant or flip it.
  try {
    const first = fs.readFileSync(autoUpdateFile(root), 'utf8').replace(/^\uFEFF/, '').replace(/[\0\uFFFD]/g, '').trim().split(/\s+/)[0].replace(/^["'“”‘’]|["'“”‘’.;,]$/g, '').toLowerCase();
    return !['0','off','no','false','disabled','tat'].includes(first);
  } catch (_) { return true; }
}

function checkApproval(root, remoteHead, env = process.env) {
  let content = '', mtimeMs = null;
  try {
    const file = approvalFile(root);
    content = fs.readFileSync(file, 'utf8');
    mtimeMs = fs.statSync(file).mtimeMs;
  } catch (_) {}
  return approvalDecision({ remoteHead, env, approvedFileContent: content, approvedFileMtimeMs: mtimeMs, autoOptIn: readAutoOptIn(root) });
}

function writeJsonAtomic(file, value) {
  fs.writeFileSync(file + '.tmp', JSON.stringify(value, null, 2) + '\n');
  fs.renameSync(file + '.tmp', file);
}

function recordPending(root, { from, to }) {
  try {
    fs.mkdirSync(stateDir(root), { recursive: true });
    writeJsonAtomic(path.join(stateDir(root), 'pending-update.json'), {
      at: new Date().toISOString(),
      from: String(from || ''),
      pending: String(to || ''),
      approve: 'Auto-update is ON by default; this commit is pending only because the local kill switch is set. Run BAT_BAT_TU_CAP_NHAT.bat to re-enable auto-update, or DUYET_CAP_NHAT.bat to approve just this commit.'
    });
    return true;
  } catch (_) { return false; }
}

function clearPending(root) {
  try { fs.unlinkSync(path.join(stateDir(root), 'pending-update.json')); } catch (_) {}
}

// --- Quarantine for a bad approved SHA -------------------------------------
// If an approved commit fails build/verify, retrying it every poll (60 s
// git-sync / 5 min host) loops forever: merge, fail, rollback, repeat. The
// failure is recorded here and the approval is consumed, so the same SHA is
// never retried until the user explicitly re-approves it with
// DUYET_CAP_NHAT.bat (approve() clears the quarantine). A newer commit (a
// different SHA) is never blocked by an older failure.
function failedFile(root) { return path.join(stateDir(root), 'failed-update.json'); }

function readFailedUpdate(root) {
  try {
    const data = JSON.parse(fs.readFileSync(failedFile(root), 'utf8').replace(/^\uFEFF/, ''));
    const sha = String(data.sha || '').trim().toLowerCase();
    if (!/^[0-9a-f]{40}$/.test(sha)) return null;
    return {
      sha,
      reason: String(data.reason || '').slice(0, 500),
      at: String(data.at || ''),
      failures: Number.isSafeInteger(data.failures) && data.failures > 0 ? data.failures : 1
    };
  } catch (_) { return null; }
}

function recordFailedUpdate(root, { sha, reason }) {
  const clean = String(sha || '').trim().toLowerCase();
  if (!/^[0-9a-f]{40}$/.test(clean)) return null;
  const previous = readFailedUpdate(root);
  const record = {
    sha: clean,
    reason: String(reason || 'verify_failed').slice(0, 500),
    at: new Date().toISOString(),
    failures: previous && previous.sha === clean ? previous.failures + 1 : 1,
    retry: 'Retried automatically after the 60s quarantine cooldown (bounded attempts); DUYET_CAP_NHAT.bat re-approves explicitly.'
  };
  try {
    fs.mkdirSync(stateDir(root), { recursive: true });
    writeJsonAtomic(failedFile(root), record);
    record.persisted = true;
  } catch (_) { record.persisted = false; }
  return record;
}

function clearFailedUpdate(root) {
  try { fs.unlinkSync(failedFile(root)); } catch (_) {}
}

// Pure decision, separated from IO so it can be unit-tested.
// Live 2026-12-26 09:01-09:17: build 1278426e120c pushed, tab stayed
// on c14233fe5f3f 16+ min, Ai 10103 stuck. A single transient gate
// failure (scratch cargo cold-compile timeout / build lock / network)
// quarantined that SHA forever: no retry until DUYET_CAP_NHAT.bat by
// hand, exactly the manual step Abigail banned. Quarantine is now a
// bounded cooldown: retry after 60 s, hard-stop only after 5 failed
// attempts of the same SHA (a genuinely broken build still stops;
// pre-merge gate failures never merged, post-merge failures rolled
// back, so a bounded retry cannot leave broken code as HEAD). The
// first cooldown was 5 min; live 2026-12-26 09:48 build
// 0a874ebb609a was still not in the tab at 09:52, so a single
// transient gate failure must not cost 5 minutes of near-runtime.
const QUARANTINE_RETRY_MS = 60 * 1000;
const QUARANTINE_MAX_FAILURES = 5;
function quarantineDecision({ remoteHead, failed, now = Date.now() }) {
  if (failed && shaMatches(failed.sha, remoteHead)) {
    const failedAt = Date.parse(failed.at || '');
    const age = Number.isFinite(failedAt) ? now - failedAt : Infinity;
    if (failed.failures < QUARANTINE_MAX_FAILURES && age >= QUARANTINE_RETRY_MS) {
      return { quarantined: false, retry: true, sha: failed.sha,
        reason: failed.reason, failures: failed.failures };
    }
    return { quarantined: true, sha: failed.sha, reason: failed.reason,
      failures: failed.failures,
      retryAt: failed.failures < QUARANTINE_MAX_FAILURES && Number.isFinite(failedAt)
        ? failedAt + QUARANTINE_RETRY_MS : null };
  }
  return { quarantined: false };
}

function checkQuarantine(root, remoteHead, now = Date.now()) {
  return quarantineDecision({ remoteHead, failed: readFailedUpdate(root), now });
}

// Remove the approval for one SHA (after success or failure) so approval is
// truly per-commit and a failed SHA cannot ride its old approval again.
// Other lines (none are expected) are preserved.
function consumeApproval(root, sha) {
  const file = approvalFile(root);
  let content = '';
  try { content = fs.readFileSync(file, 'utf8'); } catch (_) { return; }
  const kept = content.split(/\r?\n/).filter((line) => line.trim() && !shaMatches(line.trim().split('@')[0], sha));
  try {
    if (kept.length) { fs.writeFileSync(file + '.tmp', kept.join('\n') + '\n'); fs.renameSync(file + '.tmp', file); }
    else fs.unlinkSync(file);
  } catch (_) {}
}

// One snapshot of sync visibility for host/popup/dashboard: what is pending
// approval, what failed/quarantined. Disk build vs tab build is layered on
// by the caller (MANIFEST vs extension report).
function readSyncState(root) {
  let pending = null;
  try {
    const data = JSON.parse(fs.readFileSync(path.join(stateDir(root), 'pending-update.json'), 'utf8').replace(/^\uFEFF/, ''));
    const sha = String(data.pending || '').trim().toLowerCase();
    if (/^[0-9a-f]{40}$/.test(sha)) pending = { sha, from: String(data.from || ''), at: String(data.at || '') };
  } catch (_) {}
  return { pending, failed: readFailedUpdate(root) };
}

// One lock shared by both updaters so the native-host updater and the
// git-sync poller can never fetch/merge/build at the same time.
function pidAlive(pid) {
  if (!Number.isSafeInteger(pid) || pid < 1) return false;
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; }
}

function acquireUpdateLock(root) {
  const dir = stateDir(root);
  fs.mkdirSync(dir, { recursive: true });
  const lock = path.join(dir, 'update.lock');
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const fd = fs.openSync(lock, 'wx');
      const mine = process.pid + '@' + Date.now();
      fs.writeFileSync(fd, mine);
      fs.closeSync(fd);
      return () => {
        try { if (fs.readFileSync(lock, 'utf8') === mine) fs.unlinkSync(lock); } catch (_) {}
      };
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      let old = NaN, startedAt = 0;
      try {
        const parts = fs.readFileSync(lock, 'utf8').trim().split('@');
        old = Number(parts[0]); startedAt = Number(parts[1]) || 0;
      } catch (_) {}
      if (old === process.pid) return () => {};
      // Holders heartbeat the lock mtime (touchUpdateLock: host every
      // 30 s, auto-pull at every stage), and the longest single
      // blocking step is the 180 s gate build, so a lock untouched
      // for 5 min is orphaned (killed holder or reused PID -- Windows
      // reuses PIDs fast, so pidAlive alone kept a dead holder
      // 'alive' for the old 30 min, then 10 min, stale window; live
      // 2026-12-26 builds stuck 16+ min and again >4 min).
      let mtimeMs = 0;
      try { mtimeMs = fs.statSync(lock).mtimeMs; } catch (_) {}
      const touchedAt = Math.max(startedAt, mtimeMs);
      const stale = touchedAt > 0 && (Date.now() - touchedAt > 5 * 60 * 1000 || touchedAt - Date.now() > 5 * 60 * 1000);
      if (pidAlive(old) && !stale) return null;
      try { fs.unlinkSync(lock); } catch (_) { return null; }
    }
  }
  return null;
}

// Heartbeat for the shared update lock: only the holder may call this
// (touching another updater's lock would keep a dead lock alive).
function touchUpdateLock(root) {
  try {
    const now = new Date();
    fs.utimesSync(path.join(stateDir(root), 'update.lock'), now, now);
  } catch (_) {}
}

// Rollback after a failed verify is only safe when HEAD is still exactly the
// commit we merged and nothing but generated outputs changed since. Anything
// else means a human touched the tree in between: keep it and report.
function rollbackDecision({ before, merged, currentHead, blockingChanges }) {
  if (!before || !merged || currentHead !== merged) return { rollback: false, reason: 'head_moved' };
  if (Array.isArray(blockingChanges) && blockingChanges.length) return { rollback: false, reason: 'local_changes' };
  return { rollback: true, reason: 'verify_failed' };
}

module.exports = { APPROVAL_TTL_MS, QUARANTINE_RETRY_MS, QUARANTINE_MAX_FAILURES,
  isExpectedRemote,
  approvalDecision,
  checkApproval,
  approvalFile,
  autoUpdateFile,
  readAutoOptIn,
  recordPending,
  clearPending,
  readFailedUpdate,
  recordFailedUpdate,
  clearFailedUpdate,
  quarantineDecision,
  checkQuarantine,
  consumeApproval,
  readSyncState,
  acquireUpdateLock,
  touchUpdateLock,
  rollbackDecision
};
