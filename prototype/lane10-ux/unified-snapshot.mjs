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

// Vòng 16: xu hướng chạm người theo thời gian — thước đo baseline
// toàn tự động. Chia chuỗi mẫu thành nửa đầu/nửa sau theo thời gian,
// so chạm/giờ; cần >=4 mẫu và mỗi nửa >=30 phút mới kết luận, còn
// lại unknown (không suy diễn từ ít dữ liệu).
export function touchesTrend(samples = []) {
  const rows = (Array.isArray(samples) ? samples : [])
    .filter((s) => s && num(s.at) !== null && num(s.touches) !== null)
    .sort((a, b) => num(a.at) - num(b.at));
  if (rows.length < 4) {
    return { verdict: 'unknown', reason: 'cần ít nhất 4 mẫu có touches để đo xu hướng' };
  }
  const start = num(rows[0].at);
  const end = num(rows[rows.length - 1].at);
  const mid = start + (end - start) / 2;
  const firstHalf = rows.filter((r) => num(r.at) <= mid);
  const secondHalf = rows.filter((r) => num(r.at) > mid);
  const rate = (half) => {
    if (half.length < 2) return null;
    const spanH = (num(half[half.length - 1].at) - num(half[0].at)) / 3600000;
    if (spanH < 0.5) return null;
    const delta = Math.max(0, num(half[half.length - 1].touches) - num(half[0].touches));
    return Math.round((delta / spanH) * 10) / 10;
  };
  const firstRate = rate(firstHalf);
  const secondRate = rate(secondHalf);
  if (firstRate === null || secondRate === null) {
    return { verdict: 'unknown', reason: 'mỗi nửa chuỗi cần trải ít nhất 30 phút' };
  }
  // Vòng 32 (không chấp kiến): verdict cũ không có vùng chết — mô
  // phỏng Poisson tốc độ không đổi 2 chạm/giờ cho ~95% kết luận
  // improving/worsening giả. Chỉ gọi xu hướng khi đổi >=50% tương
  // đối VÀ >=1 chạm/giờ tuyệt đối (quét ngưỡng mô phỏng 8h: đúng
  // flat 76% khi không đổi, bắt giảm-nửa 55%, tăng-đôi 74%); còn
  // lại flat.
  const diff = secondRate - firstRate;
  const rel = firstRate > 0 ? Math.abs(diff) / firstRate : (secondRate > 0 ? 1 : 0);
  const verdict = Math.abs(diff) < 1 || rel < 0.5 ? 'flat'
    : diff < 0 ? 'improving' : 'worsening';
  return {
    verdict,
    firstTouchesPerHour: firstRate,
    secondTouchesPerHour: secondRate,
    changePct: firstRate > 0 ? Math.round(((secondRate - firstRate) / firstRate) * 100) : null,
    samples: rows.length,
  };
}

// Vòng 17: thẻ quyết định giữ/rollback theo build cho Abigail.
// Bổ sung (không trùng) regressionByBuild của làn 17: làn 17 đo sổ
// tiến bộ, làn 10 biến số đo thành quyết định UX một dòng. Mẫu cần
// trường build; mỗi build cần >=2 mẫu trải >=30 phút.
export function buildVerdict(samples = []) {
  const rows = (Array.isArray(samples) ? samples : [])
    .filter((s) => s && num(s.at) !== null && s.build)
    .sort((a, b) => num(a.at) - num(b.at));
  const byBuild = new Map();
  for (const row of rows) {
    const key = String(row.build);
    if (!byBuild.has(key)) byBuild.set(key, []);
    byBuild.get(key).push(row);
  }
  const builds = [...byBuild.entries()].map(([build, list]) => {
    const spanH = list.length >= 2
      ? (num(list[list.length - 1].at) - num(list[0].at)) / 3600000 : 0;
    const rate = (key) => {
      const a = num(list[0][key]);
      const b = num(list[list.length - 1][key]);
      return spanH >= 0.5 && a !== null && b !== null
        ? Math.round((Math.max(0, b - a) / spanH) * 10) / 10 : null;
    };
    return {
      build, samples: list.length, spanH: Math.round(spanH * 10) / 10,
      tasksPerHour: rate('tasksDone'), errorsPerHour: rate('errors'),
      touchesPerHour: rate('touches'),
    };
  }).filter((b) => b.tasksPerHour !== null || b.errorsPerHour !== null || b.touchesPerHour !== null);
  if (builds.length < 2) {
    return { verdict: 'unknown', builds, reason: 'cần ít nhất 2 build đủ mẫu để so quyết định' };
  }
  const prev = builds[builds.length - 2];
  const curr = builds[builds.length - 1];
  // Vòng 33 (không chấp kiến, cùng bài học vòng 32): tăng 0,1/giờ
  // là nhiễu, không đủ gọi xấu đi/tốt hơn. Vùng chết: đổi >=1/giờ
  // và >=50% tương đối mới tính.
  const moved = (key, dir) => {
    if (prev[key] === null || curr[key] === null) return false;
    const diff = curr[key] - prev[key];
    const rel = prev[key] > 0 ? Math.abs(diff) / prev[key] : (curr[key] > 0 ? 1 : 0);
    return Math.abs(diff) >= 1 && rel >= 0.5 && (dir > 0 ? diff > 0 : diff < 0);
  };
  const worse = (key) => moved(key, 1);
  const better = (key) => moved(key, -1);
  let verdict = 'keep';
  let reason = `build ${curr.build} không xấu hơn ${prev.build} ở chạm/lỗi`;
  if (worse('touchesPerHour') && worse('errorsPerHour')) {
    verdict = 'consider_rollback';
    reason = `build ${curr.build} chạm người và lỗi đều tăng so với ${prev.build}`;
  } else if (worse('touchesPerHour') || worse('errorsPerHour')) {
    verdict = 'watch';
    reason = `build ${curr.build} có một chỉ số xấu đi so với ${prev.build}, theo dõi thêm`;
  } else if (better('touchesPerHour') || better('errorsPerHour')) {
    reason = `build ${curr.build} tốt hơn ${prev.build} ở chạm/lỗi, giữ`;
  }
  return { verdict, reason, builds, prev: prev.build, curr: curr.build };
}

// Vòng 18: một dòng cho monitor. Ưu tiên hiển thị: quyết định build
// xấu nhất trước, rồi chạm người còn lại, xu hướng chạm, preset,
// kiểm chứng cập nhật, quiz. Trần 160 ký tự, cắt phần ít quan trọng
// nhất trước, không cắt cảnh báo rollback.
export function summaryLine(snapshot = {}, options = {}, precomputed = null) {
  const all = precomputed ?? runAll(snapshot, options);
  const r = all.results;
  const parts = [];
  if (r.buildVerdict.verdict === 'consider_rollback') {
    parts.push(`⚠ cân nhắc rollback build ${r.buildVerdict.curr ?? ''}`.trim());
  } else if (r.buildVerdict.verdict === 'watch') {
    parts.push(`theo dõi build ${r.buildVerdict.curr ?? ''}`.trim());
  } else if (r.buildVerdict.verdict === 'keep') {
    parts.push(`build ${r.buildVerdict.curr ?? ''} giữ`.trim());
  }
  if (all.touchesRemaining !== null) parts.push(`chạm còn ${all.touchesRemaining}`);
  if (r.touchesTrend.verdict === 'improving') parts.push(`chạm/giờ giảm ${Math.abs(r.touchesTrend.changePct ?? 0)}%`);
  else if (r.touchesTrend.verdict === 'worsening') parts.push(`chạm/giờ tăng ${r.touchesTrend.changePct ?? '?'}%`);
  // Vòng 36: quiz chưa sao lưu là chạm người thật, phải sống sót khi
  // cắt trần ký tự trước preset/cập nhật-pass (thông tin ít hành động).
  if (r.quizBackup.action === 'connect_file_once') parts.push('quiz chưa sao lưu file');
  parts.push(`cập nhật ${r.updateVerify.verdict}`);
  const preset = r.preset.preset ?? r.preset.name;
  if (preset) parts.push(`preset ${preset}`);
  if (r.session.verdict === 'ok' && r.session.tasksPerHour !== null) {
    parts.push(`${r.session.tasksPerHour} việc/giờ`);
  }
  let line = parts.join(' · ');
  while (line.length > 160 && parts.length > 2) {
    parts.pop();
    line = parts.join(' · ');
  }
  return line;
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

// Vòng 27: chạm còn lại chỉ cần 3 module, không chạy cả 10.
export function touchesRemainingOf(snapshot = {}, options = {}) {
  const snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
  const now = num(options.now) ?? num(snap.now) ?? Date.now();
  const quizSnap = snap.quiz && typeof snap.quiz === 'object' ? { now, ...snap.quiz } : snap;
  const touches = [
    buildHealthCard(snap, { now }).touchesRemaining,
    planQuizBackup(quizSnap, { now }).touchesRemaining,
    planEvents({ now, events: snap.events, busyUntil: snap.busyUntil }, { now }).touchesRemaining,
  ].filter((n) => num(n) !== null);
  return touches.length ? Math.max(...touches) : null;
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
    touchesTrend: touchesTrend(snap.session?.samples),
    buildVerdict: buildVerdict(snap.session?.samples),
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
