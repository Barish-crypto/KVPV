/* One-command install/health check: node live/doctor.cjs
 * Read-only. Reports each prerequisite with the exact fix when missing,
 * instead of leaving first-install failures silent. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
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
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'MANIFEST.json'), 'utf8'));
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
  // Native host manifest must allow exactly our extension ID, or Chrome
  // silently refuses the native connection and auto-update never runs.
  const { extensionIdFromKey } = require('./ops-state.cjs');
  const expectedId = extensionIdFromKey(
    JSON.parse(fs.readFileSync(path.join(ROOT, 'edge-addon', 'manifest.json'), 'utf8')).key);
  const hostManifest = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'edge-addon', 'native', 'host-manifest.json'), 'utf8'));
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
    try { expectedId = extensionIdFromKey(JSON.parse(fs.readFileSync(path.join(expected, 'manifest.json'), 'utf8')).key); } catch (_) {}
    const loaded = [];
    for (const name of fs.readdirSync(userData)) {
      if (name !== 'Default' && !/^Profile \d+$/.test(name)) continue;
      try {
        const prefs = JSON.parse(fs.readFileSync(path.join(userData, name, 'Secure Preferences'), 'utf8'));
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
  try { ops = JSON.parse(fs.readFileSync(path.join(ROOT, '.kvpv-live', 'ops-status.json'), 'utf8')); } catch (_) {}
  if (!ops) {
    try { ops = JSON.parse(fs.readFileSync(path.join(ROOT, '.kvpv-live', 'host-status.json'), 'utf8')); } catch (_) {}
  }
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
  if (ops && Number.isFinite(ops.updateCycleMs)) console.log('INFO Chu kỳ cập nhật gần nhất (checkGit→merge→build→inject): '
    + Math.round(ops.updateCycleMs / 1000) + 's');
  const trend = recoveryTrend(ops && ops.recoveryHistory);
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
  console.log('INFO Tự cập nhật: ' + (readAutoOptIn(ROOT) ? 'ĐANG BẬT mặc định (tắt: TAT_TU_CAP_NHAT.bat)' : 'ĐÃ TẮT bằng kill switch — git pull tay / duyệt từng commit (bật lại: BAT_BAT_TU_CAP_NHAT.bat)'));
  if (sync.pending) console.log('INFO Chờ phê duyệt commit ' + sync.pending.sha.slice(0, 12) + ' — chạy DUYET_CAP_NHAT.bat');
  if (sync.failed) console.log('INFO Commit ' + sync.failed.sha.slice(0, 12) + ' đang quarantine: ' + sync.failed.reason);
} catch (_) {}

console.log(failures ? '\n' + failures + ' mục FAIL — sửa theo dòng fix ở trên.' : '\nTất cả OK.');
process.exitCode = failures ? 1 : 0;
