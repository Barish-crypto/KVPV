'use strict';
/* Lane 13 ops: pure decisions shared by the native host and pin tests.
 * The extension background script mirrors the small decisions inline (it
 * cannot require()), keep the two in sync when changing semantics. */
const crypto = require('node:crypto');

/* Files whose change means the running extension code is stale. core.js is
 * generated from live/core.cjs by build, but on the user machine it is the
 * file the extension actually loads, so it belongs in the stamp.
 * Native-host code belongs here too (2026-12-26): the host process caches
 * host.cjs/git-autoupdate.cjs/etc. in require() for its whole lifetime, so a
 * merged host-side fix never took effect until a manual extension reload.
 * A stamp change reloads the extension, the native port drops, the old host
 * exits on stdin end, and the reconnected background spawns a fresh host
 * running the new code. */
const EXTENSION_FILES = [
  'edge-addon/background.js',
  'edge-addon/core.js',
  'edge-addon/input-click.js',
  'edge-addon/console-bridge.js',
  'edge-addon/chii-relay.js',
  'edge-addon/popup.html',
  'edge-addon/popup.css',
  'edge-addon/popup.js',
  'edge-addon/manifest.json',
  'edge-addon/native/host.cjs',
  'edge-addon/native/protocol.cjs',
  'live/git-autoupdate.cjs',
  'live/update-approval.cjs',
  'live/ops-state.cjs',
  'live/project.cjs',
  'live/runtime-bundles.cjs',
  'live/module-dashboard.cjs',
  'live/desktop-controls.cjs',
  'live/console-log.cjs'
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
function extensionReloadDecision({ stamp, storedStamp, busy, busySince, lastReloadAt, now = Date.now() }) {
  const next = String(stamp || '').trim().toLowerCase();
  if (!/^[0-9a-f]{16}$/.test(next)) return { action: 'skip', reason: 'no_stamp' };
  const stored = String(storedStamp || '').trim().toLowerCase();
  if (!/^[0-9a-f]{16}$/.test(stored)) return { action: 'adopt', reason: 'first_stamp' };
  if (stored === next) return { action: 'skip', reason: 'same_stamp' };
  if (Number.isFinite(lastReloadAt) && now - lastReloadAt >= 0 && now - lastReloadAt < 60000) {
    return { action: 'wait', reason: 'reload_cooldown' };
  }
  if (busy && !(Number.isFinite(busySince) && (now - busySince > 600000 || busySince - now > 60000))) {
    return { action: 'wait', reason: 'sync_in_flight' };
  }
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
  const recent = (Array.isArray(history) ? history : []).filter(t => Number.isFinite(t) && t <= now && now - t < 600000);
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
function sanitizeMsHistory(rows, now = Date.now()) {
  if (!Array.isArray(rows)) return [];
  const seen = new Set(); const out = [];
  for (const r of rows) {
    if (!r || !Number.isFinite(r.recoveryMs) || r.recoveryMs < 0 || r.recoveryMs > 1800000) continue;
    if (Number.isFinite(r.at) && r.at - now > 300000) continue;
    const row = { recoveryMs: Math.round(r.recoveryMs), at: Number.isFinite(r.at) && r.at >= 0 ? r.at : null };
    const key = row.recoveryMs + '@' + row.at;
    if (seen.has(key)) continue;
    seen.add(key); out.push(row);
  }
  return out.slice(-10);
}
function buildOpsStatus({ at, diskBuild, commit, pending, failed, autoOptIn, extensionStamp, lastGitCheck, hostPid, recoveryHistory, updateCycleMs, updateCycleHistory, hostBootMs, hostBootHistory, planner, plannerHistory }) {
  return {
    at: Number.isFinite(at) && at >= 0 && at < 1e14 ? at : Date.now(),
    diskBuild: /^[0-9a-f]{12}$/i.test(String(diskBuild || '')) ? String(diskBuild).toLowerCase() : '',
    commit: /^[0-9a-f]{7,40}$/i.test(String(commit || '')) ? String(commit).toLowerCase() : '',
    pending: pending ? { sha: shortSha(pending), at: String(pending.at || '').slice(0, 40) } : null,
    failed: failed ? {
      sha: shortSha(failed),
      reason: String(failed.reason || '').replace(/[\r\n]+/g, ' ').slice(0, 300),
      failures: Number.isSafeInteger(failed.failures) && failed.failures > 0 ? Math.min(failed.failures, 1000) : 1,
      at: String(failed.at || '').slice(0, 40)
    } : null,
    autoOptIn: autoOptIn === true,
    extensionStamp: /^[0-9a-f]{16}$/i.test(String(extensionStamp || '')) ? String(extensionStamp).toLowerCase() : '',
    lastGitCheck: lastGitCheck && typeof lastGitCheck === 'object'
      ? { status: /^[a-z_]{2,40}$/.test(String(lastGitCheck.status || '')) ? String(lastGitCheck.status) : '', at: Number.isFinite(lastGitCheck.at) && lastGitCheck.at - (Number.isFinite(at) ? at : Date.now()) <= 300000 ? lastGitCheck.at : null }
      : null,
    hostPid: Number.isSafeInteger(hostPid) && hostPid > 0 && hostPid <= 4194304 ? hostPid : null,
    recoveryHistory: sanitizeMsHistory(recoveryHistory, Number.isFinite(at) ? at : Date.now()),
    updateCycleMs: Number.isFinite(updateCycleMs) && updateCycleMs >= 0 && updateCycleMs <= 1800000 ? Math.round(updateCycleMs) : null,
    updateCycleHistory: sanitizeMsHistory(updateCycleHistory, Number.isFinite(at) ? at : Date.now()),
    hostBootMs: Number.isFinite(hostBootMs) && hostBootMs >= 0 && hostBootMs <= 600000 ? Math.round(hostBootMs) : null,
    hostBootHistory: sanitizeMsHistory(hostBootHistory, Number.isFinite(at) ? at : Date.now()),
    planner: planner && typeof planner === 'object' ? {
      actor: /^[1-9]\d{4,24}$/.test(String(planner.actor || '')) ? String(planner.actor) : null,
      at: Number.isFinite(planner.at) && planner.at - (Number.isFinite(at) ? at : Date.now()) <= 300000 ? planner.at : null,
      effectiveSamples: Number.isSafeInteger(planner.effectiveSamples) && planner.effectiveSamples >= 0 ? Math.min(planner.effectiveSamples, 1000000) : 0,
      maeSamples: Number.isSafeInteger(planner.maeSamples) && planner.maeSamples >= 0 ? Math.min(planner.maeSamples, 1000000) : 0,
      maeMinutes: Number.isFinite(planner.maeMinutes) && planner.maeMinutes >= 0 ? Math.min(planner.maeMinutes, 10080) : null,
      evDelta: Number.isFinite(planner.evDelta) ? Math.max(-1e6, Math.min(1e6, planner.evDelta)) : null
    } : null,
    plannerHistory: (() => {
      if (!Array.isArray(plannerHistory)) return [];
      const nowMs = Number.isFinite(at) ? at : Date.now();
      const seen = new Set(); const out = [];
      for (const r of plannerHistory) {
        if (!r || !Number.isFinite(r.at) || r.at < 0 || r.at - nowMs > 300000) continue;
        const row = { at: r.at, enable: r.enable === true };
        const key = row.at + ':' + row.enable;
        if (seen.has(key)) continue;
        seen.add(key); out.push(row);
      }
      return out.slice(-20);
    })()
  };
}

function appendPlannerHistory(history, entry) {
  const rows = (Array.isArray(history) ? history : [])
    .filter(r => r && Number.isFinite(r.at) && r.at >= 0);
  if (entry && Number.isFinite(entry.at) && entry.at >= 0) {
    const next = { at: entry.at, enable: entry.enable === true };
    if (!rows.some(r => r.at === next.at && r.enable === next.enable)) rows.push(next);
  }
  return rows.slice(-20);
}

/* Attached game tab with no recognized actor for 10 minutes is stuck
 * (login/session/loading), not merely slow. Reload within the same
 * 3-per-10-minutes budget; character-select also lands back on select,
 * and the budget stops the loop. Background mirrors this inline. */
function actorWatchdogDecision({ lastActorAt, now = Date.now(), history }) {
  if (!Number.isFinite(lastActorAt) || lastActorAt <= 0) return { action: 'wait', reason: 'no_baseline' };
  if (lastActorAt <= now && now - lastActorAt < 600000) return { action: 'wait', reason: 'within_grace' };
  const budget = stallReloadDecision(history, now);
  if (!budget.allowed) return { action: 'wait', reason: 'budget_' + budget.reason, retryAfterMs: budget.retryAfterMs };
  return { action: 'reload', reason: 'no_actor_10m' };
}

/* Health of .kvpv-live/ops-status.json for doctor/dashboard: a launcher
 * spawn error or a stale snapshot means the host is not really running. */
function opsStatusHealth(status, now = Date.now()) {
  if (!status || typeof status !== 'object') return { ok: false, reason: 'missing' };
  if (status.spawnError) return { ok: false, reason: 'spawn_error:' + String(status.spawnError).slice(0, 80) };
  if (!Number.isFinite(status.at) || now - status.at > 600000 || status.at - now > 300000) return { ok: false, reason: 'stale' };
  return { ok: true, reason: status.autoOptIn === true ? 'auto_opt_in' : 'manual_pull' };
}

/* Maintenance lock pauses updaters during a merge. An orphaned lock
 * (holder killed) must not pause forever: older than 30 minutes it is
 * removed. Unknown mtime stays respected (fail closed). */
function maintenanceLockDecision({ mtimeMs, now = Date.now() }) {
  if (!Number.isFinite(mtimeMs) || mtimeMs <= 0) return { action: 'respect', reason: 'unknown_mtime' };
  if (now - mtimeMs > 30 * 60000 || mtimeMs - now > 30 * 60000) return { action: 'remove_stale', reason: 'older_than_30m' };
  return { action: 'respect', reason: 'fresh' };
}

/* End-to-end recovery measurement: stamp seen -> extension reload ->
 * desired tabs restored -> actor recognized again. Monotonic stamps only;
 * a partial or out-of-order timeline is reported incomplete, never faked. */
function recoveryTimeline({ stampAt, reloadAt, restoredAt, actorAt } = {}) {
  const stamps = [stampAt, reloadAt, restoredAt, actorAt];
  const complete = stamps.every(v => Number.isFinite(v) && v > 0)
    && stampAt <= reloadAt && reloadAt <= restoredAt && restoredAt <= actorAt && actorAt - stampAt <= 600000;
  if (!complete) return { complete: false, totalMs: null, stages: null, slowest: null };
  const stages = {
    reloadWaitMs: reloadAt - stampAt,
    restoreMs: restoredAt - reloadAt,
    actorMs: actorAt - restoredAt
  };
  const slowest = Object.entries(stages).sort((a, b) => b[1] - a[1])[0][0];
  return { complete: true, totalMs: actorAt - stampAt, stages, slowest };
}

/* Popup-facing recovery verdict: silent when never measured, ok up to
 * 120s (FULL inject + actor load), warn beyond so a slow recovery is
 * visible instead of folklore. */
function recoveryHealth(recovery) {
  const ms = recovery && Number.isFinite(recovery.recoveryMs) ? recovery.recoveryMs : null;
  if (ms === null || ms < 0 || ms > 600000) return { level: 'none', label: '' };
  const seconds = Math.round(ms / 1000);
  if (ms > 120000) return { level: 'warn', label: 'Hồi phục lần gần nhất chậm: ' + seconds + 's (ngưỡng 120s)' };
  return { level: 'ok', label: 'Hồi phục lần gần nhất: ' + seconds + 's' };
}

/* Last-10 recovery history: one slow recovery is anecdote, p50/max over
 * ten is a trend doctor/popup can warn on. */
function appendRecoveryHistory(history, entry, maxMs = 600000) {
  const list = Array.isArray(history) ? history.filter(r => r && Number.isFinite(r.recoveryMs) && r.recoveryMs >= 0) : [];
  if (!entry || !Number.isFinite(entry.recoveryMs) || entry.recoveryMs < 0 || entry.recoveryMs > maxMs) return list.slice(-10);
  const next = { recoveryMs: Math.round(entry.recoveryMs), at: Number.isFinite(entry.at) && entry.at >= 0 ? entry.at : Date.now() };
  if (list.some(r => r.recoveryMs === next.recoveryMs && r.at === next.at)) return list.slice(-10);
  return [...list, next].slice(-10);
}
function recoveryStats(history) {
  const values = (Array.isArray(history) ? history : [])
    .map(r => r && r.recoveryMs).filter(v => Number.isFinite(v) && v >= 0 && v <= 600000).sort((a, b) => a - b);
  if (!values.length) return { count: 0, p50Ms: null, maxMs: null };
  return { count: values.length, p50Ms: values[Math.floor((values.length - 1) / 2)], maxMs: values[values.length - 1] };
}

/* Is our unpacked extension actually loaded in a Chrome profile?
 * Secure Preferences (read-only) lists extensions.settings.<id>.path;
 * state 1 = enabled. Path compare is slash/case-insensitive. */
function normalizeWinPath(p) {
  return String(p || '').replace(/\\/g, '/').replace(/\/{2,}/g, '/').replace(/\/+$/, '').toLowerCase();
}
function findUnpackedExtension(prefs, expectedPath) {
  const settings = prefs && prefs.extensions && prefs.extensions.settings;
  if (!settings || typeof settings !== 'object') return { found: false, enabled: false, id: null };
  const want = normalizeWinPath(expectedPath);
  for (const [id, entry] of Object.entries(settings)) {
    if (!entry || typeof entry !== 'object') continue;
    if (normalizeWinPath(entry.path) === want) {
      return { found: true, enabled: entry.state === 1, id: String(id).slice(0, 32) };
    }
  }
  return { found: false, enabled: false, id: null };
}

/* Chrome extension ID from manifest "key": SHA-256 of the DER public key,
 * first 16 bytes, each nibble mapped 0-15 -> a-p. Same algorithm
 * install.ps1 uses for allowed_origins; doctor compares it against the
 * ID actually present in a profile's Secure Preferences. */
function extensionIdFromKey(key) {
  if (typeof key !== 'string' || !/^[A-Za-z0-9+/=\s]+$/.test(key)) return null;
  let der;
  try { der = Buffer.from(key, 'base64'); } catch (_) { return null; }
  if (!der.length) return null;
  const hash = require('node:crypto').createHash('sha256').update(der).digest();
  let id = '';
  for (let i = 0; i < 16; i++) id += String.fromCharCode(97 + (hash[i] >> 4), 97 + (hash[i] & 15));
  return id;
}

/* Recovery trend: p50 of the recent half vs the older half of history.
 * Warn only when recent is both >1.5x older and over 60s, so fast noise
 * does not cry wolf. Needs at least 4 samples. */
function recoveryTrend(history, { minWarnMs = 60000, now = Date.now() } = {}) {
  const values = (Array.isArray(history) ? history : [])
    .filter(r => r && Number.isFinite(r.recoveryMs) && r.recoveryMs >= 0 && r.recoveryMs <= 1800000
      && !(Number.isFinite(r.at) && r.at - now > 300000))
    .sort((a, b) => (a.at || 0) - (b.at || 0))
    .map(r => r.recoveryMs);
  if (values.length < 4) return { level: 'insufficient', olderP50Ms: null, recentP50Ms: null };
  const half = Math.floor(values.length / 2);
  const olderP50Ms = recoveryStats(values.slice(0, half).map(ms => ({ recoveryMs: ms }))).p50Ms;
  const recentP50Ms = recoveryStats(values.slice(half).map(ms => ({ recoveryMs: ms }))).p50Ms;
  const warn = recentP50Ms > olderP50Ms * 1.5 && recentP50Ms > minWarnMs;
  return { level: warn ? 'warn' : 'stable', olderP50Ms, recentP50Ms };
}

/* Repair only allowed_origins in the native host manifest; name/path/type
 * are install-owned and preserved. Returns changed=false when already
 * correct or input is unusable. */
function repairHostManifest(manifest, extensionId, expectedExePath) {
  if (!manifest || typeof manifest !== 'object' || !/^[a-p]{32}$/.test(String(extensionId || ''))) {
    return { changed: false, manifest };
  }
  const want = ['chrome-extension://' + extensionId + '/'];
  const current = Array.isArray(manifest.allowed_origins) ? manifest.allowed_origins : [];
  const originsOk = current.length === 1 && current[0] === want[0];
  // Repo moved directory: manifest path points at a dead exe and Chrome
  // cannot start the host at all. Repair to the exe beside this host.
  const pathOk = !expectedExePath || normalizeWinPath(manifest.path) === normalizeWinPath(expectedExePath);
  if (originsOk && pathOk) return { changed: false, manifest };
  const next = { ...manifest, allowed_origins: want };
  if (!pathOk) next.path = String(expectedExePath);
  return { changed: true, manifest: next };
}

/* Generic last-10 millisecond history (update cycles reuse the recovery
 * shape so one stats/trend implementation serves both). */
function appendMsHistory(history, ms, at = Date.now(), maxMs = 600000) {
  return appendRecoveryHistory(history, { recoveryMs: ms, at }, maxMs);
}

/* Native-host registry value must point at this repo's host-manifest.
 * Repo moved -> Chrome cannot find the host. Repair only our own HKCU
 * key; unknown expected path skips (fail closed). */
function registryRepairDecision({ currentValue, expectedPath }) {
  if (!expectedPath) return { action: 'skip', reason: 'no_expected_path' };
  if (normalizeWinPath(currentValue) === normalizeWinPath(expectedPath)) return { action: 'ok', reason: 'matches' };
  return { action: 'repair', reason: currentValue ? 'path_mismatch' : 'missing' };
}

/* node-path.txt validation mirroring Launcher.cs: absolute local path,
 * file name exactly node.exe, must exist. UNC/relative/other exe fail. */
function nodePathDecision(content, exists) {
  const value = String(content || '').replace(/[\0\uFFFD]/g, '').trim().replace(/^["'“”‘’]|["'“”‘’]$/g, '');
  if (!value) return { ok: false, reason: 'empty' };
  if (value.startsWith('\\\\') || value.startsWith('//')) return { ok: false, reason: 'unc_path' };
  if (!/^[A-Za-z]:[\\/]/.test(value)) return { ok: false, reason: 'not_absolute' };
  if (!/[\\/]node\.exe$/i.test(value)) return { ok: false, reason: 'not_node_exe' };
  if (!exists) return { ok: false, reason: 'missing_file' };
  return { ok: true, reason: 'ok', path: value };
}

/* doctor --fix plan: only the repairs whose decision says broken. */
function fixPlan({ manifestChanged, nodePathOk, registry }) {
  const plan = [];
  if (manifestChanged) plan.push('host_manifest');
  if (!nodePathOk) plan.push('node_path');
  if (Array.isArray(registry) && registry.includes('repair')) plan.push('registry');
  return plan;
}

/* One-line ops health for dashboard/popup: bad = needs a human or a fix
 * is quarantined; warn = slow but self-running; ok otherwise. Thresholds
 * are starting points, not doctrine — adjust when live numbers say so. */
function opsHealthSummary(ops) {
  const o = ops || {};
  const issues = [];
  if (o.failed) {
    const failedAt = Date.parse(o.failed.at || '');
    const age = Number.isFinite(failedAt) && Number.isFinite(o.now)
      ? (failedAt - o.now > 3600000 ? ' từ tương lai' : ' ' + Math.max(0, Math.round((o.now - failedAt) / 3600000)) + ' giờ') : '';
    const fails = o.failed.failures > 1 ? ' ' + o.failed.failures + ' lần' : '';
    issues.push('quarantine ' + String(o.failed.sha || '').toLowerCase().replace(/[\r\n]+/g, ' ').slice(0, 12) + age + fails);
  }
  if (o.autoOptIn === false) issues.push('auto-update tắt (kill-switch)');
  if (o.spawnError) issues.push('spawn lỗi ' + String(o.spawnError).replace(/[\r\n]+/g, ' ').slice(0, 40));
  // Snapshot freshness: the host rewrites ops-status every update cycle
  // (~10s healthy). A pill/doctor verdict from a frozen snapshot must not
  // say "ổn" while the host has stopped writing. Live 2027-01-01: dashboard
  // showed ok while the machine was actually in a broken state.
  if (Number.isFinite(o.at) && Number.isFinite(o.now)) {
    if (o.at - o.now > 3600000) issues.push('snapshot ops từ tương lai — đồng hồ máy lệch');
    else if (o.now - o.at > 600000) issues.push('snapshot ops cũ ' + Math.round((o.now - o.at) / 60000) + ' phút — host ngừng ghi?');
  }
  if (issues.length) return { level: 'bad', line: issues.join(' · ') };
  const warns = [];
  if (Number.isFinite(o.at) && Number.isFinite(o.now) && o.now - o.at > 120000)
    warns.push('snapshot ops cũ ' + Math.round((o.now - o.at) / 60000) + ' phút');
  if (o.opsWriteFailures !== 0 && Number.isFinite(o.opsWriteFailures)) warns.push('ghi ops-status fail ' + Math.max(-1000, Math.min(1000, o.opsWriteFailures)) + ' lần');
  const pendingAt = o.pending ? Date.parse(o.pending.at || '') : NaN;
  if (Number.isFinite(pendingAt) && Number.isFinite(o.now) && pendingAt - o.now > 3600000) {
    warns.push('pending từ tương lai — đồng hồ máy lệch');
  }
  if (Number.isFinite(pendingAt) && Number.isFinite(o.now) && o.now - pendingAt > 86400000) {
    warns.push('pending update >1 ngày');
  }
  if (/^[0-9a-f]{12}$/i.test(String(o.diskBuild || '')) && Array.isArray(o.tabBuilds) && o.tabBuilds.some(b => /^[0-9a-f]{12}$/i.test(String(b || '')) && String(b).toLowerCase() !== String(o.diskBuild).toLowerCase())) {
    warns.push('tab lệch build với đĩa');
  }
  if (Number.isFinite(o.hostBootMs) && (o.hostBootMs > 120000 || o.hostBootMs < 0)) warns.push('hostBoot ' + Math.round(o.hostBootMs / 1000) + 's');
  if (Number.isFinite(o.updateCycleMs) && (o.updateCycleMs > 300000 || o.updateCycleMs < 0)) warns.push('updateCycle ' + Math.round(o.updateCycleMs / 1000) + 's');
  const stats = recoveryStats(o.recoveryHistory);
  if (stats.count && stats.maxMs > 120000) warns.push('recovery max ' + Math.round(stats.maxMs / 1000) + 's');
  if (o.planner && !plannerLiveDecision({ ...o.planner, now: o.now }).enable) {
    warns.push('planner chưa live: ' + plannerLiveDecision({ ...o.planner, now: o.now }).reasons[0]);
  } else if (o.planner && Array.isArray(o.plannerHistory) && o.plannerHistory.length
      && !plannerReadyStreak(o.plannerHistory, 180000, o.now).ready) {
    warns.push('planner chờ streak 3 phút');
  }
  if (warns.length) return { level: 'warn', line: warns.join(' · ') };
  return { level: 'ok', line: 'ops ổn' };
}

/* Extension permissions are exactly the five the code uses. chrome.tabs
 * get/update/onRemoved need no 'tabs' permission (only sensitive tab
 * properties do), so any extra permission is drift to flag. */
const EXPECTED_PERMISSIONS = ['activeTab', 'alarms', 'debugger', 'nativeMessaging', 'storage'];
function manifestPermissionAudit(permissions) {
  const list = Array.isArray(permissions) ? permissions : [];
  const extra = list.filter(p => !EXPECTED_PERMISSIONS.includes(p));
  const missing = EXPECTED_PERMISSIONS.filter(p => !list.includes(p));
  return { ok: !extra.length && !missing.length, extra, missing };
}

/* Native port reconnect: 1s doubling to 30s cap, reset after 60s stable
 * (background mirror). Trung đạo: neither hammer nor give up. */
function reconnectBackoff(currentDelayMs) {
  const delayMs = Number.isFinite(currentDelayMs) && currentDelayMs >= 1000
    ? Math.min(currentDelayMs, 30000) : 1000;
  return { delayMs, nextDelayMs: Math.min(delayMs * 2, 30000) };
}

/* Desktop-control profile signature: only fields that change behavior.
 * Extra fields must not trigger a 27KB re-send over native messaging. */
function profileKey(profiles) {
  return JSON.stringify((Array.isArray(profiles) ? profiles : [])
    .map(p => [p.actor, p.revision, p.modules, p.scopeLock, p.stageAuto]));
}

/* Cache key for a file: mtime+size+inode. Inode catches replace-by-rename
 * with same size/mtime; missing file is its own stable key. */
function fileStampFromStat(stat) {
  if (!stat) return 'missing';
  return stat.mtimeMs + '\0' + stat.size + '\0' + stat.ino;
}

/* Gate for turning the lane-21 planner live: enough server-confirmed
 * samples, bounded prediction error, positive measured EV delta, and no
 * quarantined build. Anything else keeps shadow — knowing when NOT to act
 * is part of knowing when to do what. */
function plannerLiveDecision(m) {
  const o = m || {};
  const reasons = [];
  if (!(Number.isFinite(o.effectiveSamples) && o.effectiveSamples >= 20)) reasons.push('chưa đủ mẫu server-confirmed (' + (o.effectiveSamples || 0) + '/20)');
  if (!(Number.isFinite(o.maeSamples) && o.maeSamples >= 10)) reasons.push('chưa đủ mẫu MAE (' + (o.maeSamples || 0) + '/10)');
  if (!(Number.isFinite(o.maeMinutes) && o.maeMinutes >= 0 && o.maeMinutes <= 5)) reasons.push('MAE chưa ≤5 phút');
  if (!(Number.isFinite(o.evDelta) && o.evDelta > 0)) reasons.push('EV delta chưa dương');
  if (o.quarantined) reasons.push('build đang quarantine');
  if (o.autoUpdateOff) reasons.push('auto-update tắt bằng kill-switch (quyền tay thắng tự động)');
  if (Number.isFinite(o.at) && Number.isFinite(o.now) && o.now - o.at > 600000) reasons.push('metrics planner cũ >10 phút');
  if (Number.isFinite(o.at) && Number.isFinite(o.now) && o.at - o.now > 300000) reasons.push('metrics planner từ tương lai — đồng hồ lệch');
  return { enable: reasons.length === 0, reasons };
}

/* One lucky minute must not flip the planner live: require the gate to
 * hold continuously for at least 3 minutes of observations. */
function plannerReadyStreak(history, minSpanMs = 180000, now = Date.now()) {
  const rows = (Array.isArray(history) ? history : [])
    .filter(r => r && Number.isFinite(r.at) && r.at - now <= 300000).sort((a, b) => a.at - b.at);
  let streakStart = null, prevAt = null;
  for (const row of rows) {
    // A gap over 2 minutes (host restart, machine sleep) breaks continuity:
    // yesterday's enable plus today's must not fake a 3-minute streak.
    if (prevAt !== null && row.at - prevAt > 120000) streakStart = null;
    if (row.enable) { if (streakStart === null) streakStart = row.at; }
    else streakStart = null;
    prevAt = row.at;
  }
  const last = rows[rows.length - 1];
  const spanMs = streakStart !== null && last ? last.at - streakStart : 0;
  return { ready: spanMs >= minSpanMs, spanMs, streakStart };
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
  recoveryTimeline,
  recoveryHealth,
  appendRecoveryHistory,
  recoveryStats,
  findUnpackedExtension,
  extensionIdFromKey,
  recoveryTrend,
  repairHostManifest,
  appendMsHistory,
  registryRepairDecision,
  nodePathDecision,
  fixPlan,
  opsHealthSummary,
  manifestPermissionAudit,
  reconnectBackoff,
  profileKey,
  fileStampFromStat,
  plannerLiveDecision,
  plannerReadyStreak,
  appendPlannerHistory,
  buildOpsStatus
};
