import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '../..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

test('ops-state: extension stamp is content-addressed and reload decision is loop-safe', () => {
  const { extensionStampFromContents, extensionReloadDecision, EXTENSION_FILES } = require('../../live/ops-state.cjs');
  assert.ok(EXTENSION_FILES.includes('edge-addon/background.js'));
  const a = extensionStampFromContents([{ name: 'x', content: '1' }]);
  assert.equal(a, extensionStampFromContents([{ name: 'x', content: '1' }]));
  assert.notEqual(a, extensionStampFromContents([{ name: 'x', content: '2' }]));
  assert.equal(extensionReloadDecision({ stamp: a, storedStamp: '', busy: false }).action, 'adopt');
  assert.equal(extensionReloadDecision({ stamp: a, storedStamp: a, busy: false }).action, 'skip');
  assert.equal(extensionReloadDecision({ stamp: a, storedStamp: 'old', busy: true }).action, 'wait');
  assert.equal(extensionReloadDecision({ stamp: a, storedStamp: 'old', busy: false }).action, 'reload');
  assert.equal(extensionReloadDecision({ stamp: '', storedStamp: 'old', busy: false }).action, 'skip');
});

test('ops-state: only JS alert dialogs on the game tab are auto-closed', () => {
  const { dialogDecision } = require('../../live/ops-state.cjs');
  assert.equal(dialogDecision({ type: 'alert', url: 'https://play.choingay.vn/1046?x=1' }).accept, true);
  assert.equal(dialogDecision({ type: 'confirm', url: 'https://play.choingay.vn/1046' }).accept, false);
  assert.equal(dialogDecision({ type: 'prompt', url: 'https://play.choingay.vn/1046' }).accept, false);
  assert.equal(dialogDecision({ type: 'alert', url: 'https://example.com/1046' }).accept, false);
});

test('ops-state: stall reload budget caps at 3 per 10 minutes with 60s cooldown', () => {
  const { stallReloadDecision } = require('../../live/ops-state.cjs');
  const now = 10_000_000;
  assert.equal(stallReloadDecision([], now).allowed, true);
  assert.equal(stallReloadDecision([now - 1000], now).allowed, false);
  assert.equal(stallReloadDecision([now - 400_000, now - 300_000, now - 200_000], now).allowed, false);
  assert.equal(stallReloadDecision([now - 700_000, now - 650_000, now - 610_000], now).allowed, true);
});

test('ops-state: ops status is bounded and carries sync visibility', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  const s = buildOpsStatus({ at: 123, diskBuild: 'abc', commit: 'def', pending: { sha: 'a'.repeat(40) }, failed: null, autoOptIn: false, extensionStamp: 's1', lastGitCheck: { status: 'current' } });
  assert.equal(s.diskBuild, 'abc');
  assert.equal(s.pending.sha.length, 12);
  assert.equal(s.autoOptIn, false);
  assert.equal(s.lastGitCheck.status, 'current');
});

test('update-approval: auto-update ON by default, local kill switch opts out (Abigail 2026-12-20)', () => {
  const { approvalDecision, readAutoOptIn, checkApproval } = require('../../live/update-approval.cjs');
  const head = 'a'.repeat(40);
  assert.equal(approvalDecision({ remoteHead: head, env: {}, autoOptIn: true }).via, 'auto_opt_in_file');
  assert.equal(approvalDecision({ remoteHead: head, env: {}, autoOptIn: false }).approved, false);
  // Env kill switch blocks only the automatic path; per-SHA approval still works.
  assert.equal(approvalDecision({ remoteHead: head, env: { KVPV_UPDATE_AUTO: '0' }, autoOptIn: true }).approved, false);
  assert.equal(approvalDecision({ remoteHead: head, env: { KVPV_UPDATE_AUTO: '0', KVPV_APPROVED_UPDATE: head }, autoOptIn: true }).approved, true);
  // Fresh checkout (no kill-switch file) defaults ON; explicit 0/off turns it off.
  const os = require('node:os');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-auto-'));
  try {
    fs.mkdirSync(path.join(tmp, '.git'));
    assert.equal(readAutoOptIn(tmp), true, 'missing kill-switch file = auto ON');
    assert.equal(checkApproval(tmp, head, {}).approved, true, 'pushed fix applies with no manual step');
    fs.writeFileSync(path.join(tmp, '.git', 'kvpv-auto-update.txt'), '0\n');
    assert.equal(readAutoOptIn(tmp), false, 'kill switch 0 = auto OFF');
    assert.equal(checkApproval(tmp, head, {}).approved, false);
    fs.writeFileSync(path.join(tmp, '.git', 'kvpv-auto-update.txt'), 'off\n');
    assert.equal(readAutoOptIn(tmp), false);
    fs.writeFileSync(path.join(tmp, '.git', 'kvpv-auto-update.txt'), '1\n');
    assert.equal(readAutoOptIn(tmp), true, 'BAT_BAT re-enable');
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  // TAT bat must write the kill switch, not delete the file (delete = ON again).
  assert.match(read('TAT_TU_CAP_NHAT.bat'), /kvpv-auto-update\.txt" echo 0/);
});

test('background: self-reload, alert auto-close, autoDiscardable, transient detach, stall cap wired', () => {
  const bg = read('edge-addon/background.js');
  assert.match(bg, /extensionReload/);
  assert.match(bg, /chrome\.runtime\.reload\(\)/);
  assert.match(bg, /javascriptDialogOpening/);
  assert.match(bg, /handleJavaScriptDialog/);
  assert.match(bg, /autoDiscardable:false/);
  assert.match(bg, /if\(forget\)desiredTabs\.delete\(tabId\)/);
  assert.match(bg, /detach\(id,true\)/);
  assert.match(bg, /stallReloadHistory/);
});

test('host: extension stamp, ops-status.json and ancestor cache wired', () => {
  const host = read('edge-addon/native/host.cjs');
  assert.match(host, /ops-state\.cjs/);
  assert.match(host, /extensionReload/);
  assert.match(host, /ops-status\.json/);
  assert.match(host, /ancestorCache/);
});

test('core probe: visibility/webgl/socket/panel classification fields', () => {
  const core = read('live/core.cjs');
  assert.match(core, /visibilityState/);
  assert.match(core, /isContxtLst/);
  assert.match(core, /webglLost/);
  assert.match(core, /socketOpen/);
  assert.match(core, /panel676/);
});

test('chrome launcher + auto-update bats exist; popup no longer tells user to F5 a stale build', () => {
  assert.ok(fs.existsSync(path.join(root, 'MO_CHROME_CHONG_THROTTLE.bat')));
  assert.match(read('MO_CHROME_CHONG_THROTTLE.bat'), /disable-background-timer-throttling/);
  assert.match(read('MO_CHROME_CHONG_THROTTLE.bat'), /Google\\Chrome/);
  assert.ok(fs.existsSync(path.join(root, 'BAT_BAT_TU_CAP_NHAT.bat')));
  assert.match(read('BAT_BAT_TU_CAP_NHAT.bat'), /kvpv-auto-update\.txt/);
  assert.doesNotMatch(read('edge-addon/popup.js'), /hoặc F5 tab game/);
});

test('round5 ops-state: actor watchdog only reloads after 10m without actor, within budget', () => {
  const { actorWatchdogDecision } = require('../../live/ops-state.cjs');
  const now = 100_000_000;
  assert.equal(actorWatchdogDecision({ lastActorAt: now - 599_000, now, history: [] }).action, 'wait');
  assert.equal(actorWatchdogDecision({ lastActorAt: now - 601_000, now, history: [] }).action, 'reload');
  assert.equal(actorWatchdogDecision({ lastActorAt: now - 601_000, now, history: [now - 1000] }).action, 'wait');
  assert.equal(actorWatchdogDecision({ lastActorAt: 0, now, history: [] }).action, 'wait');
});

test('round5 ops-state: ops status health flags spawn error and staleness', () => {
  const { opsStatusHealth } = require('../../live/ops-state.cjs');
  const now = 100_000_000;
  assert.equal(opsStatusHealth(null, now).ok, false);
  assert.equal(opsStatusHealth({ at: now - 1000, spawnError: 'node_path_invalid' }, now).ok, false);
  assert.match(opsStatusHealth({ at: now - 1000, spawnError: 'node_path_invalid' }, now).reason, /node_path_invalid/);
  assert.equal(opsStatusHealth({ at: now - 11 * 60000 }, now).ok, false);
  assert.equal(opsStatusHealth({ at: now - 1000, autoOptIn: true }, now).ok, true);
});

test('round5 wiring: background actor watchdog, launcher spawn status, doctor chrome+ops', () => {
  assert.match(read('edge-addon/background.js'), /lastActorAt/);
  assert.match(read('edge-addon/background.js'), /600000/);
  assert.match(read('edge-addon/native/Launcher.cs'), /host-status\.json/);
  assert.match(read('edge-addon/native/Launcher.cs'), /spawnError/);
  assert.match(read('live/doctor.cjs'), /Google\\\\Chrome/);
  assert.match(read('live/doctor.cjs'), /ops-status\.json/);
  assert.match(read('dashboard/server.cjs'), /spawnError/);
});

test('round6 wiring: badge on long native disconnect, git-sync ops merge, monitor ops api', () => {
  assert.match(read('edge-addon/background.js'), /nativeDisconnectedSince/);
  assert.match(read('git-sync/auto-pull.cjs'), /ops-status\.json/);
  assert.match(read('git-sync/auto-pull.cjs'), /lastGitCheck/);
  assert.match(read('monitor-local.cjs'), /readOpsStatus/);
  assert.match(read('monitor-local.cjs'), /ops:readOpsStatus\(\)/);
});

test('round6 harness: stamp reload sequence adopt -> reload once -> skip', () => {
  const { extensionReloadDecision } = require('../../live/ops-state.cjs');
  let stored = '';
  const step = (stamp, busy) => {
    const d = extensionReloadDecision({ stamp, storedStamp: stored, busy });
    if (d.action === 'adopt' || d.action === 'reload') stored = stamp;
    return d.action;
  };
  assert.equal(step('aaa', false), 'adopt');
  assert.equal(step('aaa', false), 'skip');
  assert.equal(step('bbb', true), 'wait');
  assert.equal(step('bbb', false), 'reload');
  assert.equal(step('bbb', false), 'skip');
});

test('round7 ops-state: maintenance lock stale decision bounds the pause', () => {
  const { maintenanceLockDecision } = require('../../live/ops-state.cjs');
  const now = 100_000_000;
  assert.equal(maintenanceLockDecision({ mtimeMs: now - 60_000, now }).action, 'respect');
  assert.equal(maintenanceLockDecision({ mtimeMs: now - 31 * 60000, now }).action, 'remove_stale');
  assert.equal(maintenanceLockDecision({ mtimeMs: 0, now }).action, 'respect');
});

test('round7 wiring: syncState carries ops to popup; git-sync clears stale maintenance lock', () => {
  assert.match(read('edge-addon/native/host.cjs'), /autoOptIn:readAutoOptIn\(root\)/);
  assert.match(read('edge-addon/background.js'), /autoOptIn:m\.autoOptIn===true/);
  assert.match(read('edge-addon/popup.js'), /Tự cập nhật: ĐANG BẬT/);
  assert.match(read('git-sync/auto-pull.cjs'), /maintenanceLockDecision/);
  assert.match(read('git-sync/auto-pull.cjs'), /remove_stale/);
});

test('round8 ops-state: recovery timeline measures stamp->reload->restore->actor', () => {
  const { recoveryTimeline } = require('../../live/ops-state.cjs');
  const t = recoveryTimeline({ stampAt: 1000, reloadAt: 6000, restoredAt: 9000, actorAt: 21000 });
  assert.equal(t.complete, true);
  assert.equal(t.totalMs, 20000);
  assert.equal(t.stages.reloadWaitMs, 5000);
  assert.equal(t.stages.restoreMs, 3000);
  assert.equal(t.stages.actorMs, 12000);
  assert.equal(t.slowest, 'actorMs');
  const partial = recoveryTimeline({ stampAt: 1000, reloadAt: 6000 });
  assert.equal(partial.complete, false);
  assert.equal(partial.totalMs, null);
  assert.equal(recoveryTimeline({ stampAt: 5000, reloadAt: 1000, restoredAt: 9000, actorAt: 21000 }).complete, false);
});

test('round8 wiring: background persists recovery stamps across extension reload', () => {
  const bg = read('edge-addon/background.js');
  assert.match(bg, /kvpvRecovery/);
  assert.match(bg, /recoveryMs/);
  assert.match(bg, /stampAt:pendingStampAt/);
});

test('round9 ops-state: recovery health warns only past 120s', () => {
  const { recoveryHealth } = require('../../live/ops-state.cjs');
  assert.equal(recoveryHealth(null).level, 'none');
  assert.equal(recoveryHealth({ recoveryMs: 45000 }).level, 'ok');
  assert.equal(recoveryHealth({ recoveryMs: 120000 }).level, 'ok');
  assert.equal(recoveryHealth({ recoveryMs: 120001 }).level, 'warn');
  assert.match(recoveryHealth({ recoveryMs: 180000 }).label, /180/);
});

test('round9 wiring: popup recovery line; install bat opens extensions + clipboard path', () => {
  assert.match(read('edge-addon/popup.js'), /r\.recovery\?\.recoveryMs/);
  assert.match(read('edge-addon/popup.js'), /120000/);
  const bat = read('CAI_DONG_BO_CHROME.bat');
  assert.match(bat, /chrome:\/\/extensions/);
  assert.match(bat, /clip/);
  assert.match(bat, /edge-addon/);
});

test('round10 ops-state: recovery history stats p50/max over last 10', () => {
  const { recoveryStats, appendRecoveryHistory } = require('../../live/ops-state.cjs');
  let h = [];
  for (const ms of [10000, 20000, 30000, 40000, 50000, 60000, 70000, 80000, 90000, 100000, 110000, 120000]) {
    h = appendRecoveryHistory(h, { recoveryMs: ms, at: ms });
  }
  assert.equal(h.length, 10);
  assert.equal(h[0].recoveryMs, 30000);
  const s = recoveryStats(h);
  assert.equal(s.count, 10);
  assert.equal(s.p50Ms, 70000);
  assert.equal(s.maxMs, 120000);
  assert.equal(recoveryStats([]).count, 0);
  assert.equal(appendRecoveryHistory(h, { recoveryMs: -5 }).length, 10);
});

test('round10 wiring: background reports recovery, host persists history, doctor reads stats', () => {
  assert.match(read('edge-addon/background.js'), /type:'recovery'/);
  assert.match(read('edge-addon/native/host.cjs'), /recoveryHistory/);
  assert.match(read('live/doctor.cjs'), /recoveryStats/);
  assert.match(read('live/ops-state.cjs'), /recoveryHistory/);
});

test('round11 ops-state: find unpacked extension in Chrome Secure Preferences', () => {
  const { findUnpackedExtension } = require('../../live/ops-state.cjs');
  const prefs = { extensions: { settings: {
    aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa: { path: 'C:\\\\Project\\\\edge-addon', state: 1, from_webstore: false },
    bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb: { path: 'some-other-ext', state: 1, from_webstore: true },
    cccccccccccccccccccccccccccccccc: { path: 'D:\\\\old\\\\edge-addon', state: 0, from_webstore: false }
  } } };
  const hit = findUnpackedExtension(prefs, 'C:\\\\Project\\\\edge-addon');
  assert.equal(hit.found, true);
  assert.equal(hit.enabled, true);
  assert.equal(hit.id, 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
  assert.equal(findUnpackedExtension(prefs, 'E:\\\\nowhere\\\\edge-addon').found, false);
  assert.equal(findUnpackedExtension(null, 'C:\\\\Project\\\\edge-addon').found, false);
  const disabled = findUnpackedExtension(prefs, 'd:/old/edge-addon/');
  assert.equal(disabled.found, true);
  assert.equal(disabled.enabled, false);
});

test('round11 wiring: doctor scans Chrome profiles read-only', () => {
  const doctor = read('live/doctor.cjs');
  assert.match(doctor, /Secure Preferences/);
  assert.match(doctor, /findUnpackedExtension/);
  assert.match(doctor, /User Data/);
});

test('round12 ops-state: extension id derived from manifest key matches install.ps1 algorithm', () => {
  const { extensionIdFromKey } = require('../../live/ops-state.cjs');
  const manifest = JSON.parse(read('edge-addon/manifest.json'));
  const id = extensionIdFromKey(manifest.key);
  assert.match(id, /^[a-p]{32}$/);
  // Same key -> same id (stable across machines/profiles).
  assert.equal(extensionIdFromKey(manifest.key), id);
  assert.equal(extensionIdFromKey(''), null);
  assert.equal(extensionIdFromKey('!!!not-base64!!!'), null);
});

test('round12 wiring: doctor compares id; popup shows recovery p50 via syncState', () => {
  assert.match(read('live/doctor.cjs'), /extensionIdFromKey/);
  assert.match(read('edge-addon/native/host.cjs'), /recoveryStats/);
  assert.match(read('edge-addon/background.js'), /recoveryP50Ms/);
  assert.match(read('edge-addon/popup.js'), /p50/);
});

test('round13 auto-update default ON, kill switch file turns it off', () => {
  const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
  const { readAutoOptIn } = require('../../live/update-approval.cjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-auto-'));
  fs.mkdirSync(path.join(root, '.git'));
  assert.equal(readAutoOptIn(root), true); // no file = default ON (Abigail 2026-12-20 evening)
  fs.writeFileSync(path.join(root, '.git', 'kvpv-auto-update.txt'), '0\n');
  assert.equal(readAutoOptIn(root), false);
  fs.writeFileSync(path.join(root, '.git', 'kvpv-auto-update.txt'), 'off\n');
  assert.equal(readAutoOptIn(root), false);
  fs.writeFileSync(path.join(root, '.git', 'kvpv-auto-update.txt'), '1\n');
  assert.equal(readAutoOptIn(root), true);
  fs.rmSync(root, { recursive: true, force: true });
});

test('round13 wiring: TAT bat writes kill switch; doctor checks allowed_origins', () => {
  assert.match(read('TAT_TU_CAP_NHAT.bat'), /echo 0/);
  assert.doesNotMatch(read('TAT_TU_CAP_NHAT.bat'), /del "%GITDIR%/);
  assert.match(read('live/doctor.cjs'), /allowed_origins/);
  assert.match(read('edge-addon/popup.js'), /mặc định bật/);
});

test('round14 ops-state: recovery trend warns when recent half worsens', () => {
  const { recoveryTrend } = require('../../live/ops-state.cjs');
  const mk = arr => arr.map(ms => ({ recoveryMs: ms }));
  assert.equal(recoveryTrend(mk([20000, 21000, 19000, 20000])).level, 'stable');
  const bad = recoveryTrend(mk([20000, 21000, 19000, 20000, 80000, 90000, 85000, 95000]));
  assert.equal(bad.level, 'warn');
  assert.ok(bad.recentP50Ms > bad.olderP50Ms * 1.5);
  assert.equal(recoveryTrend(mk([20000, 90000])).level, 'insufficient');
  // Fast-but-noisier recent half under 60s is not a warning.
  assert.equal(recoveryTrend(mk([10000, 10000, 10000, 10000, 30000, 30000, 30000, 30000])).level, 'stable');
});

test('round14 ops-state: host manifest repair fixes allowed_origins only', () => {
  const { repairHostManifest } = require('../../live/ops-state.cjs');
  const id = 'oijpfibnbgjiegokmkncaeaoablehnbp';
  const broken = { name: 'com.kvpv.localwatch', path: 'C:\\\\x\\\\host.exe', type: 'stdio', allowed_origins: ['chrome-extension://aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/'] };
  const fixed = repairHostManifest(broken, id);
  assert.equal(fixed.changed, true);
  assert.deepEqual(fixed.manifest.allowed_origins, ['chrome-extension://' + id + '/']);
  assert.equal(fixed.manifest.path, broken.path);
  assert.equal(repairHostManifest(fixed.manifest, id).changed, false);
  assert.equal(repairHostManifest(null, id).changed, false);
});

test('round14 wiring: host repairs manifest on start; doctor/popup surface trend', () => {
  assert.match(read('edge-addon/native/host.cjs'), /repairHostManifest/);
  assert.match(read('live/doctor.cjs'), /recoveryTrend/);
  assert.match(read('edge-addon/native/host.cjs'), /recoveryTrend:/);
});

test('round15 ops-state: host manifest repair also fixes exe path after repo move', () => {
  const { repairHostManifest } = require('../../live/ops-state.cjs');
  const id = 'oijpfibnbgjiegokmkncaeaoablehnbp';
  const moved = { name: 'com.kvpv.localwatch', path: 'C:\\\\Old\\\\edge-addon\\\\native\\\\KvpvNativeHost.exe', type: 'stdio', allowed_origins: ['chrome-extension://' + id + '/'] };
  const fixed = repairHostManifest(moved, id, 'C:\\\\Project\\\\edge-addon\\\\native\\\\KvpvNativeHost.exe');
  assert.equal(fixed.changed, true);
  assert.equal(fixed.manifest.path, 'C:\\\\Project\\\\edge-addon\\\\native\\\\KvpvNativeHost.exe');
  assert.equal(repairHostManifest(fixed.manifest, id, 'c:/project/edge-addon/native/kvpvnativehost.exe').changed, false);
  // No expected path given: path untouched (round14 behavior).
  assert.equal(repairHostManifest(moved, id).changed, false);
});

test('round15 wiring: update cycle timing recorded in ops status + doctor', () => {
  assert.match(read('edge-addon/native/host.cjs'), /updateCycleMs/);
  assert.match(read('edge-addon/native/host.cjs'), /KvpvNativeHost\.exe/);
  assert.match(read('live/ops-state.cjs'), /updateCycleMs/);
  assert.match(read('live/doctor.cjs'), /updateCycleMs/);
});
