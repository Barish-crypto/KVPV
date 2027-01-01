/* One-tap approval for a pending KVPV update.
 * Reads .kvpv-live/pending-update.json, shows exactly which commit would be
 * applied (subject/date from the local object store when the fetch already
 * brought it in), asks for confirmation, then writes that SHA into
 * .git/kvpv-approved-update.txt. The updaters pick it up on their next poll
 * (git-sync ~60s, native host ~5min) and only then merge/build/run new code.
 * Approval stays per-commit; this script never enables KVPV_UPDATE_AUTO.
 * Usage: node live/approve-update.cjs [--yes]
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');
const { execFileSync } = require('node:child_process');
const { approvalFile, readFailedUpdate, clearFailedUpdate } = require('./update-approval.cjs');

const ROOT = path.resolve(__dirname, '..');

function readPending(root) {
  try {
    const data = JSON.parse(fs.readFileSync(path.join(root, '.kvpv-live', 'pending-update.json'), 'utf8').replace(/^\uFEFF/, ''));
    const pending = String(data.pending || '').trim().toLowerCase();
    if (!/^[0-9a-f]{40}$/.test(pending)) return null;
    return { from: String(data.from || ''), pending, at: String(data.at || '') };
  } catch (_) {
    return null;
  }
}

function commitSummary(root, sha) {
  try {
    return execFileSync('git', ['-C', root, 'log', '-1', '--format=%h %ci %s', sha],
      { encoding: 'utf8', timeout: 10000 }).trim();
  } catch (_) {
    return '';
  }
}

function approve(root, sha) {
  const file = approvalFile(root);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file + '.tmp', sha + '@' + Date.now() + '\n'); // timestamped: approval expires (see update-approval TTL)
  fs.renameSync(file + '.tmp', file);
  // Quarantined SHAs auto-retry after a 60s cooldown, up to 5 failures;
  // explicit re-approval clears quarantine immediately and is required
  // once that retry budget is exhausted.
  const failed = readFailedUpdate(root);
  if (failed && failed.sha === sha) clearFailedUpdate(root);
  return file;
}

function remoteHead(root) {
  try {
    execFileSync('git', ['-C', root, 'fetch', 'origin', 'main', '--quiet'],
      { encoding: 'utf8', timeout: 60000 });
    const sha = execFileSync('git', ['-C', root, 'rev-parse', 'origin/main'],
      { encoding: 'utf8', timeout: 10000 }).trim().toLowerCase();
    return /^[0-9a-f]{40}$/.test(sha) ? sha : null;
  } catch (_) { return null; }
}

async function main() {
  const assumeYes = process.argv.includes('--yes') || process.argv.includes('-y');
  let pending = readPending(ROOT);
  const failed = readFailedUpdate(ROOT);
  if (!pending && failed) pending = { from: '', pending: failed.sha, at: failed.at };
  // Pending/quarantine records go stale when newer commits land: approving
  // the recorded SHA can never apply (approval must match remote head).
  // Always approve the current remote head instead.
  const head = remoteHead(ROOT);
  if (head && (!pending || pending.pending !== head)) {
    pending = { from: pending?.from || '', pending: head, at: new Date().toISOString() };
  }
  if (!pending) {
    console.log('Không có bản cập nhật nào đang chờ phê duyệt.');
    console.log('(Nếu vừa có commit mới, đợi tối đa ~60 giây để bộ đồng bộ phát hiện rồi chạy lại.)');
    return 0;
  }
  console.log('Bản cập nhật đang chờ phê duyệt:');
  console.log('  Hiện tại : ' + (pending.from ? pending.from.slice(0, 12) : '(không rõ)'));
  console.log('  Mới      : ' + pending.pending.slice(0, 12) + '  (' + pending.pending + ')');
  const summary = commitSummary(ROOT, pending.pending);
  if (summary) console.log('  Commit   : ' + summary);
  if (pending.at) console.log('  Phát hiện: ' + pending.at);
  if (failed && failed.sha === pending.pending) {
    console.log('  LƯU Ý    : commit này đã fail ' + failed.failures + ' lần và đang bị quarantine.');
    console.log('  Lý do    : ' + failed.reason);
    console.log('  Duyệt lại là cho phép thử lại đúng một lần nữa.');
  }
  console.log('Duyệt xong, máy sẽ merge + build + nạp bản mới vào tab game ở lượt kiểm tra kế tiếp (tối đa ~60 giây).');
  console.log('Phê duyệt chỉ áp dụng cho đúng commit này.');

  if (!assumeYes) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const answer = await new Promise((resolve) => rl.question('Duyệt cập nhật này? [y/N] ', resolve));
    rl.close();
    if (!/^(y|yes)$/i.test(String(answer).trim())) {
      console.log('Đã huỷ, không duyệt gì cả. Bản hiện tại giữ nguyên.');
      return 0;
    }
  }
  approve(ROOT, pending.pending);
  console.log('Đã duyệt commit ' + pending.pending.slice(0, 12) + '. Đợi tối đa ~60 giây để máy tự áp dụng và nạp vào tab game (tab tự tải lại một lần, không cần F5).');
  return 0;
}

if (require.main === module) {
  main().then((code) => { process.exitCode = code; }).catch((e) => {
    console.error('Lỗi: ' + (e && e.message || e));
    process.exitCode = 1;
  });
}

module.exports = { readPending, approve, remoteHead };
