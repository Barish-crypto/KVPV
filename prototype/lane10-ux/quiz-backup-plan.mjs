// Lane 10 (tính năng mới/UX) — prototype an toàn, CHỈ ĐỌC.
//
// Kế hoạch sao lưu kho quiz tự động. Bối cảnh: kho Tầm Tiên Vấn Đạo
// nằm trong IndexedDB theo profile trình duyệt (321 câu đã xác minh
// ở profile Chrome, 2026-12-19); làn 7 đã sửa connectFile() để backfill
// kho vào file .jsonl không rỗng (append-only) và importJSON() cho đáp
// án server-confirmed mới thay đáp án cũ. Chạm còn sót: Abigail phải
// bấm chọn file một lần (quyền trình duyệt, không tự động hoá được),
// và không ai kiểm chứng bản sao lưu có còn khớp kho hiện tại không.
//
// Prototype này là logic quyết định thuần: khi nào sao lưu, khi nào
// kiểm chứng, rủi ro mất kho ở mức nào, tên file snapshot. Không ghi
// file, không nối runtime; tích hợp thuộc làn event/quiz + UI.
//
// Schema snapshot (mọi trường tuỳ chọn):
// {
//   now, answerCount,                 // số câu đã xác minh trong kho
//   fileConnected: bool,              // đã kết nối file auto-save chưa
//   lastBackupAt, lastBackupCount,    // lần sao lưu gần nhất
//   newSinceBackup                    // câu mới học từ lần sao lưu trước
// }

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { formatDurationVi } from './daily-report.mjs';

const STALE_BACKUP_MS = 24 * 3600000;
const NEW_ANSWERS_TRIGGER = 10;

function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function snapshotFileName(nowMs, answerCount) {
  const d = new Date(nowMs);
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
  return `kvpv-quiz-bank-${stamp}-${answerCount ?? 0}cau.jsonl`;
}

export function planQuizBackup(snapshot = {}, options = {}) {
  const snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
  const nowMs = num(options.now) ?? num(snap.now) ?? Date.now();
  const answerCount = num(snap.answerCount);
  const lastBackupAt = num(snap.lastBackupAt);
  const lastBackupCount = num(snap.lastBackupCount);
  const newSince = num(snap.newSinceBackup)
    ?? (answerCount !== null && lastBackupCount !== null
      ? Math.max(0, answerCount - lastBackupCount)
      : null);

  let action;
  let owner;
  let reason;
  let risk;

  if (snap.fileConnected !== true) {
    action = 'connect_file_once';
    owner = 'human';
    risk = 'high';
    reason = answerCount
      ? `kho ${answerCount} câu chỉ nằm trong profile trình duyệt, chưa có file sao lưu — mất profile là mất kho`
      : 'chưa kết nối file sao lưu, kho chỉ nằm trong profile trình duyệt';
  } else if (lastBackupAt === null || lastBackupCount === null) {
    action = 'backup_now';
    owner = 'auto';
    risk = 'medium';
    reason = 'đã kết nối file nhưng chưa có mốc sao lưu nào được ghi lại';
  } else if (answerCount !== null && lastBackupCount > answerCount) {
    action = 'verify';
    owner = 'auto';
    risk = 'medium';
    reason = `bản sao lưu (${lastBackupCount} câu) nhiều hơn kho hiện tại (${answerCount} câu) — kiểm chứng trước khi ghi tiếp, không ghi đè`;
  } else if ((newSince ?? 0) >= NEW_ANSWERS_TRIGGER) {
    action = 'backup_now';
    owner = 'auto';
    risk = 'low';
    reason = `đã học thêm ${newSince} câu từ lần sao lưu trước`;
  } else if (nowMs - lastBackupAt > STALE_BACKUP_MS) {
    action = 'backup_now';
    owner = 'auto';
    risk = 'low';
    reason = `lần sao lưu gần nhất đã ${formatDurationVi(nowMs - lastBackupAt)} trước`;
  } else {
    action = 'ok';
    owner = 'none';
    risk = 'low';
    reason = `sao lưu khớp kho (${lastBackupCount} câu), mới ${formatDurationVi(nowMs - lastBackupAt)} trước`;
  }

  return {
    action,
    owner,
    risk,
    reason,
    touchesRemaining: owner === 'human' ? 1 : 0,
    snapshotFile: snapshotFileName(nowMs, answerCount),
    note: 'Sao lưu append-only .jsonl, không ghi đè; import chỉ nhận đáp án server-confirmed mới hơn thay đáp án cũ (làn 7 đã sửa).',
  };
}

export function demoQuizSnapshot(nowMs = Date.now()) {
  return {
    now: nowMs,
    answerCount: 321,
    fileConnected: false,
    lastBackupAt: null,
    lastBackupCount: null,
  };
}

function main(argv) {
  const file = argv.find((arg) => !arg.startsWith('--'));
  const snapshot = argv.includes('--demo') || !file
    ? demoQuizSnapshot()
    : JSON.parse(readFileSync(file, 'utf8'));
  const plan = planQuizBackup(snapshot);
  process.stdout.write(
    `Hành động: ${plan.action} (${plan.owner === 'human' ? 'người chạm 1 lần' : plan.owner === 'auto' ? 'bot tự làm' : 'không cần làm'})\n`
    + `Rủi ro mất kho: ${plan.risk}\nLý do: ${plan.reason}\nFile snapshot gợi ý: ${plan.snapshotFile}\n`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
