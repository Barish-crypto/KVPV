/* KVPV ops report + alert check (read-only).
 * Reads .kvpv-live state and MANIFEST.json, prints a bounded report and
 * exits 0 (ok), 1 (warn) or 2 (bad) so a scheduler can alert on it.
 * Usage: node tools/ops-report.cjs [--root DIR] [--json] [--now MS]
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); }
  catch (_) { return null; }
}

function tailLines(file, maxLines) {
  try {
    const text = fs.readFileSync(file, 'utf8');
    const lines = text.split(/\r?\n/).filter(Boolean);
    return lines.slice(-maxLines);
  } catch (_) { return []; }
}

function buildReport(root, now) {
  const live = path.join(root, '.kvpv-live');
  const manifest = readJson(path.join(root, 'MANIFEST.json'));
  const ops = readJson(path.join(live, 'ops-status.json')) || readJson(path.join(live, 'host-status.json'));
  const pending = readJson(path.join(live, 'pending-update.json'));
  const failed = readJson(path.join(live, 'failed-update.json'));
  const sync = readJson(path.join(live, 'git-auto-sync-status.json'));
  const consoleLines = tailLines(path.join(live, 'console.jsonl'), 800);

  let health = { level: 'bad', line: 'chưa có ops-status.json — host chưa chạy hoặc chưa gắn tab' };
  try {
    const { opsHealthSummary } = require(path.join(root, 'live', 'ops-state.cjs'));
    if (ops) health = opsHealthSummary({ ...ops, now, pending: ops.pending || pending, failed: ops.failed || failed });
  } catch (_) {
    if (ops) health = { level: 'warn', line: 'không nạp được live/ops-state.cjs để chấm sức khoẻ ops' };
  }

  const count = (needle) => consoleLines.filter((l) => l.includes(needle)).length;
  const signals = {
    consoleLinesScanned: consoleLines.length,
    deaths: count('[KVPV DEATH]'),
    sceneExits: count('[KVPV SCENE-EXIT]'),
    farStageExits: count('FAR-STAGE-EXIT'),
    freezes: count('[KVPV FREEZE]'),
    halts: count('__KVPV_UNIVERSAL_HALTED') + count('spend.halt') + count('auction.blocked')
  };
  if (signals.halts > 0 && health.level === 'ok') {
    health = { level: 'warn', line: 'console gần đây có tín hiệu halt hoặc chặn chi tiêu, cần xem lại' };
  }

  return {
    at: new Date(now).toISOString(),
    level: health.level,
    summary: health.line,
    build: manifest ? { buildId: manifest.buildId || '', baseCommit: String(manifest.baseCommit || '').slice(0, 12) } : null,
    ops: ops ? {
      diskBuild: ops.diskBuild || '',
      commit: String(ops.commit || '').slice(0, 12),
      autoUpdate: ops.autoOptIn === true ? 'on' : 'off (kill switch)',
      snapshotAgeMinutes: Number.isFinite(ops.at) ? Math.max(0, Math.round((now - ops.at) / 60000)) : null,
      lastGitCheck: ops.lastGitCheck || null
    } : null,
    pending: pending ? { sha: String(pending.pending || '').slice(0, 12), at: pending.at || '' } : null,
    failed: failed ? {
      sha: String(failed.sha || '').slice(0, 12),
      failures: failed.failures || 1,
      reason: String(failed.reason || '').slice(0, 200),
      at: failed.at || ''
    } : null,
    sync: sync ? { status: sync.status || '', at: sync.at || '', detail: String(sync.detail || '').slice(0, 200) } : null,
    signals
  };
}

function renderText(r) {
  const lines = [
    'KVPV ops report ' + r.at,
    'Mức: ' + r.level.toUpperCase() + ' — ' + r.summary,
    'Build đĩa: ' + (r.build ? r.build.buildId + ' (commit ' + (r.build.baseCommit || '?') + ')' : 'không đọc được MANIFEST.json')
  ];
  if (r.ops) {
    lines.push('Auto-update: ' + r.ops.autoUpdate
      + ' · snapshot ops cách đây ' + (r.ops.snapshotAgeMinutes === null ? '?' : r.ops.snapshotAgeMinutes + ' phút')
      + ' · git check gần nhất: ' + (r.ops.lastGitCheck ? r.ops.lastGitCheck.status : 'không rõ'));
  }
  if (r.pending) lines.push('Đang chờ duyệt: ' + r.pending.sha + ' từ ' + r.pending.at);
  if (r.failed) lines.push('Quarantine: ' + r.failed.sha + ' fail ' + r.failed.failures + ' lần — ' + r.failed.reason);
  if (r.sync) lines.push('Git sync: ' + r.sync.status + ' lúc ' + r.sync.at + (r.sync.detail ? ' — ' + r.sync.detail : ''));
  lines.push('Console ' + r.signals.consoleLinesScanned + ' dòng gần nhất: chết ' + r.signals.deaths
    + ', scene-exit ' + r.signals.sceneExits + ', far-stage-exit ' + r.signals.farStageExits
    + ', freeze ' + r.signals.freezes + ', halt/chặn chi tiêu ' + r.signals.halts);
  return lines.join('\n');
}

function main(argv) {
  const args = argv.slice(2);
  const rootArg = args.includes('--root') ? args[args.indexOf('--root') + 1] : null;
  const nowArg = args.includes('--now') ? Number(args[args.indexOf('--now') + 1]) : NaN;
  const root = rootArg ? path.resolve(rootArg) : path.resolve(__dirname, '..');
  const report = buildReport(root, Number.isFinite(nowArg) ? nowArg : Date.now());
  console.log(args.includes('--json') ? JSON.stringify(report, null, 2) : renderText(report));
  return report.level === 'bad' ? 2 : report.level === 'warn' ? 1 : 0;
}

if (require.main === module) process.exitCode = main(process.argv);
module.exports = { buildReport, renderText };
