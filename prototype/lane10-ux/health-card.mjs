// Lane 10 (tính năng mới/UX) — prototype an toàn, CHỈ ĐỌC.
//
// Thẻ sức khoẻ + checklist sau cập nhật, đo theo baseline Abigail chốt
// 2026-12-20: tự động hoá TOÀN BỘ tác vụ, không cần con người can thiệp.
// Mỗi mục kiểm tra kết luận một trong ba: bot tự xử lý được (auto),
// còn cần người chạm vào (human — đếm số lần chạm còn lại), hoặc chưa
// rõ dữ liệu (unknown — không đoán là ổn).
//
// Mục tiêu của tính năng thật: touchesRemaining tiến về 0. Prototype này
// chỉ là logic quyết định thuần; hành động tự hồi phục thật thuộc làn
// hạ tầng/UI và cần tích hợp riêng.
//
// Schema snapshot (mọi trường tuỳ chọn):
// {
//   generatedAt,
//   actor: { recognized, isDead },
//   build: { disk, running, pending, failed: { sha, reason } | string },
//   governor: { level, driftMs },          // chỉ đo, không chặn
//   profileSynced: bool,
//   lastError: { at, module, message }
// }

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { formatDurationVi } from './daily-report.mjs';

function parseTime(value) {
  if (value === null || value === undefined || value === '') return null;
  const ms = typeof value === 'number' ? value : Date.parse(String(value));
  return Number.isFinite(ms) ? ms : null;
}

function cleanText(value, fallback = '') {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text || fallback;
}

const STALE_MS = 15 * 60 * 1000;
const RECENT_ERROR_MS = 30 * 60 * 1000;

// status: ok | warn | fail | unknown
// owner:  none (ổn) | auto (bot tự xử lý) | human (còn cần người chạm)
function check(id, label, status, detail, owner = 'none', action = '') {
  return { id, label, status, detail, owner, action };
}

export function buildHealthCard(snapshot = {}, options = {}) {
  const snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
  const nowMs = parseTime(options.now) ?? Date.now();
  const actor = snap.actor && typeof snap.actor === 'object' ? snap.actor : {};
  const build = snap.build && typeof snap.build === 'object' ? snap.build : {};
  const governor = snap.governor && typeof snap.governor === 'object' ? snap.governor : {};
  const checks = [];

  const generatedMs = parseTime(snap.generatedAt);
  if (generatedMs === null) {
    checks.push(check('fresh', 'Dữ liệu mới', 'unknown', 'snapshot không có mốc thời gian', 'auto', 'lấy snapshot mới'));
  } else if (nowMs - generatedMs > STALE_MS) {
    checks.push(check('fresh', 'Dữ liệu mới', 'warn', `dữ liệu cũ ${formatDurationVi(nowMs - generatedMs)}`, 'auto', 'lấy snapshot mới'));
  } else {
    checks.push(check('fresh', 'Dữ liệu mới', 'ok', `cập nhật ${formatDurationVi(nowMs - generatedMs)} trước`));
  }

  if (actor.recognized === true) {
    checks.push(check('actor', 'Nhận diện nhân vật', 'ok', 'đã nhận diện trong tab game'));
  } else if (actor.recognized === false) {
    checks.push(check('actor', 'Nhận diện nhân vật', 'fail', 'chưa nhận diện được nhân vật', 'human', 'reload extension + F5 tab game'));
  } else {
    checks.push(check('actor', 'Nhận diện nhân vật', 'unknown', 'snapshot không có trạng thái nhận diện', 'auto', 'đọc lại trạng thái tab'));
  }

  if (actor.isDead === true) {
    checks.push(check('alive', 'Nhân vật còn sống', 'fail', 'nhân vật đang chết', 'auto', 'tự hồi sinh / tự chuyển việc an toàn'));
  } else if (actor.isDead === false) {
    checks.push(check('alive', 'Nhân vật còn sống', 'ok', 'đang sống'));
  } else {
    checks.push(check('alive', 'Nhân vật còn sống', 'unknown', 'snapshot không có trạng thái sống/chết', 'auto', 'đọc lại trạng thái tab'));
  }

  const disk = cleanText(build.disk).slice(0, 12);
  const running = cleanText(build.running).slice(0, 12);
  if (disk && running && disk === running) {
    checks.push(check('build', 'Build tab khớp build đĩa', 'ok', running));
  } else if (disk && running) {
    checks.push(check('build', 'Build tab khớp build đĩa', 'fail', `đĩa ${disk} ≠ tab ${running}`, 'human', 'reload extension + F5 tab game'));
  } else {
    checks.push(check('build', 'Build tab khớp build đĩa', 'unknown', 'thiếu build đĩa hoặc build tab', 'auto', 'đọc MANIFEST + build trong tab'));
  }

  if (cleanText(build.pending)) {
    checks.push(check('pending', 'Cập nhật chờ duyệt', 'warn', `commit ${cleanText(build.pending).slice(0, 12)} đang chờ`, 'human', 'chạy DUYET_CAP_NHAT.bat (hoặc git pull tay)'));
  } else {
    checks.push(check('pending', 'Cập nhật chờ duyệt', 'ok', 'không có commit chờ'));
  }

  const failed = build.failed && typeof build.failed === 'object' ? build.failed : null;
  if (failed || cleanText(build.failed)) {
    const sha = failed ? cleanText(failed.sha).slice(0, 12) : cleanText(build.failed).slice(0, 12);
    const reason = failed ? cleanText(failed.reason) : '';
    checks.push(check('quarantine', 'Quarantine', 'fail', `commit ${sha}${reason ? `: ${reason}` : ''}`, 'auto', 'giữ bản đang chạy, báo làn sửa bug'));
  } else {
    checks.push(check('quarantine', 'Quarantine', 'ok', 'không có commit bị cách ly'));
  }

  if (snap.profileSynced === true) {
    checks.push(check('sync', 'Đồng bộ hồ sơ module', 'ok', 'đã sync'));
  } else if (snap.profileSynced === false) {
    checks.push(check('sync', 'Đồng bộ hồ sơ module', 'warn', 'hồ sơ chưa sync xuống tab', 'auto', 'host tự đẩy hồ sơ'));
  } else {
    checks.push(check('sync', 'Đồng bộ hồ sơ module', 'unknown', 'snapshot không có trạng thái sync', 'auto', 'đọc trạng thái desktop-control'));
  }

  const level = Number(governor.level);
  if (Number.isFinite(level)) {
    const drift = Number.isFinite(Number(governor.driftMs)) ? ` · drift ${Math.round(Number(governor.driftMs))}ms` : '';
    if (level <= 0) checks.push(check('governor', 'Governor (chỉ đo)', 'ok', `level 0${drift}`));
    else checks.push(check('governor', 'Governor (chỉ đo)', 'warn', `level ${level}${drift} — tab đang nặng`, 'auto', 'ghi nhận cho làn hiệu năng, không chặn việc'));
  } else {
    checks.push(check('governor', 'Governor (chỉ đo)', 'unknown', 'snapshot không có governor', 'auto', 'đọc governor từ popup/monitor'));
  }

  const lastError = snap.lastError && typeof snap.lastError === 'object' ? snap.lastError : null;
  if (lastError && cleanText(lastError.message)) {
    const atMs = parseTime(lastError.at);
    const recent = atMs !== null && nowMs - atMs <= RECENT_ERROR_MS;
    checks.push(check(
      'error', 'Lỗi gần nhất', recent ? 'warn' : 'ok',
      `${cleanText(lastError.module, 'không rõ module')}: ${cleanText(lastError.message)}${atMs !== null ? ` · ${formatDurationVi(nowMs - atMs)} trước` : ''}`,
      recent ? 'auto' : 'none',
      recent ? 'tự chuyển việc khác, ghi lỗi cho làn sửa bug' : '',
    ));
  } else {
    checks.push(check('error', 'Lỗi gần nhất', 'ok', 'không có lỗi ghi lại'));
  }

  const humanActions = checks.filter((c) => c.owner === 'human');
  const autoActions = checks.filter((c) => c.owner === 'auto');
  const touchesRemaining = humanActions.length;
  const overall = checks.some((c) => c.status === 'fail')
    ? 'fail'
    : checks.some((c) => c.status === 'warn' || c.status === 'unknown')
      ? 'warn'
      : 'ok';

  const icon = { ok: '✓', warn: '!', fail: '✗', unknown: '?' };
  const lines = ['# Thẻ sức khoẻ KVPV'];
  lines.push(touchesRemaining === 0
    ? 'Người cần chạm vào: 0 lần — bot tự chạy.'
    : `Người cần chạm vào: ${touchesRemaining} lần.`);
  if (autoActions.length) lines.push(`Bot tự xử lý: ${autoActions.length} mục.`);
  lines.push('');
  for (const c of checks) {
    const owner = c.owner === 'human' ? ` → người: ${c.action}` : c.owner === 'auto' ? ` → bot tự: ${c.action}` : '';
    lines.push(`- [${icon[c.status]}] ${c.label}: ${c.detail}${owner}`);
  }

  return { checks, overall, touchesRemaining, humanActions, autoActions, markdown: `${lines.join('\n')}\n` };
}

export function demoHealthSnapshot(nowMs = Date.now()) {
  return {
    generatedAt: new Date(nowMs).toISOString(),
    actor: { recognized: true, isDead: false },
    build: { disk: 'abc123def456', running: 'abc123def456' },
    governor: { level: 0, driftMs: 12 },
    profileSynced: true,
  };
}

function main(argv) {
  const file = argv.find((arg) => !arg.startsWith('--'));
  const snapshot = argv.includes('--demo') || !file
    ? demoHealthSnapshot()
    : JSON.parse(readFileSync(file, 'utf8'));
  process.stdout.write(buildHealthCard(snapshot).markdown);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
