'use strict';
/* Lane 13 ops: pure decisions shared by the native host and pin tests.
 * The extension background script mirrors the small decisions inline (it
 * cannot require()), keep the two in sync when changing semantics. */
const crypto = require('node:crypto');

/* Files whose change means the running extension code is stale. core.js is
 * generated from live/core.cjs by build, but on the user machine it is the
 * file the extension actually loads, so it belongs in the stamp. */
const EXTENSION_FILES = [
  'edge-addon/background.js',
  'edge-addon/core.js',
  'edge-addon/input-click.js',
  'edge-addon/popup.html',
  'edge-addon/popup.css',
  'edge-addon/popup.js',
  'edge-addon/manifest.json'
];

function extensionStampFromContents(entries) {
  const hash = crypto.createHash('sha256');
  for (const entry of entries || []) {
    hash.update(String(entry?.name || ''));
    hash.update('\0');
    hash.update(String(entry?.content || ''));
    hash.update('\0');
  }
  return hash.digest('hex').slice(0, 16);
}

/* adopt: first sight of a stamp (fresh install / storage cleared) only
 * records it — reloading then would loop on every host reconnect.
 * wait: a FULL transfer or tab sync is in flight; reload after it settles.
 * reload: disk code differs from the stamp this extension last adopted. */
function extensionReloadDecision({ stamp, storedStamp, busy }) {
  const next = String(stamp || '');
  if (!next) return { action: 'skip', reason: 'no_stamp' };
  const stored = String(storedStamp || '');
  if (!stored) return { action: 'adopt', reason: 'first_stamp' };
  if (stored === next) return { action: 'skip', reason: 'same_stamp' };
  if (busy) return { action: 'wait', reason: 'sync_in_flight' };
  return { action: 'reload', reason: 'extension_code_changed' };
}

function isGameUrl(url) {
  try {
    const u = new URL(String(url || ''));
    return u.protocol === 'https:' && u.hostname === 'play.choingay.vn' && /^\/1046(?:\/|$)/.test(u.pathname);
  } catch (_) { return false; }
}

/* The game client calls the browser's bare alert() on WebGL context loss,
 * blocking the main thread until a human clicks OK. It has no confirm()/
 * prompt() call sites; spend confirmations are in-game Laya panels, never
 * JS dialogs. Auto-close only alert dialogs on the game tab. */
function dialogDecision({ type, url }) {
  if (type !== 'alert') return { accept: false, reason: 'not_alert' };
  if (!isGameUrl(url)) return { accept: false, reason: 'not_game_tab' };
  return { accept: true, reason: 'game_alert' };
}

/* Stall reloads: 60s cooldown AND at most 3 per 10 minutes per tab, the
 * same budget core.cjs uses for build reloads. Cooldown alone reloaded a
 * wedged tab forever. */
function stallReloadDecision(history, now = Date.now()) {
  const recent = (Array.isArray(history) ? history : []).filter(t => Number.isFinite(t) && now - t < 600000);
  const last = recent.length ? Math.max(...recent) : 0;
  if (last && now - last < 60000) return { allowed: false, reason: 'cooldown', retryAfterMs: 60000 - (now - last) };
  if (recent.length >= 3) return { allowed: false, reason: 'budget', retryAfterMs: 600000 - (now - Math.min(...recent)) };
  return { allowed: true, reason: 'ok', retryAfterMs: 0 };
}

function shortSha(value) {
  const sha = String(value?.sha || value || '').trim().toLowerCase();
  return /^[0-9a-f]{12,40}$/.test(sha) ? sha.slice(0, 12) : '';
}

/* One bounded snapshot for .kvpv-live/ops-status.json: dashboard/popup read
 * this instead of guessing from MANIFEST + pending files separately. */
function buildOpsStatus({ at, diskBuild, commit, pending, failed, autoOptIn, extensionStamp, lastGitCheck, hostPid }) {
  return {
    at: Number.isFinite(at) ? at : Date.now(),
    diskBuild: String(diskBuild || '').slice(0, 32),
    commit: String(commit || '').slice(0, 40),
    pending: pending ? { sha: shortSha(pending), at: String(pending.at || '') } : null,
    failed: failed ? {
      sha: shortSha(failed),
      reason: String(failed.reason || '').slice(0, 300),
      failures: Number.isSafeInteger(failed.failures) && failed.failures > 0 ? failed.failures : 1,
      at: String(failed.at || '')
    } : null,
    autoOptIn: autoOptIn === true,
    extensionStamp: String(extensionStamp || '').slice(0, 32),
    lastGitCheck: lastGitCheck && typeof lastGitCheck === 'object'
      ? { status: String(lastGitCheck.status || '').slice(0, 40), at: Number.isFinite(lastGitCheck.at) ? lastGitCheck.at : null }
      : null,
    hostPid: Number.isSafeInteger(hostPid) && hostPid > 0 ? hostPid : null
  };
}

/* Attached game tab with no recognized actor for 10 minutes is stuck
 * (login/session/loading), not merely slow. Reload within the same
 * 3-per-10-minutes budget; character-select also lands back on select,
 * and the budget stops the loop. Background mirrors this inline. */
function actorWatchdogDecision({ lastActorAt, now = Date.now(), history }) {
  if (!Number.isFinite(lastActorAt) || lastActorAt <= 0) return { action: 'wait', reason: 'no_baseline' };
  if (now - lastActorAt < 600000) return { action: 'wait', reason: 'within_grace' };
  const budget = stallReloadDecision(history, now);
  if (!budget.allowed) return { action: 'wait', reason: 'budget_' + budget.reason, retryAfterMs: budget.retryAfterMs };
  return { action: 'reload', reason: 'no_actor_10m' };
}

/* Health of .kvpv-live/ops-status.json for doctor/dashboard: a launcher
 * spawn error or a stale snapshot means the host is not really running. */
function opsStatusHealth(status, now = Date.now()) {
  if (!status || typeof status !== 'object') return { ok: false, reason: 'missing' };
  if (status.spawnError) return { ok: false, reason: 'spawn_error:' + String(status.spawnError).slice(0, 80) };
  if (!Number.isFinite(status.at) || now - status.at > 600000) return { ok: false, reason: 'stale' };
  return { ok: true, reason: status.autoOptIn === true ? 'auto_opt_in' : 'manual_pull' };
}

/* Maintenance lock pauses updaters during a merge. An orphaned lock
 * (holder killed) must not pause forever: older than 30 minutes it is
 * removed. Unknown mtime stays respected (fail closed). */
function maintenanceLockDecision({ mtimeMs, now = Date.now() }) {
  if (!Number.isFinite(mtimeMs) || mtimeMs <= 0) return { action: 'respect', reason: 'unknown_mtime' };
  if (now - mtimeMs > 30 * 60000) return { action: 'remove_stale', reason: 'older_than_30m' };
  return { action: 'respect', reason: 'fresh' };
}

module.exports = {
  EXTENSION_FILES,
  extensionStampFromContents,
  extensionReloadDecision,
  dialogDecision,
  stallReloadDecision,
  actorWatchdogDecision,
  opsStatusHealth,
  maintenanceLockDecision,
  buildOpsStatus
};
