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

if (process.platform === 'win32') {
  let reg = null;
  try {
    reg = execFileSync('reg', ['query', 'HKCU\\Software\\Microsoft\\Edge\\NativeMessagingHosts\\com.kvpv.localwatch', '/ve'],
      { encoding: 'utf8', timeout: 10000 });
  } catch (_) {}
  check('Native host registry (Edge)', !!reg, reg ? 'đã đăng ký' : 'chưa đăng ký',
    'Chạy edge-addon\\native\\install.ps1');
} else {
  console.log('SKIP Native host registry — chỉ kiểm tra trên Windows/Edge');
}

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
  if (sync.pending) console.log('INFO Chờ phê duyệt commit ' + sync.pending.sha.slice(0, 12) + ' — chạy DUYET_CAP_NHAT.bat');
  if (sync.failed) console.log('INFO Commit ' + sync.failed.sha.slice(0, 12) + ' đang quarantine: ' + sync.failed.reason);
} catch (_) {}

console.log(failures ? '\n' + failures + ' mục FAIL — sửa theo dòng fix ở trên.' : '\nTất cả OK.');
process.exitCode = failures ? 1 : 0;
