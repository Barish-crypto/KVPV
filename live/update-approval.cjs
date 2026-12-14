/* Shared safety gate for both GitHub updaters (native-host git-autoupdate and
 * git-sync/auto-pull). A fetched commit is only merged -- and its build.cjs only
 * executed -- after explicit local approval:
 *   1. KVPV_UPDATE_AUTO=1 in the environment (explicit opt-in to the old fully
 *      automatic behaviour, with its risk), or
 *   2. the commit SHA (full, or a >=12 char prefix) written by the user into
 *      .git/kvpv-approved-update.txt, or KVPV_APPROVED_UPDATE=<sha>.
 * The approval file lives inside .git/ on purpose: a file under the working
 * tree (even gitignored) could be planted by a merged commit to pre-approve
 * the attacker's next commit. Git never writes into .git/ on merge.
 * Approval is per-commit: approving one SHA never approves the next one.
 * While an update is waiting, .kvpv-live/pending-update.json records which
 * commit is pending so the user can see exactly what they would approve.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const EXPECTED_REMOTE = /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)Barish-crypto\/KVPV(?:\.git)?$/i;

function isExpectedRemote(url) {
  return EXPECTED_REMOTE.test(String(url || '').trim());
}

function shaMatches(approved, remoteHead) {
  const a = String(approved || '').trim().toLowerCase();
  const head = String(remoteHead || '').trim().toLowerCase();
  return /^[0-9a-f]{12,40}$/.test(a) && head.startsWith(a);
}

// Pure decision, separated from IO so it can be unit-tested.
function approvalDecision({ remoteHead, env = {}, approvedFileContent = '' }) {
  if (String(env.KVPV_UPDATE_AUTO || '') === '1') return { approved: true, via: 'env_auto_opt_in' };
  if (shaMatches(env.KVPV_APPROVED_UPDATE, remoteHead)) return { approved: true, via: 'env_approved_sha' };
  for (const line of String(approvedFileContent || '').split(/\r?\n/)) {
    if (shaMatches(line, remoteHead)) return { approved: true, via: 'approved_file' };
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

function checkApproval(root, remoteHead, env = process.env) {
  let content = '';
  try { content = fs.readFileSync(approvalFile(root), 'utf8'); } catch (_) {}
  return approvalDecision({ remoteHead, env, approvedFileContent: content });
}

function recordPending(root, { from, to }) {
  try {
    fs.mkdirSync(stateDir(root), { recursive: true });
    fs.writeFileSync(path.join(stateDir(root), 'pending-update.json'), JSON.stringify({
      at: new Date().toISOString(),
      from: String(from || ''),
      pending: String(to || ''),
      approve: 'Run DUYET_CAP_NHAT.bat (or: npm run approve-update) to approve this commit, or set KVPV_UPDATE_AUTO=1 to restore fully automatic updates.'
    }, null, 2) + '\n');
  } catch (_) {}
}

function clearPending(root) {
  try { fs.unlinkSync(path.join(stateDir(root), 'pending-update.json')); } catch (_) {}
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
      fs.writeFileSync(fd, String(process.pid));
      fs.closeSync(fd);
      return () => {
        try { if (fs.readFileSync(lock, 'utf8') === String(process.pid)) fs.unlinkSync(lock); } catch (_) {}
      };
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      let old = NaN;
      try { old = Number(fs.readFileSync(lock, 'utf8')); } catch (_) {}
      if (old === process.pid) return () => {};
      if (pidAlive(old)) return null;
      try { fs.unlinkSync(lock); } catch (_) { return null; }
    }
  }
  return null;
}

// Rollback after a failed verify is only safe when HEAD is still exactly the
// commit we merged and nothing but generated outputs changed since. Anything
// else means a human touched the tree in between: keep it and report.
function rollbackDecision({ before, merged, currentHead, blockingChanges }) {
  if (!before || !merged || currentHead !== merged) return { rollback: false, reason: 'head_moved' };
  if (Array.isArray(blockingChanges) && blockingChanges.length) return { rollback: false, reason: 'local_changes' };
  return { rollback: true, reason: 'verify_failed' };
}

module.exports = {
  isExpectedRemote,
  approvalDecision,
  checkApproval,
  approvalFile,
  recordPending,
  clearPending,
  acquireUpdateLock,
  rollbackDecision
};
