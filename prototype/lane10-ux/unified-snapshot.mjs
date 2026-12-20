// Lane 10 vòng 13 — snapshot chung + thống kê phiên, CHỈ ĐỌC.
//
// Đổi trục đo: 8 prototype trước mỗi cái một schema demo riêng.
// Vòng này gộp một snapshot chung nuôi tất cả module quyết định
// (báo cáo ngày, panel vì sao, thẻ sức khoẻ, preset, sao lưu quiz,
// kiểm chứng cập nhật, kế hoạch sự kiện) và cộng thống kê phiên từ
// chuỗi mẫu snapshot — chỉ số kiểm chứng được (việc xong/giờ, lỗi,
// chạm người), không bịa EXP/giờ khi chưa có nguồn.
//
// Snapshot chung = hợp các schema con; trường nào thiếu thì module
// tương ứng tự báo unknown như trước, không đoán.

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { buildDailyReport, demoSnapshot } from './daily-report.mjs';
import { buildWhyPanel, demoWhySnapshot } from './why-panel.mjs';
import { buildHealthCard } from './health-card.mjs';
import { choosePreset, demoPresetSnapshot } from './auto-preset.mjs';
import { planQuizBackup, demoQuizSnapshot } from './quiz-backup-plan.mjs';
import { verifyAfterUpdate, demoUpdateSnapshot } from './update-verify.mjs';
import { planEvents, demoEventSnapshot } from './event-plan.mjs';

function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

// samples: [{ at, tasksDone, errors, touches }] — mốc tích luỹ theo thời gian.
export function summarizeSession(samples = []) {
  const rows = (Array.isArray(samples) ? samples : [])
    .filter((s) => s && num(s.at) !== null)
    .sort((a, b) => num(a.at) - num(b.at));
  if (rows.length < 2) {
    return { verdict: 'unknown', reason: 'cần ít nhất 2 mẫu snapshot để tính thống kê phiên' };
  }
  const first = rows[0];
  const last = rows[rows.length - 1];
  const spanMs = num(last.at) - num(first.at);
  if (spanMs <= 0) return { verdict: 'unknown', reason: 'mốc thời gian mẫu không tăng' };
  const delta = (key) => {
    const a = num(first[key]);
    const b = num(last[key]);
    return a === null || b === null ? null : Math.max(0, b - a);
  };
  const tasksDone = delta('tasksDone');
  const errors = delta('errors');
  const touches = delta('touches');
  const hours = spanMs / 3600000;
  return {
    verdict: 'ok',
    spanMs,
    samples: rows.length,
    tasksDone,
    tasksPerHour: tasksDone === null ? null : Math.round((tasksDone / hours) * 10) / 10,
    errors,
    touches,
    touchesPerHour: touches === null ? null : Math.round((touches / hours) * 10) / 10,
    note: 'Không có EXP/giờ: chưa có nguồn EXP kiểm chứng được, không bịa.',
  };
}

export function demoUnifiedSnapshot(nowMs = Date.now()) {
  return {
    ...demoSnapshot(nowMs),
    ...demoWhySnapshot(nowMs),
    ...demoPresetSnapshot(nowMs),
    ...demoUpdateSnapshot(nowMs),
    quiz: demoQuizSnapshot(nowMs),
    events: demoEventSnapshot(nowMs).events,
    session: {
      samples: [
        { at: nowMs - 2 * 3600000, tasksDone: 10, errors: 1, touches: 2 },
        { at: nowMs - 3600000, tasksDone: 22, errors: 1, touches: 2 },
        { at: nowMs, tasksDone: 34, errors: 2, touches: 3 },
      ],
    },
  };
}

export function runAll(snapshot = {}, options = {}) {
  const snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
  const now = num(options.now) ?? num(snap.now) ?? Date.now();
  const quizSnap = snap.quiz && typeof snap.quiz === 'object' ? { now, ...snap.quiz } : snap;
  const results = {
    dailyReport: buildDailyReport(snap, { now }),
    whyPanel: buildWhyPanel(snap, { now }),
    healthCard: buildHealthCard(snap, { now }),
    preset: choosePreset(snap, { now }),
    quizBackup: planQuizBackup(quizSnap, { now }),
    updateVerify: verifyAfterUpdate(snap, { now }),
    eventPlan: planEvents({ now, events: snap.events, busyUntil: snap.busyUntil }, { now }),
    session: summarizeSession(snap.session?.samples),
  };
  const touches = [
    results.healthCard.touchesRemaining,
    results.quizBackup.touchesRemaining,
    results.eventPlan.touchesRemaining,
  ].filter((n) => num(n) !== null);
  return {
    modules: Object.keys(results).length,
    results,
    touchesRemaining: touches.length ? Math.max(...touches) : null,
  };
}

function main(argv) {
  const file = argv.find((arg) => !arg.startsWith('--'));
  const snapshot = argv.includes('--demo') || !file
    ? demoUnifiedSnapshot()
    : JSON.parse(readFileSync(file, 'utf8'));
  const all = runAll(snapshot);
  const s = all.results.session;
  process.stdout.write(
    `Snapshot chung nuôi ${all.modules} module · chạm người còn lại (max): ${all.touchesRemaining}\n`
    + `Preset: ${all.results.preset.preset ?? all.results.preset.name ?? '?'} · `
    + `Kiểm chứng cập nhật: ${all.results.updateVerify.verdict} · `
    + `Quiz: ${all.results.quizBackup.action}\n`
    + (s.verdict === 'ok'
      ? `Phiên: ${s.tasksDone} việc xong (${s.tasksPerHour}/giờ), ${s.errors} lỗi, ${s.touches} chạm người\n`
      : `Phiên: chưa rõ — ${s.reason}\n`),
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
