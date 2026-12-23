/* One-command install/health check: node live/doctor.cjs [--fix]
 * Read-only by default. --fix runs the bounded self-repairs (host-manifest
 * origins/path, node-path.txt, own HKCU registry keys) then re-checks. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
if (process.argv.includes('--fix')) {
  const { repairHostManifest, extensionIdFromKey, nodePathDecision, registryRepairDecision, fixPlan } = require('./ops-state.cjs');
  const nativeDir = path.join(ROOT, 'edge-addon', 'native');
  const manifestFile = path.join(nativeDir, 'host-manifest.json');
  let manifestChanged = false, repairedManifest = null;
  try {
    const ext = JSON.parse(fs.readFileSync(path.join(ROOT, 'edge-addon', 'manifest.json'), 'utf8').replace(/^\uFEFF/, ''));
    const current = JSON.parse(fs.readFileSync(manifestFile, 'utf8').replace(/^\uFEFF/, ''));
    const result = repairHostManifest(current, extensionIdFromKey(ext.key), path.join(nativeDir, 'KvpvNativeHost.exe'));
    manifestChanged = result.changed; repairedManifest = result.manifest;
  } catch (_) {}
  const nodePathFile = path.join(nativeDir, 'node-path.txt');
  let nodeContent = ''; try { nodeContent = fs.readFileSync(nodePathFile, 'utf8'); } catch (_) {}
  const nodePathOk = nodePathDecision(nodeContent, nodeContent.trim() ? fs.existsSync(nodeContent.trim()) : false).ok;
  const registryKeys = process.platform === 'win32' ? [
    'HKCU\\Software\\Google\\Chrome\\NativeMessagingHosts\\com.kvpv.localwatch',
    'HKCU\\Software\\Microsoft\\Edge\\NativeMessagingHosts\\com.kvpv.localwatch'] : [];
  const registry = registryKeys.map(key => {
    let value = '';
    try {
      const out = execFileSync('reg', ['query', key, '/ve'], { encoding: 'utf8', timeout: 10000 });
      const match = out.match(/REG_SZ\s+(.+)/); value = match ? match[1].trim() : '';
    } catch (_) {}
    return registryRepairDecision({ currentValue: value, expectedPath: manifestFile }).action;
  });
  const plan = fixPlan({ manifestChanged, nodePathOk, registry });
  console.log('doctor --fix plan: ' + (plan.length ? plan.join(', ') : '(không cần sửa)'));
  if (plan.includes('host_manifest') && repairedManifest) {
    fs.writeFileSync(manifestFile, JSON.stringify(repairedManifest, null, 2));
    console.log('FIX  host-manifest.json');
  }
  if (plan.includes('node_path')) {
    if (/node\.exe$/i.test(process.execPath)) {
      fs.writeFileSync(nodePathFile, process.execPath);
      console.log('FIX  node-path.txt -> ' + process.execPath);
    } else console.log('SKIP node-path.txt (doctor không chạy bằng node.exe Windows)');
  }
  if (plan.includes('registry')) registryKeys.forEach((key, i) => {
    if (registry[i] !== 'repair') return;
    try {
      execFileSync('reg', ['add', key, '/ve', '/t', 'REG_SZ', '/d', manifestFile, '/f'], { timeout: 10000 });
      console.log('FIX  registry ' + key);
    } catch (e) { console.log('FAIL registry ' + key + ': ' + e.message); }
  });
}
let failures = 0;
function check(name, ok, detail, fix) {
  console.log((ok ? 'OK   ' : 'FAIL ') + name + (detail ? ' — ' + detail : ''));
  if (!ok) { failures++; if (fix) console.log('     fix: ' + fix); }
}
function version(cmd, args) {
  try { return execFileSync(cmd, args, { encoding: 'utf8', timeout: 10000 }).trim().split('\n')[0]; }
  catch (_) { return null; }
}

const nodeMajor = Number(process.versions.node.split('.')[0]);
check('Node >= 22', nodeMajor >= 22, process.version, 'Cài Node 22+ từ nodejs.org');
check('git', !!version('git', ['--version']), version('git', ['--version']) || 'không thấy git', 'Cài Git for Windows');
const cargo = version(process.platform === 'win32'
  ? path.join(process.env.USERPROFILE || '', '.cargo', 'bin', 'cargo.exe') : 'cargo', ['--version']);
check('cargo (build Rust/WASM)', !!cargo, cargo || 'không thấy cargo', 'Cài Rust: https://rustup.rs rồi: rustup target add wasm32-unknown-unknown');

try {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'MANIFEST.json'), 'utf8').replace(/^\uFEFF/, ''));
  const crypto = require('node:crypto');
  const sha = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex');
  const okFull = sha('KVPV_V1_FULL.js') === manifest.sha256;
  const okEsm = sha('KVPV_V1_ESM.js') === manifest.extension?.sha256;
  check('Bundle trên đĩa', okFull && okEsm, 'FULL ' + manifest.buildId + (okFull ? ' sha OK' : ' sha LỆCH') + ' · ESM ' + (manifest.extension?.buildId || '?') + (okEsm ? ' sha OK' : ' sha LỆCH'),
    'Chạy: npm run build');
} catch (e) { check('Bundle trên đĩa', false, e.message, 'Chạy: npm run build'); }

try {
  const core = fs.readFileSync(path.join(ROOT, 'edge-addon', 'core.js'), 'utf8');
  check('Extension core export', core.includes('gameTabCandidates'), '', 'Chạy: node build-edge-addon.cjs rồi reload extension');
} catch (e) { check('Extension core', false, e.message, 'Chạy: node build-edge-addon.cjs'); }

try {
  const { manifestPermissionAudit } = require('./ops-state.cjs');
  const extManifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'edge-addon', 'manifest.json'), 'utf8').replace(/^\uFEFF/, ''));
  const audit = manifestPermissionAudit(extManifest.permissions);
  check('Quyền extension tối thiểu', audit.ok,
    audit.ok ? extManifest.permissions.join(', ')
      : 'thừa: ' + (audit.extra.join(', ') || '-') + ' · thiếu: ' + (audit.missing.join(', ') || '-'),
    'Đưa permissions về đúng 5 quyền code đang dùng');
} catch (_) {}

try {
  const { nodePathDecision } = require('./ops-state.cjs');
  const nodePathFile = path.join(ROOT, 'edge-addon', 'native', 'node-path.txt');
  let content = '';
  try { content = fs.readFileSync(nodePathFile, 'utf8'); } catch (_) {}
  const decision = nodePathDecision(content, content.trim() ? fs.existsSync(content.trim()) : false);
  if (!content) console.log('INFO node-path.txt: chưa có (install.ps1 sinh khi cài)');
  else check('node-path.txt', decision.ok, decision.ok ? decision.path : decision.reason,
    'Chạy lại CAI_DONG_BO_CHROME.bat để ghi lại đường dẫn node.exe');
} catch (_) {}

try {
  // Native host manifest must allow exactly our extension ID, or Chrome
  // silently refuses the native connection and auto-update never runs.
  const { extensionIdFromKey } = require('./ops-state.cjs');
  const expectedId = extensionIdFromKey(
    JSON.parse(fs.readFileSync(path.join(ROOT, 'edge-addon', 'manifest.json'), 'utf8').replace(/^\uFEFF/, '')).key);
  const hostManifest = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'edge-addon', 'native', 'host-manifest.json'), 'utf8').replace(/^\uFEFF/, ''));
  const origins = Array.isArray(hostManifest.allowed_origins) ? hostManifest.allowed_origins : [];
  check('Native host allowed_origins', !!expectedId && origins.includes('chrome-extension://' + expectedId + '/'),
    origins.join(', ') || 'rỗng',
    'Chạy lại CAI_DONG_BO_CHROME.bat để sinh host-manifest đúng extension ID');
} catch (_) {
  console.log('INFO Native host allowed_origins: chưa có host-manifest.json (install.ps1 sinh khi cài)');
}

if (process.platform === 'win32') {
  // Abigail plays in Chrome since 2026-12-19; Edge registration is a bonus.
  const regQuery = key => {
    try {
      return execFileSync('reg', ['query', key, '/ve'], { encoding: 'utf8', timeout: 10000 });
    } catch (_) { return null; }
  };
  const chromeReg = regQuery('HKCU\\Software\\Google\\Chrome\\NativeMessagingHosts\\com.kvpv.localwatch');
  const edgeReg = regQuery('HKCU\\Software\\Microsoft\\Edge\\NativeMessagingHosts\\com.kvpv.localwatch');
  check('Native host registry (Chrome)', !!chromeReg, chromeReg ? 'đã đăng ký' : 'chưa đăng ký',
    'Chạy CAI_DONG_BO_CHROME.bat');
  console.log('INFO Native host registry (Edge): ' + (edgeReg ? 'đã đăng ký' : 'chưa đăng ký (không bắt buộc)'));

  // Which Chrome profiles actually have the unpacked extension loaded?
  // Read-only scan of each profile's Secure Preferences.
  try {
    const { findUnpackedExtension, extensionIdFromKey } = require('./ops-state.cjs');
    const userData = path.join(process.env.LOCALAPPDATA || '', 'Google', 'Chrome', 'User Data');
    const expected = path.join(ROOT, 'edge-addon');
    let expectedId = null;
    try { expectedId = extensionIdFromKey(JSON.parse(fs.readFileSync(path.join(expected, 'manifest.json'), 'utf8').replace(/^\uFEFF/, '')).key); } catch (_) {}
    const loaded = [];
    for (const name of fs.readdirSync(userData)) {
      if (name !== 'Default' && !/^Profile \d+$/.test(name)) continue;
      try {
        const prefs = JSON.parse(fs.readFileSync(path.join(userData, name, 'Secure Preferences'), 'utf8').replace(/^\uFEFF/, ''));
        const hit = findUnpackedExtension(prefs, expected);
        if (hit.found) loaded.push(name + (hit.enabled ? '' : ' (đang tắt)')
          + (expectedId && hit.id !== expectedId ? ' (ID lệch manifest key!)' : ''));
      } catch (_) {}
    }
    check('Extension trong profile Chrome', loaded.some(n => !n.includes('đang tắt')),
      loaded.length ? 'đã nạp ở: ' + loaded.join(', ') : 'chưa profile nào nạp ' + expected,
      'Chạy CAI_DONG_BO_CHROME.bat rồi Load unpacked trong đúng profile chơi game');
  } catch (_) {
    console.log('INFO Extension trong profile Chrome: không đọc được User Data');
  }
} else {
  console.log('SKIP Native host registry — chỉ kiểm tra trên Windows');
}

try {
  const { opsStatusHealth, recoveryStats, recoveryTrend } = require('./ops-state.cjs');
  let ops = null;
  try { ops = JSON.parse(fs.readFileSync(path.join(ROOT, '.kvpv-live', 'ops-status.json'), 'utf8').replace(/^\uFEFF/, '')); } catch (_) {}
  if (!ops) {
    try { ops = JSON.parse(fs.readFileSync(path.join(ROOT, '.kvpv-live', 'host-status.json'), 'utf8').replace(/^\uFEFF/, '')); } catch (_) {}
  }
  try {
    const tmpLeftover = fs.readdirSync(path.join(ROOT, '.kvpv-live')).filter(f => f.endsWith('.tmp'));
    if (tmpLeftover.length) console.log('INFO File tạm còn sót (ghi atomic bị cắt): ' + tmpLeftover.join(', '));
  } catch (_) {}
  const health = opsStatusHealth(ops);
  if (!ops) console.log('INFO Ops status: chưa có (host chưa chạy lần nào — gắn đồng bộ tab game một lần)');
  else check('Ops status (native host)', health.ok,
    health.ok ? 'host sống · ' + (health.reason === 'auto_opt_in' ? 'tự cập nhật đang bật (mặc định)' : 'tự cập nhật đang tắt bằng kill-switch')
      : 'không khoẻ: ' + health.reason,
    health.reason.startsWith('spawn_error')
      ? 'Cài lại native host: CAI_DONG_BO_CHROME.bat'
      : 'Mở tab game + gắn đồng bộ để host chạy, hoặc kiểm tra extension');
  const stats = recoveryStats(ops && ops.recoveryHistory);
  if (stats.count) console.log('INFO Hồi phục extension: ' + stats.count + ' lần gần nhất · p50 '
    + Math.round(stats.p50Ms / 1000) + 's · max ' + Math.round(stats.maxMs / 1000) + 's'
    + (stats.maxMs > 120000 ? ' · có lần vượt ngưỡng 120s' : ''));
  if (ops && Number.isFinite(ops.updateCycleMs)) {
    const cycleStats = recoveryStats(ops.updateCycleHistory);
    console.log('INFO Chu kỳ cập nhật gần nhất (checkGit→merge→build→inject): '
      + Math.round(ops.updateCycleMs / 1000) + 's'
      + (cycleStats.count ? ' · p50 ' + Math.round(cycleStats.p50Ms / 1000) + 's · max '
        + Math.round(cycleStats.maxMs / 1000) + 's (' + cycleStats.count + ' lần)' : ''));
  }
  if (ops && Number.isFinite(ops.hostBootMs)) {
    const bootStats = recoveryStats(ops.hostBootHistory);
    const bootTrend = recoveryTrend(ops.hostBootHistory, { minWarnMs: 60000, now: Date.now() });
    console.log((ops.hostBootMs > 120000 ? 'WARN ' : 'INFO ') + 'Host start→emitFull đầu tiên: '
      + Math.round(ops.hostBootMs / 1000) + 's'
      + (bootStats.count ? ' · p50 ' + Math.round(bootStats.p50Ms / 1000) + 's · max '
        + Math.round(bootStats.maxMs / 1000) + 's (' + bootStats.count + ' lần)' : '')
      + (bootTrend.level === 'warn' ? ' · đang chậm dần' : ''));
  }
  try {
    const { opsHealthSummary } = require('./ops-state.cjs');
    const health = opsHealthSummary({ ...ops, now: Date.now() });
    console.log((health.level === 'bad' ? 'FAIL ' : health.level === 'warn' ? 'WARN ' : 'OK   ')
      + 'Ops health — ' + health.line);
    if (health.level === 'bad') failures++;
  } catch (_) {}
  try {
    const { plannerLiveDecision, plannerReadyStreak } = require('./ops-state.cjs');
    if (ops && ops.planner) {
      const decision = plannerLiveDecision({ ...ops.planner, quarantined: !!ops.failed, autoUpdateOff: ops.autoOptIn === false, now: Date.now() });
      const streak = plannerReadyStreak(ops.plannerHistory, 180000, Date.now());
      console.log((decision.enable && streak.ready ? 'OK   ' : 'WARN ') + 'Planner live — '
        + (decision.enable
          ? (streak.ready ? 'đủ điều kiện + streak ≥3 phút' : 'đủ điều kiện, chờ streak 3 phút (đang ' + Math.round(streak.spanMs / 1000) + 's)')
          : decision.reasons.join(' · ')));
    } else {
      console.log('INFO Planner live: chưa có metrics thật (shadow đang gom mẫu)');
    }
  } catch (_) {}
  const cycleTrend = recoveryTrend(ops && ops.updateCycleHistory, { minWarnMs: 180000, now: Date.now() });
  if (cycleTrend.level === 'warn') console.log('WARN Chu kỳ cập nhật đang chậm dần: p50 gần đây '
    + Math.round(cycleTrend.recentP50Ms / 1000) + 's so với trước ' + Math.round(cycleTrend.olderP50Ms / 1000) + 's');
  const trend = recoveryTrend(ops && ops.recoveryHistory, { now: Date.now() });
  if (trend.level === 'warn') console.log('WARN Hồi phục đang xấu dần: p50 gần đây '
    + Math.round(trend.recentP50Ms / 1000) + 's so với trước ' + Math.round(trend.olderP50Ms / 1000) + 's');
} catch (_) {}

for (const lock of ['update.lock', 'maintenance.lock', 'git-auto-sync.pid']) {
  const file = path.join(ROOT, '.kvpv-live', lock);
  try {
    const ageMin = Math.round((Date.now() - fs.statSync(file).mtimeMs) / 60000);
    check('Lock ' + lock, ageMin < 30, 'tuổi ' + ageMin + ' phút',
      'Lock mồ côi: xoá .kvpv-live\\' + lock + ' nếu không có updater nào đang chạy');
  } catch (_) { /* absent = fine */ }
}

try {
  const { readSyncState } = require('./update-approval.cjs');
  const sync = readSyncState(ROOT);
  const { readAutoOptIn } = require('./update-approval.cjs');
  console.log('INFO Tự cập nhật: ' + (readAutoOptIn(ROOT) ? 'ĐANG BẬT (mặc định; tắt: TAT_TU_CAP_NHAT.bat)' : 'ĐANG TẮT bằng kill-switch (bật: BAT_BAT_TU_CAP_NHAT.bat)'));
  if (sync.pending) {
    const pendingAge = Date.parse(sync.pending.at || '');
    const age = Number.isFinite(pendingAge) ? ' (đã ' + Math.max(0, Math.round((Date.now() - pendingAge) / 3600000)) + ' giờ)' : '';
    console.log('INFO Chờ phê duyệt commit ' + sync.pending.sha.slice(0, 12) + age + ' — chạy DUYET_CAP_NHAT.bat');
  }
  if (sync.failed) console.log('INFO Commit ' + sync.failed.sha.slice(0, 12) + ' đang quarantine: ' + sync.failed.reason);
} catch (_) {}

console.log(failures ? '\n' + failures + ' mục FAIL — sửa theo dòng fix ở trên.' : '\nTất cả OK.');
process.exitCode = failures ? 1 : 0;
