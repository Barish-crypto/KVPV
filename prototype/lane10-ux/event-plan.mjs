// Lane 10 (tính năng mới/UX) — prototype an toàn, CHỈ ĐỌC.
//
// Kế hoạch sự kiện theo khung giờ. Xung đột chưa chốt: baseline toàn
// tự động muốn bot tự vào sự kiện đúng giờ; AGENTS.md của repo nói
// manual-only reservations phải là nhắc việc, không bao giờ tự vào.
// Prototype tôn trọng ranh giới hiện hành: sự kiện manualOnly chỉ
// nhắc, không tự vào, cho tới khi Abigail chốt khác. Sự kiện được
// phép tự vào thì xếp theo giờ đóng sớm nhất (cùng luật AGENTS.md
// cho sự kiện chồng nhau), không cướp việc đang chạy dở ACK.
//
// Schema: { now, events: [{ name, startAt, endAt, manualOnly,
//           autoEnterAllowed, entered }] , busyUntil }

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { formatDurationVi } from './daily-report.mjs';

const REMIND_BEFORE_MS = 10 * 60000;

function parseTime(value) {
  if (value === null || value === undefined || value === '') return null;
  const ms = typeof value === 'number' ? value : Date.parse(String(value));
  return Number.isFinite(ms) ? ms : null;
}

export function planEvents(snapshot = {}, options = {}) {
  const snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
  const nowMs = parseTime(options.now) ?? parseTime(snap.now) ?? Date.now();
  const busyUntil = parseTime(snap.busyUntil);
  const events = Array.isArray(snap.events) ? snap.events : [];

  const rows = events.map((event) => {
    const e = event && typeof event === 'object' ? event : {};
    const name = String(e.name ?? 'sự kiện').trim() || 'sự kiện';
    const startAt = parseTime(e.startAt);
    const endAt = parseTime(e.endAt);
    let action;
    let owner;
    let reason;
    if (startAt === null || endAt === null || endAt <= startAt) {
      action = 'unknown'; owner = 'auto';
      reason = 'thiếu lịch hợp lệ, không đoán giờ';
    } else if (e.entered === true) {
      action = 'done'; owner = 'none'; reason = 'đã vào';
    } else if (nowMs >= endAt) {
      action = 'missed'; owner = 'none';
      reason = `đã đóng ${formatDurationVi(nowMs - endAt)} trước`;
    } else if (nowMs < startAt) {
      const untilStart = startAt - nowMs;
      if (e.manualOnly === true && untilStart <= REMIND_BEFORE_MS) {
        action = 'remind'; owner = 'human';
        reason = `sự kiện manual-only mở sau ${formatDurationVi(untilStart)}, bot không tự vào theo ranh giới hiện hành`;
      } else {
        action = 'wait'; owner = 'auto';
        reason = `mở sau ${formatDurationVi(untilStart)}`;
      }
    } else if (e.manualOnly === true || e.autoEnterAllowed !== true) {
      action = 'remind'; owner = 'human';
      reason = `đang mở, đóng sau ${formatDurationVi(endAt - nowMs)}; bot không tự vào (manual-only/chưa được phép)`;
    } else if (busyUntil !== null && busyUntil > nowMs && busyUntil < endAt) {
      action = 'wait_busy'; owner = 'auto';
      reason = `đang bận việc dở ACK, vào sau ${formatDurationVi(busyUntil - nowMs)} vẫn kịp trước giờ đóng`;
    } else if (busyUntil !== null && busyUntil >= endAt) {
      action = 'at_risk'; owner = 'auto';
      reason = 'việc đang chạy dở kéo qua giờ đóng, nguy cơ lỡ sự kiện';
    } else {
      action = 'enter_now'; owner = 'auto';
      reason = `đang mở, đóng sau ${formatDurationVi(endAt - nowMs)}`;
    }
    return { name, action, owner, reason, startAt, endAt };
  });

  const actionable = rows
    .filter((r) => r.action === 'enter_now' || r.action === 'at_risk')
    .sort((a, b) => a.endAt - b.endAt);
  return {
    rows,
    nextEnter: actionable[0]?.name ?? null,
    touchesRemaining: rows.filter((r) => r.owner === 'human').length,
    boundary: 'manual-only = nhắc việc, không tự vào, cho tới khi Abigail chốt baseline ghi đè AGENTS.md',
  };
}

export function demoEventSnapshot(nowMs = Date.now()) {
  return {
    now: nowMs,
    busyUntil: null,
    events: [
      { name: 'Tầm Tiên Vấn Đạo', startAt: nowMs - 5 * 60000, endAt: nowMs + 25 * 60000, autoEnterAllowed: true },
      { name: 'Sự kiện manual mẫu', startAt: nowMs + 5 * 60000, endAt: nowMs + 65 * 60000, manualOnly: true },
      { name: 'Sự kiện chưa rõ lịch', startAt: null, endAt: null },
    ],
  };
}

function main(argv) {
  const file = argv.find((arg) => !arg.startsWith('--'));
  const snapshot = argv.includes('--demo') || !file
    ? demoEventSnapshot()
    : JSON.parse(readFileSync(file, 'utf8'));
  const plan = planEvents(snapshot);
  const lines = plan.rows.map((r) => `- ${r.name}: ${r.action} — ${r.reason}`);
  lines.push(`Vào tiếp theo: ${plan.nextEnter ?? 'không có'} · chạm người còn lại: ${plan.touchesRemaining}`);
  process.stdout.write(`${lines.join('\n')}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
