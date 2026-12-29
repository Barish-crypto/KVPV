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
  assert.equal(extensionReloadDecision({ stamp: a, storedStamp: '0000000000000000', busy: true }).action, 'wait');
  assert.equal(extensionReloadDecision({ stamp: a, storedStamp: '0000000000000000', busy: false }).action, 'reload');
  assert.equal(extensionReloadDecision({ stamp: '', storedStamp: '0000000000000000', busy: false }).action, 'skip');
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
  const s = buildOpsStatus({ at: 123, diskBuild: 'abcabcabcabc', commit: 'def', pending: { sha: 'a'.repeat(40) }, failed: null, autoOptIn: false, extensionStamp: 's1', lastGitCheck: { status: 'current' } });
  assert.equal(s.diskBuild, 'abcabcabcabc');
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
  assert.equal(step('aaaaaaaaaaaaaaaa', false), 'adopt');
  assert.equal(step('aaaaaaaaaaaaaaaa', false), 'skip');
  assert.equal(step('bbbbbbbbbbbbbbbb', true), 'wait');
  assert.equal(step('bbbbbbbbbbbbbbbb', false), 'reload');
  assert.equal(step('bbbbbbbbbbbbbbbb', false), 'skip');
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

test('round16 ops-state: generic ms history for update cycles', () => {
  const { appendMsHistory, recoveryStats, buildOpsStatus } = require('../../live/ops-state.cjs');
  let h = [];
  for (const ms of [60000, 90000, 120000]) h = appendMsHistory(h, ms, ms);
  assert.equal(h.length, 3);
  assert.deepEqual(recoveryStats(h), { count: 3, p50Ms: 90000, maxMs: 120000 });
  const status = buildOpsStatus({ updateCycleMs: 120000, updateCycleHistory: h });
  assert.equal(status.updateCycleHistory.length, 3);
  assert.equal(appendMsHistory(h, -1).length, 3);
});

test('round16 wiring: host appends cycle history; doctor prints p50/max', () => {
  assert.match(read('edge-addon/native/host.cjs'), /updateCycleHistory/);
  assert.match(read('live/doctor.cjs'), /updateCycleHistory/);
  assert.match(read('git-sync/auto-pull.cjs'), /updateCycleHistory/);
});

test('round17 ops-state: registry repair decision for native host key', () => {
  const { registryRepairDecision } = require('../../live/ops-state.cjs');
  const want = 'C:\\\\Project\\\\edge-addon\\\\native\\\\host-manifest.json';
  assert.equal(registryRepairDecision({ currentValue: want, expectedPath: want }).action, 'ok');
  assert.equal(registryRepairDecision({ currentValue: 'c:/project/edge-addon/native/host-manifest.json', expectedPath: want }).action, 'ok');
  assert.equal(registryRepairDecision({ currentValue: 'C:\\\\Old\\\\host-manifest.json', expectedPath: want }).action, 'repair');
  assert.equal(registryRepairDecision({ currentValue: '', expectedPath: want }).action, 'repair');
  assert.equal(registryRepairDecision({ currentValue: want, expectedPath: '' }).action, 'skip');
});

test('round17 wiring: host repairs own HKCU registry keys on start', () => {
  const host = read('edge-addon/native/host.cjs');
  assert.match(host, /registryRepairDecision/);
  assert.match(host, /NativeMessagingHosts/);
  assert.match(host, /'reg',\['add'/);
});

test('round18 ops-state: trend threshold parameter + node-path validation', () => {
  const { recoveryTrend, nodePathDecision } = require('../../live/ops-state.cjs');
  const mk = arr => arr.map(ms => ({ recoveryMs: ms }));
  const cycles = mk([90000, 90000, 90000, 90000, 200000, 200000, 200000, 200000]);
  assert.equal(recoveryTrend(cycles, { minWarnMs: 180000 }).level, 'warn');
  assert.equal(recoveryTrend(cycles, { minWarnMs: 300000 }).level, 'stable');
  assert.equal(nodePathDecision('C:\\\\Program Files\\\\nodejs\\\\node.exe', true).ok, true);
  assert.equal(nodePathDecision('C:\\\\Program Files\\\\nodejs\\\\node.exe', false).ok, false);
  assert.equal(nodePathDecision('node.exe', true).ok, false);
  assert.equal(nodePathDecision('\\\\\\\\server\\\\share\\\\node.exe', true).ok, false);
  assert.equal(nodePathDecision('C:\\\\tools\\\\other.exe', true).ok, false);
  assert.equal(nodePathDecision('', true).ok, false);
});

test('round18 wiring: doctor node-path + cycle trend warn', () => {
  const doctor = read('live/doctor.cjs');
  assert.match(doctor, /node-path\.txt/);
  assert.match(doctor, /nodePathDecision/);
  assert.match(doctor, /minWarnMs: 180000/);
});

test('round19 wiring: host self-repairs node-path.txt from its own runtime', () => {
  const host = read('edge-addon/native/host.cjs');
  assert.match(host, /nodePathDecision/);
  assert.match(host, /node-path\.txt/);
  assert.match(host, /process\.execPath/);
});

test('round20 ops-state: doctor --fix plan from repair decisions', () => {
  const { fixPlan } = require('../../live/ops-state.cjs');
  assert.deepEqual(fixPlan({ manifestChanged: true, nodePathOk: false, registry: ['repair', 'ok'] }),
    ['host_manifest', 'node_path', 'registry']);
  assert.deepEqual(fixPlan({ manifestChanged: false, nodePathOk: true, registry: ['ok', 'ok'] }), []);
});

test('round20 wiring: doctor --fix executes repairs', () => {
  const doctor = read('live/doctor.cjs');
  assert.match(doctor, /--fix/);
  assert.match(doctor, /fixPlan/);
  assert.match(doctor, /repairHostManifest/);
});

test('round21 wiring: host boot timing in ops status + doctor', () => {
  assert.match(read('edge-addon/native/host.cjs'), /hostBootMs/);
  assert.match(read('live/ops-state.cjs'), /hostBootMs/);
  assert.match(read('live/doctor.cjs'), /hostBootMs/);
  assert.match(read('git-sync/auto-pull.cjs'), /hostBootMs/);
});

test('round22 wiring: hostBoot history + trend + threshold warn', () => {
  assert.match(read('edge-addon/native/host.cjs'), /hostBootHistory/);
  assert.match(read('live/ops-state.cjs'), /hostBootHistory/);
  const doctor = read('live/doctor.cjs');
  assert.match(doctor, /hostBootHistory/);
  assert.match(doctor, /120000/);
  assert.match(read('git-sync/auto-pull.cjs'), /hostBootHistory/);
});

test('round23 wiring: popup shows hostBoot via syncState', () => {
  assert.match(read('edge-addon/native/host.cjs'), /hostBootMs,/);
  assert.match(read('edge-addon/background.js'), /hostBootMs/);
  assert.match(read('edge-addon/popup.js'), /hostBootMs/);
});

test('round24 ops-state: one-line ops health summary', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  const ok = opsHealthSummary({ autoOptIn: true, hostBootMs: 30000, updateCycleMs: 90000, recoveryHistory: [{ recoveryMs: 20000 }] });
  assert.equal(ok.level, 'ok');
  const slow = opsHealthSummary({ autoOptIn: true, hostBootMs: 200000, updateCycleMs: 90000, recoveryHistory: [] });
  assert.equal(slow.level, 'warn');
  assert.match(slow.line, /hostBoot/);
  const off = opsHealthSummary({ autoOptIn: false, failed: { sha: 'abc' } });
  assert.equal(off.level, 'bad');
});

test('round24 wiring: dashboard ops health', () => {
  assert.match(read('dashboard/server.cjs'), /opsHealthSummary/);
});

test('round25 wiring: doctor prints ops health summary', () => {
  assert.match(read('live/doctor.cjs'), /opsHealthSummary/);
});

test('round26 wiring: popup ops health via syncState', () => {
  assert.match(read('edge-addon/native/host.cjs'), /opsHealthSummary/);
  assert.match(read('edge-addon/background.js'), /opsHealth/);
  assert.match(read('edge-addon/popup.js'), /opsHealth/);
});

test('round27: background mirror constants match ops-state spec', () => {
  const bg = read('edge-addon/background.js');
  assert.match(bg, /now-Math\.max\(\.\.\.history\)<60000/);
  assert.match(bg, /now-t<600000/);
  assert.match(bg, /history\.length<3/);
  const ops = require('../../live/ops-state.cjs');
  assert.equal(ops.msStats, undefined);
});

test('round28 ops-state: manifest permission audit', () => {
  const { manifestPermissionAudit } = require('../../live/ops-state.cjs');
  const good = manifestPermissionAudit(['activeTab', 'alarms', 'debugger', 'nativeMessaging', 'storage']);
  assert.equal(good.ok, true);
  const extra = manifestPermissionAudit(['activeTab', 'alarms', 'debugger', 'nativeMessaging', 'storage', 'tabs', 'cookies']);
  assert.equal(extra.ok, false);
  assert.deepEqual(extra.extra, ['tabs', 'cookies']);
  const missing = manifestPermissionAudit(['storage']);
  assert.equal(missing.ok, false);
  assert.ok(missing.missing.includes('debugger'));
});

test('round28 wiring: doctor audits manifest permissions', () => {
  assert.match(read('live/doctor.cjs'), /manifestPermissionAudit/);
});

test('round29 ops-state: native reconnect backoff decision', () => {
  const { reconnectBackoff } = require('../../live/ops-state.cjs');
  assert.deepEqual(reconnectBackoff(1000), { delayMs: 1000, nextDelayMs: 2000 });
  assert.deepEqual(reconnectBackoff(20000), { delayMs: 20000, nextDelayMs: 30000 });
  assert.deepEqual(reconnectBackoff(30000), { delayMs: 30000, nextDelayMs: 30000 });
  assert.deepEqual(reconnectBackoff(0), { delayMs: 1000, nextDelayMs: 2000 });
});

test('round29 mirror: background backoff constants', () => {
  const bg = read('edge-addon/background.js');
  assert.match(bg, /reconnectDelay=Math\.min\(reconnectDelay\*2,30000\)/);
  assert.match(bg, /stableConnectionTimer=setTimeout\(\(\)=>\{reconnectDelay=1000/);
});

test('round30: restore alarm survives service worker lifecycle', () => {
  const bg = read('edge-addon/background.js');
  const creates = bg.match(/chrome\.alarms\.create\('kvpv-restore-tabs',\{periodInMinutes:0\.5\}\)/g) || [];
  assert.equal(creates.length, 3);
  assert.match(bg, /chrome\.runtime\.onStartup/);
  assert.match(bg, /chrome\.runtime\.onInstalled/);
  assert.match(bg, /chrome\.alarms\.onAlarm/);
});

test('round31: native chunk size stays under message caps', () => {
  const { payloadPackets } = require('../../edge-addon/native/protocol.cjs');
  const packets = [...payloadPackets({ build: 'a'.repeat(12), bytes: Buffer.alloc(300000, 1), modules: [] })];
  assert.equal(packets[0].chunks, 3);
  for (const p of packets.slice(1,-1)) assert.ok(p.data.length <= 180000, p.data.length);
  assert.match(read('edge-addon/background.js'), /m\.data\.length>180000/);
});

test('round32: native Parser survives split frames, rejects oversize', () => {
  const { packet, Parser } = require('../../edge-addon/native/protocol.cjs');
  const seen = [];
  const parser = new Parser(m => seen.push(m));
  const frame = packet({ type: 'state', text: 'xin chào' });
  parser.push(frame.subarray(0, 2));
  parser.push(frame.subarray(2, 7));
  assert.equal(seen.length, 0);
  parser.push(frame.subarray(7));
  assert.deepEqual(seen, [{ type: 'state', text: 'xin chào' }]);
  const bad = Buffer.alloc(4); bad.writeUInt32LE(2 * 1024 * 1024);
  assert.throws(() => new Parser(() => {}).push(bad), /too large/);
});

test('round33: Launcher relay invariants', () => {
  const cs = read('edge-addon/native/Launcher.cs');
  assert.match(cs, /UTF8Encoding\(false\)/);
  assert.match(cs, /new byte\[8192\]/);
  assert.match(cs, /output\.Flush\(\)/);
  for (const reason of ['node_path_invalid', 'host_script_missing', 'origin_invalid', 'launcher_exception']) {
    assert.ok(cs.includes(reason), reason);
  }
  assert.match(cs, /chrome-extension:\/\/\[a-p\]\{32\}/);
});

test('round34: install.ps1 safety invariants', () => {
  const ps = read('edge-addon/native/install.ps1');
  assert.match(ps, /\$Browser='Both'/);
  assert.match(ps, /ALWAYS rebuild the exe/);
  assert.match(ps, /ExecutablePath -eq \$exePath/);
  assert.match(ps, /UTF8Encoding\(\$false\)/);
  assert.ok(ps.includes("allowed_origins=@('chrome-extension://'+$extensionId+'/')"));
  assert.ok(!/Remove-Item.*HKCU/.test(ps));
});

test('round35: git-autoupdate scratch/ff-only/quarantine invariants', () => {
  const src = read('live/git-autoupdate.cjs');
  assert.ok(src.includes("'worktree','add','--detach'"));
  assert.ok(src.includes("'merge','--ff-only'"));
  assert.ok(src.includes("'--test','tests/logic/','tests/security/'"));
  assert.ok(src.includes('worktree remove') || src.includes("'worktree','remove','--force'"));
  assert.ok(!src.includes("'reset','--hard'"));
  assert.ok(!src.includes("'push'")); // never pushes; the word may appear in comments
});

test('round36: auto-pull diverged/rollback invariants', () => {
  const src = read('git-sync/auto-pull.cjs');
  assert.ok(src.includes('không tự merge, rebase hoặc reset'));
  assert.ok(src.includes("'merge','--ff-only'"));
  assert.ok(src.includes('rollbackDecision'));
  assert.ok(!src.includes("'reset','--hard'") || src.includes('decision.rollback'));
  const { rollbackDecision } = require('../../live/update-approval.cjs');
  assert.equal(rollbackDecision({ before: 'a', merged: 'b', currentHead: 'b', blockingChanges: [] }).rollback, true);
  assert.equal(rollbackDecision({ before: 'a', merged: 'b', currentHead: 'c', blockingChanges: [] }).rollback, false);
  assert.equal(rollbackDecision({ before: 'a', merged: 'b', currentHead: 'b', blockingChanges: ['x.js'] }).rollback, false);
});

test('round37: approval TTL and remote pin', () => {
  const { approvalDecision, isExpectedRemote, APPROVAL_TTL_MS } = require('../../live/update-approval.cjs');
  assert.equal(APPROVAL_TTL_MS, 7 * 24 * 60 * 60 * 1000);
  const now = 1000000000000;
  const head = 'a'.repeat(40);
  assert.equal(approvalDecision({ remoteHead: head, approvedFileContent: head + '@' + now, now }).approved, true);
  assert.equal(approvalDecision({ remoteHead: head, approvedFileContent: head + '@' + (now - APPROVAL_TTL_MS - 1), now }).via, 'approval_expired');
  assert.equal(approvalDecision({ remoteHead: head, autoOptIn: true, now }).via, 'auto_opt_in_file');
  assert.equal(isExpectedRemote('https://github.com/Barish-crypto/KVPV.git'), true);
  assert.equal(isExpectedRemote('https://github.com/evil/KVPV.git'), false);
  assert.ok(!read('live/update-approval.cjs').includes('Default off'));
});

test('round38: consumeApproval removes only the used sha', () => {
  const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
  const { consumeApproval, approvalFile } = require('../../live/update-approval.cjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-approve-'));
  try {
    fs.mkdirSync(path.join(root, '.git'));
    const a = 'a'.repeat(40), b = 'b'.repeat(40);
    fs.writeFileSync(approvalFile(root), a + '@1\n' + b + '@2\n');
    consumeApproval(root, a);
    const left = fs.readFileSync(approvalFile(root), 'utf8');
    assert.ok(!left.includes(a));
    assert.ok(left.includes(b));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('round39: update lock exclusive, stale reclaim, owner-only release', () => {
  const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
  const { acquireUpdateLock } = require('../../live/update-approval.cjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-lock-'));
  try {
    const release = acquireUpdateLock(root);
    assert.equal(typeof release, 'function');
    // Same pid re-entry is a no-op release, not a second lock.
    assert.equal(typeof acquireUpdateLock(root), 'function');
    release();
    const release2 = acquireUpdateLock(root);
    assert.equal(typeof release2, 'function');
    release2();
    // Stale lock untouched >5m (heartbeat mtime + start both old) is reclaimed.
    const dir = path.join(root, '.kvpv-live');
    fs.writeFileSync(path.join(dir, 'update.lock'), '1@' + (Date.now() - 31 * 60 * 1000));
    const old = new Date(Date.now() - 31 * 60 * 1000);
    fs.utimesSync(path.join(dir, 'update.lock'), old, old);
    const release3 = acquireUpdateLock(root);
    assert.equal(typeof release3, 'function');
    release3();
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('round40: quarantine counts failures, clears cleanly', () => {
  const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
  const { recordFailedUpdate, checkQuarantine, clearFailedUpdate } = require('../../live/update-approval.cjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-quar-'));
  try {
    const sha = 'c'.repeat(40);
    assert.equal(recordFailedUpdate(root, { sha: 'not-a-sha', reason: 'x' }), null);
    assert.equal(recordFailedUpdate(root, { sha, reason: 'build fail' }).failures, 1);
    assert.equal(recordFailedUpdate(root, { sha, reason: 'again' }).failures, 2);
    assert.equal(checkQuarantine(root, sha).quarantined, true);
    assert.equal(checkQuarantine(root, 'd'.repeat(40)).quarantined, false);
    clearFailedUpdate(root);
    assert.equal(checkQuarantine(root, sha).quarantined, false);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('round41: host relay/heartbeat/checkGit cadence invariants', () => {
  const host = read('edge-addon/native/host.cjs');
  assert.ok(host.includes('updateTimer=setInterval(checkGit,10000)')); // near-runtime cadence (Abigail 2026-12-25/26)
  assert.ok(host.includes('setTimeout(checkGit,2000)'));
  assert.ok(host.includes("heartbeatTimer=setInterval(()=>send({type:'heartbeat',at:Date.now()}),30000)"));
  assert.ok(host.includes('relayDue=Date.now()-lastRelayBuildAt>=30000||disk!==lastRelayDisk'));
  assert.ok(host.includes('}},3000);'));
});

test('round42 ops-state: profileKey changes only on real edits', () => {
  const { profileKey } = require('../../live/ops-state.cjs');
  const base = [{ actor: '1', revision: 2, modules: ['a'], scopeLock: null, stageAuto: true, junk: 1 }];
  assert.equal(profileKey(base), profileKey([{ ...base[0], junk: 999 }]));
  assert.notEqual(profileKey(base), profileKey([{ ...base[0], revision: 3 }]));
  assert.notEqual(profileKey(base), profileKey([{ ...base[0], stageAuto: false }]));
  assert.match(read('edge-addon/native/host.cjs'), /profileKey/);
});

test('round43: desktop controls cache + missing file behavior', () => {
  const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
  const { readDesktopControls } = require('../../live/desktop-controls.cjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-controls-'));
  try {
    assert.deepEqual(readDesktopControls(root), []);
    const host = read('edge-addon/native/host.cjs');
    assert.ok(host.includes('forcedProfilesKey===key'));
    assert.ok(host.includes("fileStamp(path.join(root,'.kvpv-live','desktop-controls.json'))"));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('round44 ops-state: fileStampFromStat cache key', () => {
  const { fileStampFromStat } = require('../../live/ops-state.cjs');
  assert.equal(fileStampFromStat(null), 'missing');
  assert.equal(fileStampFromStat({ mtimeMs: 1, size: 2, ino: 3 }), '1\0' + '2\0' + '3');
  assert.notEqual(fileStampFromStat({ mtimeMs: 1, size: 2, ino: 3 }),
    fileStampFromStat({ mtimeMs: 1, size: 2, ino: 4 }));
});

test('round45: selectable schema subset of ESM catalog + host cache key', () => {
  const manifest = JSON.parse(read('esm/manifest.json'));
  const names = new Set(manifest.modules.map(m => m.name));
  const schema = JSON.parse(read('live/dashboard-module-schema.json'));
  const selectable = Object.keys(schema);
  assert.ok(selectable.length > 10);
  for (const name of selectable) assert.ok(names.has(name), name);
  const host = read('edge-addon/native/host.cjs');
  for (const parts of [['esm', 'manifest.json'], ['windows-app', 'control-schema.json'],
    ['live', 'dashboard-module-schema.json'], ['live', 'desktop-controls.cjs']]) {
    assert.ok(host.includes(parts.map(x => "'" + x + "'").join(',')), parts.join('/'));
  }
});

test('round46: lifecycle schema assembled from manifest + base schemas', () => {
  const { moduleSchema } = require('../../live/desktop-controls.cjs');
  const manifest = JSON.parse(read('esm/manifest.json'));
  const names = new Set(manifest.modules.map(m => m.name));
  const keys = Object.keys(moduleSchema);
  assert.ok(keys.length > 50, String(keys.length));
  for (const name of keys) assert.ok(names.has(name), name);
});

test('round47: aux stop APIs stay out of main schema; stub owners removed', () => {
  const { moduleSchema, auxStopSchema } = require('../../live/desktop-controls.cjs');
  for (const [file, apis] of Object.entries(auxStopSchema)) {
    const main = [].concat(moduleSchema[file] || []);
    for (const api of apis) assert.ok(!main.includes(api), file + ' ' + api);
  }
  for (const file of ['49-adventure.js', '03-daily-core.js', '07-hitrun-compat.js']) {
    const values = [].concat(moduleSchema[file] || []);
    assert.ok(!values.includes('KVPV_ADVENTURE') && !values.includes('KVPV_DAILY')
      && !values.includes('KVPV_HITRUN_AUTO'), file);
  }
});

test('round48: control validators enforce bounds', () => {
  const c = require('../../live/desktop-controls.cjs');
  assert.equal(c.validRedDotControls({ groups: { a: true }, ids: { 119: false } }), true);
  assert.equal(c.validRedDotControls({ groups: {}, ids: { abc: true } }), false);
  assert.equal(c.validComboPolicyControls({ source: 'native', chainTimeoutMs: 500 }), true);
  assert.equal(c.validComboPolicyControls({ chainTimeoutMs: 50 }), false);
  assert.equal(c.validComboPolicyControls({}), false);
  assert.equal(c.validSelfInvincibilityControls({ enabled: true, hpPct: 30 }), true);
  assert.equal(c.validSelfInvincibilityControls({ enabled: true, hpPct: 101 }), false);
  assert.equal(c.validSelfInvincibilityControls({ hpPct: 30 }), false);
});

test('round49: validateProfile strips junk, enforces bounds', () => {
  const { validateProfile, profileValidationIssue } = require('../../live/desktop-controls.cjs');
  const rev = 'a'.repeat(32);
  const ok = validateProfile({ revision: rev, distance: 305, junk: 1, dailyEnabled: true });
  assert.equal(ok.distance, 305);
  assert.equal(ok.junk, undefined);
  assert.equal(validateProfile({ revision: rev, dailyEnabled: false }), null);
  assert.equal(profileValidationIssue({ revision: rev, distance: 100 }), 'invalid distance');
  assert.equal(profileValidationIssue({ revision: 'nope' }), 'invalid revision');
});

test('round50: writeModuleControls atomic roundtrip in temp root', () => {
  const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
  const c = require('../../live/desktop-controls.cjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-write-'));
  try {
    const file = Object.keys(c.moduleSchema)[0];
    const written = c.writeModuleControls(root, '12345', { [file]: true });
    assert.match(written.revision, /^[a-f0-9]{32}$/);
    const profiles = c.readDesktopControls(root);
    assert.equal(profiles.length, 1);
    assert.equal(profiles[0].actor, '12345');
    assert.equal(profiles[0].modules[file], true);
    assert.throws(() => c.writeModuleControls(root, 'bad', {}), /Invalid character/);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('round51: readControlDocument rejects symlink and oversize', () => {
  const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
  const c = require('../../live/desktop-controls.cjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-doc-'));
  try {
    assert.deepEqual(c.readControlDocument(root), { schema: 1, actors: {} });
    const dir = path.join(root, '.kvpv-live'); fs.mkdirSync(dir);
    const file = path.join(dir, 'desktop-controls.json');
    fs.writeFileSync(file, 'x'.repeat(32769));
    assert.throws(() => c.readControlDocument(root), /exceeds 32 KB/);
    fs.rmSync(file);
    fs.writeFileSync(path.join(root, 'target.json'), '{"schema":1,"actors":{}}');
    let linked = false;
    try { fs.symlinkSync(path.join(root, 'target.json'), file); linked = true; }
    catch (e) { if (!['EPERM', 'EACCES', 'ENOTSUP', 'EINVAL'].includes(e.code)) throw e; }
    if (linked) {
      assert.throws(() => c.readControlDocument(root), /not a regular file/);
    } else {
      // Windows without symlink privilege: exercise the same lstat branch via stub.
      const realLstat = fs.lstatSync;
      fs.lstatSync = p => p === file
        ? { isDirectory: () => false, isFile: () => true, isSymbolicLink: () => true, size: 10 }
        : realLstat(p);
      try { assert.throws(() => c.readControlDocument(root), /not a regular file/); }
      finally { fs.lstatSync = realLstat; }
    }
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('round52: local http guard host/origin/token', () => {
  const { createLocalGuard } = require('../../live/local-http-guard.cjs');
  const guard = createLocalGuard();
  const req = headers => ({ headers });
  assert.equal(guard.checkHost(req({ host: '127.0.0.1:8765' }), 8765), null);
  assert.equal(guard.checkHost(req({ host: 'evil.example:8765' }), 8765).status, 403);
  const good = { host: 'localhost:8765', origin: 'http://localhost:8765',
    'content-type': 'application/json', 'x-kvpv-token': guard.token };
  assert.equal(guard.checkPost(req(good), 8765), null);
  assert.equal(guard.checkPost(req({ ...good, origin: 'http://evil.example' }), 8765).status, 403);
  assert.equal(guard.checkPost(req({ ...good, 'x-kvpv-token': 'x' }), 8765).status, 403);
  assert.equal(guard.checkPost(req({ ...good, 'content-type': 'text/plain' }), 8765).status, 415);
});

test('round53: dead browser-config removed, nothing references it', () => {
  const fs = require('node:fs'); const path = require('node:path');
  assert.equal(fs.existsSync(path.join(root, 'live/browser-config.cjs')), false);
});

test('round54: isWatchedSource + extensionId mirror ops-state', () => {
  const { isWatchedSource, extensionId } = require('../../live/project.cjs');
  const { extensionIdFromKey } = require('../../live/ops-state.cjs');
  assert.equal(isWatchedSource('live/host.cjs'), true);
  assert.equal(isWatchedSource('esm/modules/01-x.mjs'), true);
  assert.equal(isWatchedSource('edge-addon/core.js'), false);
  assert.equal(isWatchedSource('docs/readme.md'), false);
  const key = JSON.parse(read('edge-addon/manifest.json')).key;
  assert.equal(extensionId(key), extensionIdFromKey(key));
});

test('round55: sourceDigest deterministic, cached mismatch null', () => {
  const { sourceDigest, cached } = require('../../live/verified.cjs');
  const a = sourceDigest(root);
  assert.match(a, /^[a-f0-9]{64}$/);
  assert.equal(a, sourceDigest(root));
  assert.equal(cached(root, '0'.repeat(64)), null);
});

test('round56: dashboard history bounded + corrupt safe', () => {
  const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
  const h = require('../../live/dashboard-history.cjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-hist-'));
  try {
    assert.deepEqual(h.readHistory(root).entries, []);
    const entries = Array.from({ length: 25 }, (_, i) => ({ i }));
    h.writeHistory(root, { entries, good: null });
    const read = h.readHistory(root);
    assert.equal(read.entries.length, 20);
    assert.equal(read.entries[0].i, 5);
    fs.writeFileSync(path.join(root, '.kvpv-live', 'dashboard-history.json'), 'not json');
    assert.deepEqual(h.readHistory(root).entries, []);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('round57 ops-state: plannerLiveDecision gates live planner', () => {
  const { plannerLiveDecision } = require('../../live/ops-state.cjs');
  assert.equal(plannerLiveDecision({ effectiveSamples: 25, maeSamples: 12, maeMinutes: 3, evDelta: 19 }).enable, true);
  assert.equal(plannerLiveDecision({ effectiveSamples: 5, maeSamples: 12, maeMinutes: 3, evDelta: 19 }).enable, false);
  assert.equal(plannerLiveDecision({ effectiveSamples: 25, maeSamples: 12, maeMinutes: 3, evDelta: -1 }).enable, false);
  assert.equal(plannerLiveDecision({ effectiveSamples: 25, maeSamples: 12, maeMinutes: 3, evDelta: 19, quarantined: true }).enable, false);
  assert.ok(plannerLiveDecision({}).reasons.length > 0);
});

test('round58 ops-state: opsHealth warns when planner not live-ready', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  const held = opsHealthSummary({ planner: { effectiveSamples: 5, maeSamples: 2, maeMinutes: 3, evDelta: 19 } });
  assert.equal(held.level, 'warn');
  assert.match(held.line, /planner/);
  const ready = opsHealthSummary({ planner: { effectiveSamples: 25, maeSamples: 12, maeMinutes: 3, evDelta: 19 } });
  assert.equal(ready.level, 'ok');
  assert.equal(opsHealthSummary({}).level, 'ok');
});

test('round59: doctor prints planner readiness', () => {
  const doctor = read('live/doctor.cjs');
  assert.ok(doctor.includes('plannerLiveDecision'));
  assert.ok(doctor.includes('Planner live'));
});

test('round60: buildOpsStatus sanitizes planner metrics', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  const s = buildOpsStatus({ at: 1, planner: { effectiveSamples: 25, maeSamples: 12, maeMinutes: 3.5, evDelta: 19, junk: 'x' } });
  assert.deepEqual(s.planner, { actor: null, at: null, effectiveSamples: 25, maeSamples: 12, maeMinutes: 3.5, evDelta: 19 });
  assert.equal(buildOpsStatus({ at: 1 }).planner, null);
  assert.ok(read('edge-addon/native/host.cjs').includes("message.type==='planner'"));
});

test('round61: planner field preserved across git-sync and syncState', () => {
  assert.ok(read('git-sync/auto-pull.cjs').includes('planner:prev.planner||null'));
  assert.ok(read('edge-addon/native/host.cjs').includes('planner:plannerMetrics'));
  assert.ok(read('edge-addon/background.js').includes('planner:'));
});

test('round62: popup shows planner readiness', () => {
  assert.ok(read('edge-addon/background.js').includes('planner:syncState?.planner||null'));
  assert.ok(read('edge-addon/popup.js').includes('Planner:'));
});

test('round63: dashboard status includes planner decision', () => {
  assert.ok(read('dashboard/server.cjs').includes('plannerLiveDecision'));
});

test('round64: monitor ops includes planner decision', () => {
  assert.ok(read('monitor-local.cjs').includes('plannerDecision'));
});

test('round65 ops-state: plannerReadyStreak needs 3 sustained minutes', () => {
  const { plannerReadyStreak } = require('../../live/ops-state.cjs');
  const t = 1000000;
  assert.equal(plannerReadyStreak([{ at: t, enable: true }]).ready, false);
  assert.equal(plannerReadyStreak([
    { at: t, enable: true }, { at: t + 120000, enable: true }, { at: t + 180000, enable: true }
  ]).ready, true);
  assert.equal(plannerReadyStreak([
    { at: t, enable: true }, { at: t + 180000, enable: false }, { at: t + 360000, enable: true }
  ]).ready, false);
});

test('round66 ops-state: appendPlannerHistory bounded decision log', () => {
  const { appendPlannerHistory, buildOpsStatus } = require('../../live/ops-state.cjs');
  let h = [];
  for (let i = 0; i < 25; i++) h = appendPlannerHistory(h, { at: i * 60000, enable: i > 20 });
  assert.equal(h.length, 20);
  assert.equal(h[h.length - 1].enable, true);
  const s = buildOpsStatus({ at: 25 * 60000, plannerHistory: h });
  assert.equal(s.plannerHistory.length, 20);
  assert.ok(read('edge-addon/native/host.cjs').includes('plannerHistory'));
});

test('round67: plannerHistory preserved + doctor streak', () => {
  assert.ok(read('git-sync/auto-pull.cjs').includes('plannerHistory:prev.plannerHistory||[]'));
  assert.ok(read('live/doctor.cjs').includes('plannerReadyStreak'));
});

test('round68 ops-state: opsHealth planner streak warn', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  const planner = { effectiveSamples: 25, maeSamples: 12, maeMinutes: 3, evDelta: 19 };
  const t = 1000000;
  assert.equal(opsHealthSummary({ planner, plannerHistory: [{ at: t, enable: true }] }).level, 'warn');
  assert.equal(opsHealthSummary({ planner, plannerHistory: [
    { at: t, enable: true }, { at: t + 90000, enable: true }, { at: t + 180000, enable: true }] }).level, 'ok');
  assert.equal(opsHealthSummary({ planner }).level, 'ok');
});

test('round69: host opsHealth receives plannerHistory', () => {
  assert.ok(read('edge-addon/native/host.cjs').includes('planner:plannerMetrics,plannerHistory,failed:'));
});

test('round70 scenario: stale streak across host restart does not count', () => {
  const { plannerReadyStreak } = require('../../live/ops-state.cjs');
  const t = 1000000;
  // Yesterday enable + today enable: span huge but gap breaks continuity.
  assert.equal(plannerReadyStreak([
    { at: t, enable: true }, { at: t + 86400000, enable: true }
  ]).ready, false);
  assert.equal(plannerReadyStreak([
    { at: t, enable: true }, { at: t + 90000, enable: true }, { at: t + 180000, enable: true }
  ]).ready, true);
});

test('round71 scenario: quarantine blocks planner ready everywhere', () => {
  assert.ok(read('live/doctor.cjs').includes('quarantined: !!ops.failed'));
  assert.ok(read('dashboard/server.cjs').includes('quarantined: !!ops.failed'));
  assert.ok(read('monitor-local.cjs').includes('quarantined: !!ops.failed'));
  assert.ok(read('edge-addon/native/host.cjs').includes('quarantined:!!readSyncState(root).failed'));
});

test('round72 scenario: kill-switch manual off blocks planner auto-live', () => {
  const { plannerLiveDecision } = require('../../live/ops-state.cjs');
  const good = { effectiveSamples: 25, maeSamples: 12, maeMinutes: 3, evDelta: 19 };
  assert.equal(plannerLiveDecision(good).enable, true);
  assert.equal(plannerLiveDecision({ ...good, autoUpdateOff: true }).enable, false);
  assert.ok(read('live/doctor.cjs').includes('autoUpdateOff: ops.autoOptIn === false'));
});

test('round73 scenario: planner metrics carry actor, host resets on switch', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  const s = buildOpsStatus({ at: 1, planner: { actor: '12345', effectiveSamples: 1, maeSamples: 1, maeMinutes: 1, evDelta: 1 } });
  assert.equal(s.planner.actor, '12345');
  assert.ok(read('edge-addon/native/host.cjs').includes('plannerHistory=[]'));
});

test('round74 scenario: stale planner metrics do not enable live', () => {
  const { plannerLiveDecision } = require('../../live/ops-state.cjs');
  const good = { effectiveSamples: 25, maeSamples: 12, maeMinutes: 3, evDelta: 19 };
  const now = 10000000;
  assert.equal(plannerLiveDecision({ ...good, at: now - 60000, now }).enable, true);
  assert.equal(plannerLiveDecision({ ...good, at: now - 3600000, now }).enable, false);
  assert.equal(plannerLiveDecision(good).enable, true);
});

test('round75: planner metrics timestamped and checked fresh', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  const s = buildOpsStatus({ at: 5, planner: { at: 123, effectiveSamples: 1, maeSamples: 1, maeMinutes: 1, evDelta: 1 } });
  assert.equal(s.planner.at, 123);
  assert.ok(read('edge-addon/native/host.cjs').includes('at:Date.now()'));
  assert.ok(read('live/doctor.cjs').includes('now: Date.now()'));
});

test('round76 scenario: busy sync stuck cannot defer extension reload forever', () => {
  const { extensionReloadDecision } = require('../../live/ops-state.cjs');
  const now = 10000000;
  assert.equal(extensionReloadDecision({ stamp: 'b'.repeat(16), storedStamp: 'a'.repeat(16), busy: true, busySince: now - 60000, now }).action, 'wait');
  assert.equal(extensionReloadDecision({ stamp: 'b'.repeat(16), storedStamp: 'a'.repeat(16), busy: true, busySince: now - 601000, now }).action, 'reload');
  assert.ok(read('edge-addon/background.js').includes('600000'));
});

test('round77 scenario: stamp flapping cannot reload-loop extension', () => {
  const { extensionReloadDecision } = require('../../live/ops-state.cjs');
  const now = 10000000;
  assert.equal(extensionReloadDecision({ stamp: 'b'.repeat(16), storedStamp: 'a'.repeat(16), busy: false, lastReloadAt: now - 10000, now }).action, 'wait');
  assert.equal(extensionReloadDecision({ stamp: 'b'.repeat(16), storedStamp: 'a'.repeat(16), busy: false, lastReloadAt: now - 61000, now }).action, 'reload');
  assert.ok(read('edge-addon/background.js').includes('kvpvExtensionReloadAt'));
});

test('round78 scenario: two tabs on different builds warn in ops health', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  assert.equal(opsHealthSummary({ diskBuild: 'aaaaaaaaaaaa', tabBuilds: ['aaaaaaaaaaaa', 'aaaaaaaaaaaa'] }).level, 'ok');
  const h = opsHealthSummary({ diskBuild: 'bbbbbbbbbbbb', tabBuilds: ['bbbbbbbbbbbb', 'aaaaaaaaaaaa'] });
  assert.equal(h.level, 'warn');
  assert.ok(h.line.includes('lệch build'));
  assert.equal(opsHealthSummary({}).level, 'ok');
});

test('round79: report exposes tab build skew from real tabs', () => {
  assert.ok(read('edge-addon/background.js').includes('buildSkew:'));
});

test('round80 scenario: kill switch flipped during scratch test stops merge', () => {
  assert.ok(read('live/git-autoupdate.cjs').includes("if(!checkApproval(root,remoteHead).approved)return {status:'pending_approval'"));
  assert.ok(read('git-sync/auto-pull.cjs').includes('if(!checkApproval(root,remote).approved)'));
});

test('round81 scenario: pending update older than a day warns', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  const now = Date.parse('2026-12-22T00:00:00Z');
  assert.equal(opsHealthSummary({ pending: { sha: 'abc', at: '2026-12-21T12:00:00Z' }, now }).level, 'ok');
  const h = opsHealthSummary({ pending: { sha: 'abc', at: '2026-12-20T00:00:00Z' }, now });
  assert.equal(h.level, 'warn');
  assert.ok(h.line.includes('pending'));
});

test('round82: host opsHealth sees pending age', () => {
  assert.ok(read('edge-addon/native/host.cjs').includes('pending:readSyncState(root).pending,now:Date.now()'));
});

test('round83: doctor shows pending age', () => {
  assert.ok(read('live/doctor.cjs').includes('pendingAge'));
});

test('round84 scenario: quarantine line shows age and failures', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  const now = Date.parse('2026-12-22T00:00:00Z');
  const h = opsHealthSummary({ failed: { sha: 'abcdef1234567890', at: '2026-12-20T00:00:00Z', failures: 3 }, now });
  assert.equal(h.level, 'bad');
  assert.ok(h.line.includes('48 giờ'));
  assert.ok(h.line.includes('3 lần'));
});

test('round85 scenario: stale update cycle start discarded', () => {
  assert.ok(read('edge-addon/native/host.cjs').includes('cycleMs<=1800000'));
});

test('round86 scenario: machine sleep during host boot discarded', () => {
  assert.ok(read('edge-addon/native/host.cjs').includes('bootMs<=600000'));
});

test('round87 scenario: sleep-inflated recovery sample discarded', () => {
  const { appendRecoveryHistory } = require('../../live/ops-state.cjs');
  assert.equal(appendRecoveryHistory([], { recoveryMs: 86400000, at: 1 }).length, 0);
  assert.equal(appendRecoveryHistory([], { recoveryMs: 30000, at: 1 }).length, 1);
});

test('round88 scenario: update cycle history keeps legit 15 minute cycle', () => {
  const { appendMsHistory } = require('../../live/ops-state.cjs');
  assert.equal(appendMsHistory([], 900000, 1, 1800000).length, 1);
  assert.equal(appendMsHistory([], 900000, 1).length, 0);
  assert.ok(read('edge-addon/native/host.cjs').includes('1800000)'));
});

test('round89 integration summary: ops-state export surface pinned', () => {
  const ops = require('../../live/ops-state.cjs');
  assert.ok(Object.keys(ops).length >= 25);
  for (const k of ['plannerLiveDecision','opsHealthSummary','extensionReloadDecision']) assert.equal(typeof ops[k], 'function');
});

test('round90 scenario: ops-status write is atomic', () => {
  const host = read('edge-addon/native/host.cjs');
  assert.ok(host.includes("opsFile+'.tmp'"));
  assert.ok(host.includes('renameSync'));
});

test('round91 scenario: host-status write atomic in launcher', () => {
  const cs = read('edge-addon/native/Launcher.cs');
  assert.ok(cs.includes('host-status.json.tmp'));
  assert.ok(cs.includes('File.Move'));
});

test('round92 scenario: pending and failed writes atomic', () => {
  const src = read('live/update-approval.cjs');
  assert.ok(src.includes('function writeJsonAtomic'));
  assert.ok((src.match(/writeJsonAtomic\(/g) || []).length >= 3);
});

test('round93 scenario: approval and git-sync status writes atomic', () => {
  assert.ok(read('live/approve-update.cjs').includes("file + '.tmp'"));
  assert.ok(read('live/update-approval.cjs').includes("file + '.tmp'"));
  assert.ok(read('git-sync/auto-pull.cjs').includes("'.tmp'"));
});

test('round94 scenario: pending write failure is visible to caller', () => {
  const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
  const { recordPending } = require('../../live/update-approval.cjs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-pending-'));
  try {
    assert.equal(recordPending(dir, { from: 'a'.repeat(40), to: 'b'.repeat(40) }), true);
    const file = path.join(dir, '.kvpv-live');
    fs.rmSync(file, { recursive: true }); fs.writeFileSync(file, 'x');
    assert.equal(recordPending(dir, { from: 'a'.repeat(40), to: 'b'.repeat(40) }), false);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('round95 scenario: failed write failure visible via persisted flag', () => {
  const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
  const { recordFailedUpdate } = require('../../live/update-approval.cjs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-failed-'));
  try {
    assert.equal(recordFailedUpdate(dir, { sha: 'a'.repeat(40), reason: 'x' }).persisted, true);
    const file = path.join(dir, '.kvpv-live');
    fs.rmSync(file, { recursive: true }); fs.writeFileSync(file, 'x');
    assert.equal(recordFailedUpdate(dir, { sha: 'a'.repeat(40), reason: 'x' }).persisted, false);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('round96: updater surfaces quarantine persistence', () => {
  assert.ok(read('live/git-autoupdate.cjs').includes('persisted:failed?failed.persisted:false'));
});

test('round97 scenario: doctor flags stale tmp leftovers', () => {
  assert.ok(read('live/doctor.cjs').includes('tmpLeftover'));
});

test('round98 scenario: host cleans stale tmp on start', () => {
  assert.ok(read('edge-addon/native/host.cjs').includes('cleanStaleTmp'));
});

test('round99 scenario: ops-status write failures counted', () => {
  const host = read('edge-addon/native/host.cjs');
  assert.ok(host.includes('opsWriteFailures++'));
  assert.ok(host.includes('opsWriteFailures,'));
});

test('round100 scenario: ops write failures warn in health', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  assert.equal(opsHealthSummary({ opsWriteFailures: 0 }).level, 'ok');
  const h = opsHealthSummary({ opsWriteFailures: 2 });
  assert.equal(h.level, 'warn');
  assert.ok(h.line.includes('ghi ops-status'));
  assert.ok(read('edge-addon/native/host.cjs').includes('opsWriteFailures})'));
});

test('round101 scenario: future-dated pending flags clock skew', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  const now = Date.parse('2026-12-22T00:00:00Z');
  const h = opsHealthSummary({ pending: { sha: 'abc', at: '2026-12-23T00:00:00Z' }, now });
  assert.equal(h.level, 'warn');
  assert.ok(h.line.includes('đồng hồ'));
});

test('round102 scenario: future approval stamp does not bypass TTL', () => {
  const { approvalDecision } = require('../../live/update-approval.cjs');
  const sha = 'a'.repeat(40); const now = 1000000000000;
  assert.equal(approvalDecision({ remoteHead: sha, approvedFileContent: sha + '@' + (now + 86400000), now }).approved, false);
  assert.equal(approvalDecision({ remoteHead: sha, approvedFileContent: sha + '@' + (now - 60000), now }).approved, true);
});

test('round103 scenario: future planner metrics blocked', () => {
  const { plannerLiveDecision } = require('../../live/ops-state.cjs');
  const good = { effectiveSamples: 25, maeSamples: 12, maeMinutes: 3, evDelta: 19 };
  const now = 10000000;
  assert.equal(plannerLiveDecision({ ...good, at: now + 3600000, now }).enable, false);
  assert.equal(plannerLiveDecision({ ...good, at: now - 60000, now }).enable, true);
});

test('round104 scenario: future planner history cannot fake streak', () => {
  const { plannerReadyStreak } = require('../../live/ops-state.cjs');
  const now = 10000000;
  const rows = [0, 90000, 180000].map(d => ({ at: now + 3600000 + d, enable: true }));
  assert.equal(plannerReadyStreak(rows, 180000, now).ready, false);
  const ok = [0, 90000, 180000].map(d => ({ at: now - 180000 + d, enable: true }));
  assert.equal(plannerReadyStreak(ok, 180000, now).ready, true);
});

test('round105 scenario: recovery trend sorts by time, ignores future', () => {
  const { recoveryTrend } = require('../../live/ops-state.cjs');
  const now = 10000000;
  const rows = [
    { recoveryMs: 200000, at: now - 1000 }, { recoveryMs: 200000, at: now - 2000 },
    { recoveryMs: 10000, at: now - 9000 }, { recoveryMs: 10000, at: now - 8000 },
    { recoveryMs: 999999, at: now + 3600000 },
  ];
  assert.equal(recoveryTrend(rows, { now }).level, 'warn');
});

test('round106 scenario: duplicate recovery sample deduped', () => {
  const { appendRecoveryHistory } = require('../../live/ops-state.cjs');
  const once = appendRecoveryHistory([], { recoveryMs: 30000, at: 123 });
  assert.equal(appendRecoveryHistory(once, { recoveryMs: 30000, at: 123 }).length, 1);
  assert.equal(appendRecoveryHistory(once, { recoveryMs: 31000, at: 124 }).length, 2);
});

test('round107 scenario: duplicate planner decision deduped', () => {
  const { appendPlannerHistory } = require('../../live/ops-state.cjs');
  const once = appendPlannerHistory([], { enable: true, at: 123 });
  assert.equal(appendPlannerHistory(once, { enable: true, at: 123 }).length, 1);
  assert.equal(appendPlannerHistory(once, { enable: true, at: 124 }).length, 2);
});

test('round108 scenario: buildOpsStatus dedupes history entries', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  const row = { recoveryMs: 30000, at: 123 };
  const s = buildOpsStatus({ recoveryHistory: [row, { ...row }, { recoveryMs: 31000, at: 124 }] });
  assert.equal(s.recoveryHistory.length, 2);
});

test('round109 scenario: sanitize drops future history entries', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  const now = Date.now();
  const s = buildOpsStatus({ at: now, recoveryHistory: [
    { recoveryMs: 30000, at: now - 1000 }, { recoveryMs: 31000, at: now + 3600000 }] });
  assert.equal(s.recoveryHistory.length, 1);
});

test('round110 scenario: planner history sanitize future and dupes', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  const now = Date.now();
  const s = buildOpsStatus({ at: now, plannerHistory: [
    { at: now - 1000, enable: true }, { at: now - 1000, enable: true },
    { at: now + 3600000, enable: true }] });
  assert.equal(s.plannerHistory.length, 1);
});

test('round111 scenario: future planner at sanitized to null', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  const now = Date.now();
  const s = buildOpsStatus({ at: now, planner: { at: now + 3600000, effectiveSamples: 25 } });
  assert.equal(s.planner.at, null);
});

test('round112 scenario: future lastGitCheck at sanitized', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  const now = Date.now();
  const s = buildOpsStatus({ at: now, lastGitCheck: { status: 'ok', at: now + 3600000 } });
  assert.equal(s.lastGitCheck.at, null);
  assert.equal(s.lastGitCheck.status, 'ok');
});

test('round113 scenario: future ops-status flagged stale', () => {
  const { opsStatusHealth } = require('../../live/ops-state.cjs');
  const now = Date.now();
  assert.equal(opsStatusHealth({ at: now + 3600000 }, now).ok, false);
  assert.equal(opsStatusHealth({ at: now - 1000 }, now).ok, true);
});

test('round114 scenario: future maintenance lock removed', () => {
  const { maintenanceLockDecision } = require('../../live/ops-state.cjs');
  const now = 10000000;
  assert.equal(maintenanceLockDecision({ mtimeMs: now + 3600000, now }).action, 'remove_stale');
  assert.equal(maintenanceLockDecision({ mtimeMs: now - 60000, now }).action, 'respect');
});

test('round115 scenario: future update lock reclaimed', () => {
  const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
  const { acquireUpdateLock } = require('../../live/update-approval.cjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-lock-'));
  fs.mkdirSync(path.join(root, '.kvpv-live'));
  fs.writeFileSync(path.join(root, '.kvpv-live', 'update.lock'), '1@' + (Date.now() + 3600000));
  const release = acquireUpdateLock(root);
  assert.equal(typeof release, 'function');
  release();
});

test('round116 scenario: BOM kill switch still blocks', () => {
  const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
  const { readAutoOptIn } = require('../../live/update-approval.cjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-kill-'));
  fs.mkdirSync(path.join(root, '.git'));
  fs.writeFileSync(path.join(root, '.git', 'kvpv-auto-update.txt'), '﻿0\r\n');
  assert.equal(readAutoOptIn(root), false);
});

test('round117 scenario: BOM pending json still read', () => {
  const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
  const { readSyncState } = require('../../live/update-approval.cjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-pending-'));
  fs.mkdirSync(path.join(root, '.kvpv-live'));
  fs.writeFileSync(path.join(root, '.kvpv-live', 'pending-update.json'),
    '﻿' + JSON.stringify({ pending: 'a'.repeat(40), at: '2026-12-22T00:00:00Z' }));
  assert.equal(readSyncState(root).pending.sha, 'a'.repeat(40));
});

test('round118 scenario: BOM failed json still quarantines', () => {
  const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
  const { readSyncState } = require('../../live/update-approval.cjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-failed-'));
  fs.mkdirSync(path.join(root, '.kvpv-live'));
  fs.writeFileSync(path.join(root, '.kvpv-live', 'failed-update.json'),
    '﻿' + JSON.stringify({ sha: 'b'.repeat(40), failures: 2, at: '2026-12-22T00:00:00Z' }));
  assert.equal(readSyncState(root).failed.sha, 'b'.repeat(40));
});

test('round119 scenario: ops-status BOM readers strip', () => {
  for (const f of ['live/doctor.cjs', 'dashboard/server.cjs', 'edge-addon/native/host.cjs', 'git-sync/auto-pull.cjs']) {
    assert.ok(read(f).includes("replace(/^\\uFEFF/, '')"), f);
  }
});

test('round120 scenario: MANIFEST BOM readers strip', () => {
  assert.ok(read('edge-addon/native/host.cjs').includes("MANIFEST.json'),'utf8').replace"));
  assert.ok(read('dashboard/server.cjs').includes("MANIFEST.json'), 'utf8').replace"));
  assert.ok(read('live/doctor.cjs').includes("MANIFEST.json'), 'utf8').replace"));
});

test('round121 scenario: host-status BOM reader strips', () => {
  assert.ok(read('live/doctor.cjs').includes("'host-status.json'), 'utf8').replace"));
});

test('round122 scenario: extension manifest BOM readers strip', () => {
  const doctor = read('live/doctor.cjs');
  assert.ok(!doctor.includes("'edge-addon', 'manifest.json'), 'utf8'))"));
  assert.ok(!read('edge-addon/native/host.cjs').includes("'edge-addon','manifest.json'),'utf8'))"));
});

test('round123 scenario: Secure Preferences BOM reader strips', () => {
  assert.ok(read('live/doctor.cjs').includes("'Secure Preferences'), 'utf8').replace"));
});

test('round124 scenario: host-manifest BOM readers strip', () => {
  assert.ok(read('live/doctor.cjs').includes("readFileSync(manifestFile, 'utf8').replace"));
  assert.ok(read('edge-addon/native/host.cjs').includes("readFileSync(manifestPath,'utf8').replace"));
});

test('round125 scenario: Launcher strips BOM from node-path', () => {
  assert.ok(read('edge-addon/native/Launcher.cs').includes("Trim('\\uFEFF'"));
});

test('round126 scenario: approve-update pending BOM reader strips', () => {
  assert.ok(read('live/approve-update.cjs').includes("'pending-update.json'), 'utf8').replace"));
});

test('round127 scenario: verified cache BOM reader strips', () => {
  assert.ok(read('live/verified.cjs').includes("'verified.json'),'utf8').replace"));
});

test('round128 scenario: dashboard history BOM reader strips', () => {
  assert.ok(read('live/dashboard-history.cjs').includes("readFileSync(file, 'utf8').replace"));
});

test('round129 scenario: control document BOM reader strips', () => {
  assert.ok(read('live/desktop-controls.cjs').includes("readFileSync(file,'utf8').replace"));
});

test('round130 scenario: esm manifest BOM readers strip', () => {
  assert.ok(read('live/desktop-controls.cjs').includes("'../esm/manifest.json'),'utf8').replace"));
  assert.ok(read('live/runtime-bundles.cjs').includes("'manifest.json'), 'utf8').replace"));
});

test('round131 scenario: remaining JSON readers strip BOM', () => {
  assert.ok(read('live/doctor.cjs').includes("path.join(expected, 'manifest.json'), 'utf8').replace"));
  assert.ok(read('live/scenario-dashboard.cjs').includes("configPath(root), 'utf8').replace"));
  assert.ok(read('live/verify.cjs').includes("readFileSync(lock,'utf8').replace"));
});

test('round132 audit: every JSON file reader strips BOM', () => {
  const fs = require('node:fs'); const path = require('node:path');
  const bad = [];
  for (const dir of ['live', 'dashboard', 'git-sync', 'edge-addon']) {
    for (const name of fs.readdirSync(dir, { recursive: true })) {
      if (!String(name).endsWith('.cjs')) continue;
      const file = path.join(dir, String(name));
      for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
        if (line.includes('JSON.parse(fs.readFileSync') && !line.includes('replace')) bad.push(file);
      }
    }
  }
  assert.deepEqual(bad, []);
});

test('round133 scenario: scenario config BOM parse strips', () => {
  assert.ok(read('live/scenario-dashboard.cjs').includes("JSON.parse(originalConfig.replace"));
});

test('round134 scenario: dashboard body BOM parse strips', () => {
  assert.ok(read('dashboard/server.cjs').includes("toString('utf8').replace"));
});

test('round135 scenario: UTF-16 kill switch still blocks', () => {
  const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-ks-'));
  fs.mkdirSync(path.join(root, '.git'));
  fs.writeFileSync(path.join(root, '.git', 'kvpv-auto-update.txt'), Buffer.from('off', 'utf16le'));
  const { readAutoOptIn } = require('../../live/update-approval.cjs');
  assert.equal(readAutoOptIn(root), false);
});

test('round136 scenario: UTF-16 approval line still matches', () => {
  const { approvalDecision } = require('../../live/update-approval.cjs');
  const sha = 'a'.repeat(40);
  const content = Buffer.from(sha, 'utf16le').toString('utf8');
  assert.equal(approvalDecision({ remoteHead: sha, approvedFileContent: content }).approved, true);
});

test('round137 scenario: UTF-16 node-path still valid', () => {
  const { nodePathDecision } = require('../../live/ops-state.cjs');
  const content = Buffer.from('C:\\node\\node.exe', 'utf16le').toString('utf8');
  assert.equal(nodePathDecision(content, true).ok, true);
});

test('round138 scenario: Launcher strips NUL from node-path', () => {
  assert.ok(read('edge-addon/native/Launcher.cs').includes("Replace(\"\\0\",\"\")"));
});

test('round139 scenario: quoted node-path still valid', () => {
  const { nodePathDecision } = require('../../live/ops-state.cjs');
  assert.equal(nodePathDecision('"C:\\node\\node.exe"', true).ok, true);
});

test('round140 scenario: Launcher trims quotes from node-path', () => {
  assert.ok(read('edge-addon/native/Launcher.cs').includes("Trim('\"',"));
});

test('round141 scenario: quoted kill switch still blocks', () => {
  const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-ks-'));
  fs.mkdirSync(path.join(root, '.git'));
  fs.writeFileSync(path.join(root, '.git', 'kvpv-auto-update.txt'), '"off"');
  assert.equal(require('../../live/update-approval.cjs').readAutoOptIn(root), false);
});

test('round142 scenario: quoted approval line still matches', () => {
  const { approvalDecision } = require('../../live/update-approval.cjs');
  const sha = 'b'.repeat(40);
  assert.equal(approvalDecision({ remoteHead: sha, approvedFileContent: '"' + sha + '"' }).approved, true);
});

test('round143 scenario: single-quoted approval matches', () => {
  const { approvalDecision } = require('../../live/update-approval.cjs');
  const sha = 'c'.repeat(40);
  assert.equal(approvalDecision({ remoteHead: sha, approvedFileContent: "'" + sha + "'" }).approved, true);
});

test('round144 scenario: single-quoted kill switch and node-path', () => {
  const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-ks-'));
  fs.mkdirSync(path.join(root, '.git'));
  fs.writeFileSync(path.join(root, '.git', 'kvpv-auto-update.txt'), "'off'");
  assert.equal(require('../../live/update-approval.cjs').readAutoOptIn(root), false);
  assert.equal(require('../../live/ops-state.cjs').nodePathDecision("'C:\\node\\node.exe'", true).ok, true);
});

test('round145 scenario: Launcher trims single quotes', () => {
  assert.ok(read('edge-addon/native/Launcher.cs').includes("','"));
});

test('round146 scenario: smart-quoted kill switch blocks', () => {
  const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-ks-'));
  fs.mkdirSync(path.join(root, '.git'));
  fs.writeFileSync(path.join(root, '.git', 'kvpv-auto-update.txt'), '“off”');
  assert.equal(require('../../live/update-approval.cjs').readAutoOptIn(root), false);
});

test('round147 scenario: smart-quoted node-path valid', () => {
  assert.equal(require('../../live/ops-state.cjs').nodePathDecision('“C:\\node\\node.exe”', true).ok, true);
});

test('round148 scenario: Launcher trims smart quotes', () => {
  assert.ok(read('edge-addon/native/Launcher.cs').includes('“'));
});

test('round149 scenario: kill switch trailing punctuation blocks', () => {
  const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-ks-'));
  fs.mkdirSync(path.join(root, '.git'));
  fs.writeFileSync(path.join(root, '.git', 'kvpv-auto-update.txt'), 'off.');
  assert.equal(require('../../live/update-approval.cjs').readAutoOptIn(root), false);
});

test('round150 scenario: approval trailing punctuation matches', () => {
  const { approvalDecision } = require('../../live/update-approval.cjs');
  const sha = 'd'.repeat(40);
  assert.equal(approvalDecision({ remoteHead: sha, approvedFileContent: sha + '.' }).approved, true);
});

test('round151 scenario: kill switch false/disabled blocks', () => {
  const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
  for (const v of ['false', 'disabled', 'tat']) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-ks-'));
    fs.mkdirSync(path.join(root, '.git'));
    fs.writeFileSync(path.join(root, '.git', 'kvpv-auto-update.txt'), v);
    assert.equal(require('../../live/update-approval.cjs').readAutoOptIn(root), false, v);
  }
});

test('round152 scenario: quoted env approval matches', () => {
  const { approvalDecision } = require('../../live/update-approval.cjs');
  const sha = 'e'.repeat(40);
  assert.equal(approvalDecision({ remoteHead: sha, env: { KVPV_APPROVED_UPDATE: '"' + sha + '"' } }).approved, true);
});

test('round153 scenario: remote trailing slash accepted', () => {
  const { isExpectedRemote } = require('../../live/update-approval.cjs');
  assert.equal(isExpectedRemote('https://github.com/Barish-crypto/KVPV.git/'), true);
  assert.equal(isExpectedRemote('https://github.com/Barish-crypto/KVPV/'), true);
  assert.equal(isExpectedRemote('https://github.com/evil/KVPV/'), false);
});

test('round154 scenario: ssh remote with port accepted', () => {
  const { isExpectedRemote } = require('../../live/update-approval.cjs');
  assert.equal(isExpectedRemote('ssh://git@github.com:22/Barish-crypto/KVPV.git'), true);
  assert.equal(isExpectedRemote('ssh://git@evil.com:22/Barish-crypto/KVPV.git'), false);
});

test('round155 audit: credential/query remote rejected', () => {
  const { isExpectedRemote } = require('../../live/update-approval.cjs');
  assert.equal(isExpectedRemote('https://user:pass@github.com/Barish-crypto/KVPV.git'), false);
  assert.equal(isExpectedRemote('https://github.com/Barish-crypto/KVPV.git?x=1'), false);
});

test('round156 scenario: git protocol remote accepted', () => {
  const { isExpectedRemote } = require('../../live/update-approval.cjs');
  assert.equal(isExpectedRemote('git://github.com/Barish-crypto/KVPV.git'), true);
});

test('round157 audit: plain http remote rejected', () => {
  assert.equal(require('../../live/update-approval.cjs').isExpectedRemote('http://github.com/Barish-crypto/KVPV.git'), false);
});

test('round158 scenario: https remote with port accepted', () => {
  assert.equal(require('../../live/update-approval.cjs').isExpectedRemote('https://github.com:443/Barish-crypto/KVPV.git'), true);
});

test('round159 scenario: git remote with port accepted', () => {
  assert.equal(require('../../live/update-approval.cjs').isExpectedRemote('git://github.com:9418/Barish-crypto/KVPV.git'), true);
});

test('round160 audit: remote variants matrix', () => {
  const { isExpectedRemote } = require('../../live/update-approval.cjs');
  const ok = ['https://github.com/Barish-crypto/KVPV', 'git@github.com:Barish-crypto/KVPV.git', 'ssh://git@github.com/Barish-crypto/KVPV'];
  const bad = ['https://github.com/Barish-crypto/KVPV2', 'https://github.com.evil.com/Barish-crypto/KVPV', 'file:///tmp/KVPV'];
  for (const u of ok) assert.equal(isExpectedRemote(u), true, u);
  for (const u of bad) assert.equal(isExpectedRemote(u), false, u);
});

test('round161 scenario: future reload stamp does not block', () => {
  const { extensionReloadDecision } = require('../../live/ops-state.cjs');
  const now = 1000000;
  assert.equal(extensionReloadDecision({ stamp: 'bbbbbbbbbbbbbbbb', storedStamp: 'aaaaaaaaaaaaaaaa', busy: false, lastReloadAt: now + 3600000, now }).action, 'reload');
});

test('round162 scenario: future busy stamp does not block forever', () => {
  const { extensionReloadDecision } = require('../../live/ops-state.cjs');
  const now = 1000000;
  assert.equal(extensionReloadDecision({ stamp: 'bbbbbbbbbbbbbbbb', storedStamp: 'aaaaaaaaaaaaaaaa', busy: true, busySince: now + 3600000, now }).action, 'reload');
});

test('round163 scenario: future stall history ignored', () => {
  const { stallReloadDecision } = require('../../live/ops-state.cjs');
  const now = 1000000;
  assert.equal(stallReloadDecision([now + 3600000, now + 3600000, now + 3600000], now).allowed, true);
});

test('round164 scenario: negative reconnect attempt clamped', () => {
  const { reconnectBackoff } = require('../../live/ops-state.cjs');
  assert.deepEqual(reconnectBackoff(-5), reconnectBackoff(0));
});

test('round165 scenario: future actor stamp reloads', () => {
  const { actorWatchdogDecision } = require('../../live/ops-state.cjs');
  const now = 1000000;
  assert.equal(actorWatchdogDecision({ lastActorAt: now + 3600000, now, history: [] }).action, 'reload');
});

test('round166 scenario: recovery future stamps incomplete', () => {
  const { recoveryTimeline } = require('../../live/ops-state.cjs');
  const r = recoveryTimeline({ stampAt: 1000, reloadAt: 2000, restoredAt: 3000, actorAt: 999999999 });
  assert.equal(r.complete, false);
});

test('round167 scenario: quarantine future stamp flagged', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  const now = Date.now();
  const r = opsHealthSummary({ failed: { sha: 'a'.repeat(40), at: new Date(now + 7200000).toISOString() }, now });
  assert.ok(r.line.includes('tương lai'));
});

test('round168 scenario: negative hostBoot flagged', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  assert.ok(opsHealthSummary({ hostBootMs: -5000 }).line.includes('hostBoot'));
});

test('round169 scenario: negative updateCycle flagged', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  assert.ok(opsHealthSummary({ updateCycleMs: -1 }).line.includes('updateCycle'));
});

test('round170 scenario: negative opsWriteFailures flagged', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  assert.ok(opsHealthSummary({ opsWriteFailures: -2 }).line.includes('ops-status'));
});

test('round171 audit: recoveryStats drops negatives', () => {
  const { recoveryStats } = require('../../live/ops-state.cjs');
  assert.deepEqual(recoveryStats([{ recoveryMs: -5 }, { recoveryMs: 100 }]), { count: 1, p50Ms: 100, maxMs: 100 });
});

test('round172 scenario: appendMsHistory drops negative', () => {
  const { appendMsHistory } = require('../../live/ops-state.cjs');
  assert.deepEqual(appendMsHistory([], -5, 1000), []);
});

test('round173 scenario: negative MAE blocks planner', () => {
  const { plannerLiveDecision } = require('../../live/ops-state.cjs');
  assert.equal(plannerLiveDecision({ effectiveSamples: 30, maeSamples: 20, maeMinutes: -1, evDelta: 5 }).enable, false);
});

test('round174 audit: NaN EV blocks planner', () => {
  const { plannerLiveDecision } = require('../../live/ops-state.cjs');
  assert.equal(plannerLiveDecision({ effectiveSamples: 30, maeSamples: 20, maeMinutes: 2, evDelta: NaN }).enable, false);
});

test('round175 scenario: infinite planner metrics blocked', () => {
  const { plannerLiveDecision } = require('../../live/ops-state.cjs');
  assert.equal(plannerLiveDecision({ effectiveSamples: Infinity, maeSamples: Infinity, maeMinutes: 2, evDelta: Infinity }).enable, false);
});

test('round176 audit: string planner metrics blocked', () => {
  const { plannerLiveDecision } = require('../../live/ops-state.cjs');
  assert.equal(plannerLiveDecision({ effectiveSamples: '30', maeSamples: '20', maeMinutes: '2', evDelta: '5' }).enable, false);
});

test('round177 audit: fractional planner samples sanitized', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  const s = buildOpsStatus({ at: 1000000, planner: { effectiveSamples: 20.5, maeSamples: 10.5, maeMinutes: 2, evDelta: 5 } });
  assert.equal(s.planner.effectiveSamples, 0);
  assert.equal(s.planner.maeSamples, 0);
});

test('round178 audit: fractional hostPid sanitized', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  assert.equal(buildOpsStatus({ at: 1000000, hostPid: 123.5 }).hostPid, null);
});

test('round179 scenario: pending timestamp bounded', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  const s = buildOpsStatus({ at: 1000000, pending: { sha: 'a'.repeat(40), at: 'x'.repeat(500) } });
  assert.ok(s.pending.at.length <= 40);
});

test('round180 audit: string autoOptIn not true', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  assert.equal(buildOpsStatus({ at: 1000000, autoOptIn: 'true' }).autoOptIn, false);
});

test('round181 scenario: non-hex extension stamp dropped', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  assert.equal(buildOpsStatus({ at: 1000000, extensionStamp: 'not-a-stamp!!' }).extensionStamp, '');
});

test('round182 scenario: non-hex diskBuild dropped', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  assert.equal(buildOpsStatus({ at: 1000000, diskBuild: 'hello-world!' }).diskBuild, '');
});

test('round183 scenario: non-hex commit dropped', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  assert.equal(buildOpsStatus({ at: 1000000, commit: 'not-a-commit!!' }).commit, '');
});

test('round184 scenario: unknown git check status dropped', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  assert.equal(buildOpsStatus({ at: 1000000, lastGitCheck: { status: 'weird!!', at: 1000000 } }).lastGitCheck.status, '');
});

test('round185 scenario: failed reason single line', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  const s = buildOpsStatus({ at: 1000000, failed: { sha: 'a'.repeat(40), reason: 'line1\nline2\rline3' } });
  assert.ok(!/[\r\n]/.test(s.failed.reason));
});

test('round186 scenario: unknown spawnError bounded', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  const r = opsHealthSummary({ spawnError: 'x'.repeat(500) });
  assert.ok(r.line.length <= 80);
});

test('round187 scenario: non-hex tabBuild no skew warn', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  assert.ok(!opsHealthSummary({ diskBuild: 'abcabcabcabc', tabBuilds: ['garbage!!'] }).line.includes('lệch build'));
});

test('round188 scenario: non-hex diskBuild no skew warn', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  assert.ok(!opsHealthSummary({ diskBuild: 'garbage!!', tabBuilds: ['abcabcabcabc'] }).line.includes('lệch build'));
});

test('round189 scenario: uppercase diskBuild normalized', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  assert.equal(buildOpsStatus({ at: 1000000, diskBuild: 'ABCABCABCABC' }).diskBuild, 'abcabcabcabc');
});

test('round190 scenario: uppercase commit normalized', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  assert.equal(buildOpsStatus({ at: 1000000, commit: 'ABCDEF1' }).commit, 'abcdef1');
});

test('round191 scenario: uppercase extension stamp normalized', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  assert.equal(buildOpsStatus({ at: 1000000, extensionStamp: 'ABCDEF0123456789' }).extensionStamp, 'abcdef0123456789');
});

test('round192 audit: shortSha uppercase normalized', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  assert.equal(buildOpsStatus({ at: 1000000, pending: { sha: 'A'.repeat(40) } }).pending.sha, 'a'.repeat(12));
});

test('round193 scenario: uppercase tabBuild no skew', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  assert.ok(!opsHealthSummary({ diskBuild: 'abcabcabcabc', tabBuilds: ['ABCABCABCABC'] }).line.includes('lệch build'));
});

test('round194 scenario: different uppercase tabBuild warns', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  assert.ok(opsHealthSummary({ diskBuild: 'abcabcabcabc', tabBuilds: ['DEFDEFDEFDEF'] }).line.includes('lệch build'));
});

test('round195 scenario: quarantine sha lowercase in health', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  assert.ok(opsHealthSummary({ failed: { sha: 'ABCDEF0123456789' } }).line.includes('abcdef012345'));
});

test('round196 audit: string failures sanitized', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  assert.equal(buildOpsStatus({ at: 1000000, failed: { sha: 'a'.repeat(40), failures: '3' } }).failed.failures, 1);
});

test('round197 audit: float failures sanitized', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  assert.equal(buildOpsStatus({ at: 1000000, failed: { sha: 'a'.repeat(40), failures: 2.5 } }).failed.failures, 1);
});

test('round198 scenario: huge failures bounded', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  assert.ok(buildOpsStatus({ at: 1000000, failed: { sha: 'a'.repeat(40), failures: 999999 } }).failed.failures <= 1000);
});

test('round199 scenario: huge opsWriteFailures bounded in line', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  assert.ok(opsHealthSummary({ opsWriteFailures: 999999 }).line.length < 80);
});

test('round200 summary: ops export surface intact', () => {
  const ops = require('../../live/ops-state.cjs');
  assert.ok(Object.keys(ops).length >= 25);
  assert.equal(typeof ops.plannerLiveDecision, 'function');
});

test('round201 scenario: huge hostPid null', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  assert.equal(buildOpsStatus({ at: 1000000, hostPid: 999999999 }).hostPid, null);
});

test('round202 audit: planner actor bounded', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  assert.equal(buildOpsStatus({ at: 1000000, planner: { actor: '1'.repeat(30) } }).planner.actor, null);
});

test('round203 scenario: huge planner samples bounded', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  assert.ok(buildOpsStatus({ at: 1000000, planner: { effectiveSamples: 999999999 } }).planner.effectiveSamples <= 1000000);
});

test('round204 scenario: huge mae/ev bounded', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  const p = buildOpsStatus({ at: 1000000, planner: { maeMinutes: 1e9, evDelta: 1e12 } }).planner;
  assert.ok(p.maeMinutes <= 10080 && Math.abs(p.evDelta) <= 1e6);
});

test('round205 scenario: huge cycle/boot ms null', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  const s = buildOpsStatus({ at: 1000000, updateCycleMs: 1e12, hostBootMs: 1e12 });
  assert.equal(s.updateCycleMs, null); assert.equal(s.hostBootMs, null);
});

test('round206 audit: huge at bounded', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  assert.ok(buildOpsStatus({ at: 1e15 }).at < 1e14);
});

test('round207 scenario: stale planner metrics warn in health', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  const now = 10000000;
  const h = opsHealthSummary({ now, planner: { at: now - 3600000, effectiveSamples: 30, maeSamples: 20, maeMinutes: 1, evDelta: 5 } });
  assert.ok(h.line.includes('planner chưa live'));
});

test('round208 scenario: future planner history no streak warn skip', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  const now = 10000000;
  const h = opsHealthSummary({ now, planner: { at: now, effectiveSamples: 30, maeSamples: 20, maeMinutes: 1, evDelta: 5 }, plannerHistory: [{ at: now + 3600000, enable: true }, { at: now + 3900000, enable: true }] });
  assert.ok(h.line.includes('streak'));
});

test('round209 scenario: huge recoveryMs ignored in stats', () => {
  const { recoveryStats } = require('../../live/ops-state.cjs');
  assert.equal(recoveryStats([{ recoveryMs: 1e12 }]).count, 0);
});

test('round210 scenario: huge recovery trend ignored', () => {
  const { recoveryTrend } = require('../../live/ops-state.cjs');
  const h = [0,1,2,3].map(i => ({ at: i * 1000, recoveryMs: i < 2 ? 1000 : 1e12 }));
  assert.equal(recoveryTrend(h, { now: 10000 }).level, 'insufficient');
});

test('round211 scenario: huge history ms dropped on load', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  assert.equal(buildOpsStatus({ at: 1000000, recoveryHistory: [{ recoveryMs: 1e12, at: 999000 }] }).recoveryHistory.length, 0);
});

test('round212 scenario: negative history at null', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  assert.equal(buildOpsStatus({ at: 1000000, recoveryHistory: [{ recoveryMs: 1000, at: -5 }] }).recoveryHistory[0].at, null);
});

test('round213 scenario: negative planner history dropped', () => {
  const { buildOpsStatus } = require('../../live/ops-state.cjs');
  assert.equal(buildOpsStatus({ at: 1000000, plannerHistory: [{ at: -5, enable: true }] }).plannerHistory.length, 0);
});

test('round214 scenario: append planner negative at ignored', () => {
  const { appendPlannerHistory } = require('../../live/ops-state.cjs');
  assert.equal(appendPlannerHistory([], { at: -5, enable: true }).length, 0);
});

test('round215 scenario: append recovery negative at now', () => {
  const { appendRecoveryHistory } = require('../../live/ops-state.cjs');
  assert.ok(appendRecoveryHistory([], { recoveryMs: 1000, at: -5 })[0].at > 0);
});

test('round216 scenario: appendMs negative at now', () => {
  const { appendMsHistory } = require('../../live/ops-state.cjs');
  assert.ok(appendMsHistory([], 1000, -5)[0].at > 0);
});

test('round217 scenario: huge recovery health none', () => {
  const { recoveryHealth } = require('../../live/ops-state.cjs');
  assert.equal(recoveryHealth({ recoveryMs: 1e12 }).level, 'none');
});

test('round218 scenario: negative ops status at stale', () => {
  const { opsStatusHealth } = require('../../live/ops-state.cjs');
  assert.equal(opsStatusHealth({ at: -5 }, 1000000).ok, false);
});

test('round219 scenario: spawnError newline one line', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  assert.ok(!opsHealthSummary({ spawnError: 'a\nb' }).line.includes('\n'));
});

test('round220 scenario: failed sha newline one line', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  assert.ok(!opsHealthSummary({ failed: { sha: 'abc\ndef' } }).line.includes('\n'));
});

test('round221 scenario: health line bounded', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  assert.ok(opsHealthSummary({ spawnError: 'x'.repeat(500), failed: { sha: 'a'.repeat(40) }, autoOptIn: false }).line.length <= 200);
});

test('round222 audit: warn line bounded', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  const h = opsHealthSummary({ now: 10000000, opsWriteFailures: 999999, hostBootMs: 999999, updateCycleMs: 999999, planner: {} });
  assert.ok(h.line.length <= 300);
});

test('round223 scenario: uppercase stamp same skip', () => {
  const { extensionReloadDecision } = require('../../live/ops-state.cjs');
  assert.equal(extensionReloadDecision({ stamp: 'ABCDEF0123456789', storedStamp: 'abcdef0123456789' }).action, 'skip');
});

test('round224 scenario: stamp whitespace same skip', () => {
  const { extensionReloadDecision } = require('../../live/ops-state.cjs');
  assert.equal(extensionReloadDecision({ stamp: ' abcdef0123456789 ', storedStamp: 'abcdef0123456789' }).action, 'skip');
});

test('round225 scenario: nonhex stamp no reload', () => {
  const { extensionReloadDecision } = require('../../live/ops-state.cjs');
  assert.equal(extensionReloadDecision({ stamp: 'garbage!!', storedStamp: 'abcdef0123456789' }).action, 'skip');
});

test('round226 scenario: nonhex stored stamp adopt', () => {
  const { extensionReloadDecision } = require('../../live/ops-state.cjs');
  assert.equal(extensionReloadDecision({ stamp: 'abcdef0123456789', storedStamp: 'garbage' }).action, 'adopt');
});

test('round227 scenario: background stamp normalize mirror', () => {
  const fs = require('node:fs');
  const bg = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(bg.includes("String(stamp||'').trim().toLowerCase()"));
});

test('round228 scenario: background future reloadAt no cooldown', () => {
  const fs = require('node:fs');
  const bg = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(bg.includes('const sinceReload=Date.now()-(storedState.kvpvExtensionReloadAt||0);'));
});

test('round229 scenario: background pending stamp clock skew', () => {
  const fs = require('node:fs');
  const bg = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(bg.includes('const pendingAge=Date.now()-pendingStampAt;'));
});

test('round230 scenario: background diskBuild normalize', () => {
  const fs = require('node:fs');
  const bg = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(bg.includes("diskBuild:/^[0-9a-f]{12}$/i.test"));
});

test('round231 scenario: background commit normalize', () => {
  const fs = require('node:fs');
  const bg = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(bg.includes("commit:/^[0-9a-f]{7,40}$/i.test"));
});

test('round232 scenario: background extensionStamp normalize', () => {
  const fs = require('node:fs');
  const bg = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(bg.includes("extensionStamp:/^[0-9a-f]{16}$/i.test"));
});

test('round233 scenario: background git status snake', () => {
  const fs = require('node:fs');
  const bg = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(bg.includes("status:/^[a-z_]{2,40}$/.test"));
});

test('round234 scenario: background opsHealth level enum', () => {
  const fs = require('node:fs');
  const bg = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(bg.includes("level:['ok','warn','bad'].includes"));
});

test('round235 scenario: background planner samples cap', () => {
  const fs = require('node:fs');
  const bg = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(bg.includes('Math.min(1000000,Math.max(0,Number(m.planner.effectiveSamples)||0))'));
});

test('round236 scenario: background mae ev cap', () => {
  const fs = require('node:fs');
  const bg = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(bg.includes('Math.min(10080,Math.max(0,m.planner.maeMinutes))'));
});

test('round237 scenario: background boot cycle bound', () => {
  const fs = require('node:fs');
  const bg = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(bg.includes('m.hostBootMs>=0&&m.hostBootMs<=600000'));
});

test('round238 scenario: background recovery p50 bound', () => {
  const fs = require('node:fs');
  const bg = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(bg.includes('m.recoveryStats.p50Ms>=0&&m.recoveryStats.p50Ms<=600000'));
});

test('round239 scenario: background pending sha hex', () => {
  const fs = require('node:fs');
  const bg = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(bg.includes("pending:/^[0-9a-f]{7,40}$/i.test"));
});

test('round240 scenario: background failed sha hex', () => {
  const fs = require('node:fs');
  const bg = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(bg.includes("failed:/^[0-9a-f]{7,40}$/i.test"));
});

test('round241 scenario: background health line one line', () => {
  const fs = require('node:fs');
  const bg = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(bg.includes("line:m.opsHealth.line.replace(/[\\r\\n]+/g,' ')"));
});

test('round242 scenario: background git at bound', () => {
  const fs = require('node:fs');
  const bg = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(bg.includes('at:Number.isFinite(m.lastGitCheck.at)&&m.lastGitCheck.at>=0'));
});

test('round243 scenario: popup boot bound', () => {
  const fs = require('node:fs');
  const p = fs.readFileSync(new URL('../../edge-addon/popup.js', import.meta.url), 'utf8');
  assert.ok(p.includes('r.hostBootMs>=0&&r.hostBootMs<=600000'));
});

test('round244 scenario: popup planner bound', () => {
  const fs = require('node:fs');
  const p = fs.readFileSync(new URL('../../edge-addon/popup.js', import.meta.url), 'utf8');
  assert.ok(p.includes('r.planner.maeMinutes>=0&&r.planner.maeMinutes<=10080'));
});

test('round245 scenario: popup recovery bound', () => {
  const fs = require('node:fs');
  const p = fs.readFileSync(new URL('../../edge-addon/popup.js', import.meta.url), 'utf8');
  assert.ok(p.includes('r.recovery.recoveryMs>=0&&r.recovery.recoveryMs<=600000'));
});

test('round246 scenario: popup samples cap', () => {
  const fs = require('node:fs');
  const p = fs.readFileSync(new URL('../../edge-addon/popup.js', import.meta.url), 'utf8');
  assert.ok(p.includes('Math.min(1000000,Math.max(0,Number(r.planner.effectiveSamples)||0))'));
});

test('round247 scenario: dashboard health now', () => {
  const fs = require('node:fs');
  const d = fs.readFileSync(new URL('../../dashboard/server.cjs', import.meta.url), 'utf8');
  assert.ok(d.includes('opsHealthSummary({ ...ops, now: Date.now() })'));
});

test('round248 scenario: doctor health now', () => {
  const fs = require('node:fs');
  const d = fs.readFileSync(new URL('../../live/doctor.cjs', import.meta.url), 'utf8');
  assert.ok(d.includes('opsHealthSummary({ ...ops, now: Date.now() })'));
});

test('round249 scenario: doctor streak now', () => {
  const fs = require('node:fs');
  const d = fs.readFileSync(new URL('../../live/doctor.cjs', import.meta.url), 'utf8');
  assert.ok(d.includes('plannerReadyStreak(ops.plannerHistory, 180000, Date.now())'));
});

test('round250 scenario: doctor trends now', () => {
  const fs = require('node:fs');
  const d = fs.readFileSync(new URL('../../live/doctor.cjs', import.meta.url), 'utf8');
  assert.ok(d.includes('recoveryTrend(ops && ops.recoveryHistory, { now: Date.now() })'));
});

test('round251 scenario: host trend now', () => {
  const fs = require('node:fs');
  const h = fs.readFileSync(new URL('../../edge-addon/native/host.cjs', import.meta.url), 'utf8');
  assert.ok(h.includes('recoveryTrend:recoveryTrend(recoveryHistory,{now:Date.now()})'));
});

test('round252 audit: trend default now', () => {
  const { recoveryTrend } = require('../../live/ops-state.cjs');
  assert.equal(recoveryTrend([]).level, 'insufficient');
});

test('round253 audit: kill switch bat', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../TAT_TU_CAP_NHAT.bat', import.meta.url), 'utf8');
  assert.ok(b.includes('kvpv-auto-update.txt') && b.includes('echo 0'));
});

test('round254 audit: enable bat', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../BAT_BAT_TU_CAP_NHAT.bat', import.meta.url), 'utf8');
  assert.ok(b.includes('kvpv-auto-update.txt'));
});

test('round255 audit: approve bat', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../DUYET_CAP_NHAT.bat', import.meta.url), 'utf8');
  assert.ok(b.includes('approve-update.cjs'));
});

test('round256 audit: chrome throttle bat', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../MO_CHROME_CHONG_THROTTLE.bat', import.meta.url), 'utf8');
  assert.ok(b.includes('--disable-background-timer-throttling'));
  assert.ok(!b.includes('taskkill'));
});

test('round257 audit: edge bat', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../MO_EDGE_CHONG_THROTTLE.bat', import.meta.url), 'utf8');
  assert.ok(!b.includes('taskkill'));
});

test('round258 audit: dashboard bat', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../OPEN_DASHBOARD.bat', import.meta.url), 'utf8');
  assert.ok(b.includes('8765') || b.includes('dashboard'));
});

test('round259 audit: install chrome bat', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../CAI_DONG_BO_CHROME.bat', import.meta.url), 'utf8');
  assert.ok(b.includes('install.ps1') && b.includes('chrome://extensions'));
});

test('round260 audit: sync bats', () => {
  const fs = require('node:fs');
  const a = fs.readFileSync(new URL('../../CAI_GITHUB_AUTO_SYNC.bat', import.meta.url), 'utf8');
  const b = fs.readFileSync(new URL('../../TAT_GITHUB_AUTO_SYNC.bat', import.meta.url), 'utf8');
  assert.ok(a.length > 10 && b.length > 10);
});

test('round261 audit: accounts example placeholder', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../kvpv-accounts.example.bat', import.meta.url), 'utf8');
  assert.ok(b.includes('DIEN_GG_ID'));
});

test('round262 audit: gitignore local', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../.gitignore', import.meta.url), 'utf8');
  assert.ok(b.includes('local'));
});

test('round263 audit: manifest mv3', () => {
  const fs = require('node:fs');
  const m = JSON.parse(fs.readFileSync(new URL('../../edge-addon/manifest.json', import.meta.url), 'utf8'));
  assert.equal(m.manifest_version, 3);
  assert.equal(m.permissions.length, 5);
});

test('round264 audit: popup html', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/popup.html', import.meta.url), 'utf8');
  assert.ok(b.includes('popup.js'));
});

test('round265 audit: package scripts', () => {
  const fs = require('node:fs');
  const p = JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
  assert.equal(p.scripts.build, 'node build.cjs');
});

test('round266 audit: monitor ops', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../monitor-local.cjs', import.meta.url), 'utf8');
  assert.ok(b.includes('ops'));
});

test('round267 audit: build manifest', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../build.cjs', import.meta.url), 'utf8');
  assert.ok(b.includes('MANIFEST'));
});

test('round268 audit: protocol cap', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/native/protocol.cjs', import.meta.url), 'utf8');
  assert.ok(b.length > 100);
});

test('round269 audit: uninstall ps1', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/native/uninstall.ps1', import.meta.url), 'utf8');
  assert.ok(b.length > 50);
});

test('round270 summary: ops exports', () => {
  const o = require('../../live/ops-state.cjs');
  assert.ok(Object.keys(o).length >= 25);
});

test('round271 audit: ssh trailing slash', () => {
  const { isExpectedRemote } = require('../../live/update-approval.cjs');
  assert.equal(isExpectedRemote('ssh://git@github.com/Barish-crypto/KVPV.git/'), true);
  assert.equal(isExpectedRemote('git@github.com:Barish-crypto/KVPV'), true);
});

test('round272 audit: uppercase remote', () => {
  const { isExpectedRemote } = require('../../live/update-approval.cjs');
  assert.equal(isExpectedRemote('HTTPS://GITHUB.COM/Barish-crypto/KVPV.git'), true);
});

test('round273 scenario: quoted remote', () => {
  const { isExpectedRemote } = require('../../live/update-approval.cjs');
  assert.equal(isExpectedRemote('"https://github.com/Barish-crypto/KVPV.git"'), true);
});

test('round274 audit: smart quoted remote', () => {
  const { isExpectedRemote } = require('../../live/update-approval.cjs');
  assert.equal(isExpectedRemote('“https://github.com/Barish-crypto/KVPV.git”'), true);
});

test('round275 audit: whitespace remote', () => {
  const { isExpectedRemote } = require('../../live/update-approval.cjs');
  assert.equal(isExpectedRemote(' https://github.com/Barish-crypto/KVPV.git '), true);
});

test('round276 audit: foreign remote blocked', () => {
  const { isExpectedRemote } = require('../../live/update-approval.cjs');
  assert.equal(isExpectedRemote('https://github.com/other/KVPV.git'), false);
});

test('round277 audit: clean stale tmp', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/native/host.cjs', import.meta.url), 'utf8');
  assert.ok(b.includes('cleanStaleTmp'));
});

test('round278 audit: repair host manifest', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/native/host.cjs', import.meta.url), 'utf8');
  assert.ok(b.includes('repairHostManifest'));
});

test('round279 audit: repair registry', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/native/host.cjs', import.meta.url), 'utf8');
  assert.ok(b.includes('repairRegistry'));
});

test('round280 summary: planner gate', () => {
  const { plannerLiveDecision } = require('../../live/ops-state.cjs');
  assert.equal(typeof plannerLiveDecision, 'function');
});

test('round281 audit: repair node path', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/native/host.cjs', import.meta.url), 'utf8');
  assert.ok(b.includes('repairNodePath'));
});

test('round282 audit: host heartbeat', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/native/host.cjs', import.meta.url), 'utf8');
  assert.ok(b.includes('heartbeat'));
});

test('round283 audit: checkGit', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/native/host.cjs', import.meta.url), 'utf8');
  assert.ok(b.includes('checkGit'));
});

test('round284 audit: emitFull', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/native/host.cjs', import.meta.url), 'utf8');
  assert.ok(b.includes('emitFull'));
});

test('round285 audit: background alarms', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('alarms'));
});

test('round286 audit: background debugger', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('debugger'));
});

test('round287 audit: connectNative', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('connectNative'));
});

test('round288 audit: background storage', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('storage.local'));
});

test('round289 audit: badge text', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('setBadgeText'));
});

test('round290 summary: health summary', () => {
  const { opsHealthSummary } = require('../../live/ops-state.cjs');
  assert.equal(typeof opsHealthSummary, 'function');
});

test('round291 audit: runtime reload', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('runtime.reload'));
});

test('round292 audit: page reload', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('Page.reload'));
});

test('round293 audit: keepAwake lifecycle', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../live/core.cjs', import.meta.url), 'utf8');
  assert.ok(b.includes('Page.setWebLifecycleState'));
});

test('round294 audit: idle override', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../live/core.cjs', import.meta.url), 'utf8');
  assert.ok(b.includes('Emulation.setIdleOverride'));
});

test('round295 audit: autoDiscardable false', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('autoDiscardable'));
});

test('round296 audit: attachConsent', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('attachConsent'));
});

test('round297 audit: desired tabs', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('desired'));
});

test('round298 audit: stall watchdog', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('stall'));
});

test('round299 audit: js dialog', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('javascriptDialog'));
});

test('round300 summary: reload decision', () => {
  const { extensionReloadDecision } = require('../../live/ops-state.cjs');
  assert.equal(typeof extensionReloadDecision, 'function');
});

test('round301 audit: onDisconnect', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('onDisconnect'));
});

test('round302 audit: onStartup', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('onStartup'));
});

test('round303 audit: onInstalled', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('onInstalled'));
});

test('round304 audit: onMessage', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('onMessage'));
});

test('round305 audit: tabs onRemoved', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('onRemoved'));
});

test('round306 audit: tabs onUpdated', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(!b.includes('onUpdated')); // rediscover via alarm/pump, not tabs.onUpdated
});

test('round307 audit: onAlarm', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('onAlarm'));
});

test('round308 audit: debugger onDetach', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('onDetach'));
});

test('round309 audit: debugger onEvent', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('onEvent'));
});

test('round310 summary: recovery health', () => {
  const { recoveryHealth } = require('../../live/ops-state.cjs');
  assert.equal(typeof recoveryHealth, 'function');
});

test('round311 audit: pump', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('pump'));
});

test('round312 audit: sync', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('sync'));
});

test('round313 audit: debugger attach', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('debugger.attach'));
});

test('round314 audit: debugger detach', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('debugger.detach'));
});

test('round315 audit: sendCommand', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('sendCommand'));
});

test('round316 audit: Runtime.evaluate', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('Runtime.evaluate'));
});

test('round317 audit: Page.enable', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8');
  assert.ok(b.includes('Page.enable'));
});

test('round318 audit: Target in core', () => {
  const fs = require('node:fs');
  const b = fs.readFileSync(new URL('../../live/core.cjs', import.meta.url), 'utf8');
  assert.ok(b.includes('Target.'));
});
