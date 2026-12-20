// Lane 10 (tính năng mới/UX) — prototype an toàn, CHỈ ĐỌC.
//
// Tự kiểm chứng sau cập nhật: sau git pull + reload extension + F5,
// Abigail hiện phải tự nhìn console xác nhận build mới, nhân vật được
// nhận diện và daily đang chạy. Prototype gộp thẻ sức khoẻ (vòng 3)
// với bằng chứng daily/queue đang hoạt động thành một kết luận duy
// nhất: đạt / chưa đạt / chưa rõ, kèm chạm người còn lại. Không rõ
// không bao giờ tính là đạt.
//
// Schema snapshot = schema thẻ sức khoẻ cộng:
// {
//   daily: { remaining, running, blocked },  // việc daily còn lại
//   queue: { holder, waitingCount },         // hàng đợi bot-manager
//   expectedBuild                            // build kỳ vọng sau cập nhật
// }

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { buildHealthCard, demoHealthSnapshot } from './health-card.mjs';

function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function verifyAfterUpdate(snapshot = {}, options = {}) {
  const snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
  const health = buildHealthCard(snap, options);
  const steps = health.checks.map((c) => ({
    id: c.id, label: c.label, status: c.status, detail: c.detail,
    owner: c.owner, action: c.action,
  }));

  const expected = String(snap.expectedBuild ?? '').trim();
  const running = String(snap.build?.running ?? '').trim();
  if (expected) {
    if (!running) {
      steps.push({ id: 'expected_build', label: 'Build kỳ vọng', status: 'unknown', detail: `chưa đọc được build đang chạy (kỳ vọng ${expected})`, owner: 'auto', action: 'đọc lại build trong tab' });
    } else if (running === expected) {
      steps.push({ id: 'expected_build', label: 'Build kỳ vọng', status: 'ok', detail: `tab đang chạy đúng build ${expected}`, owner: 'none', action: '' });
    } else {
      steps.push({ id: 'expected_build', label: 'Build kỳ vọng', status: 'fail', detail: `tab chạy ${running}, kỳ vọng ${expected}`, owner: 'human', action: 'reload extension rồi F5 tab game' });
    }
  }

  const daily = snap.daily && typeof snap.daily === 'object' ? snap.daily : null;
  const queue = snap.queue && typeof snap.queue === 'object' ? snap.queue : null;
  const remaining = num(daily?.remaining);
  const runningJobs = num(daily?.running);
  const holder = String(queue?.holder ?? '').trim();
  if (!daily && !queue) {
    steps.push({ id: 'daily_active', label: 'Daily đang chạy', status: 'unknown', detail: 'snapshot không có dữ liệu daily/queue', owner: 'auto', action: 'lấy snapshot có daily + queue' });
  } else if ((runningJobs ?? 0) > 0 || holder) {
    steps.push({ id: 'daily_active', label: 'Daily đang chạy', status: 'ok', detail: holder ? `đang giữ quyền: ${holder}` : `${runningJobs} việc daily đang chạy`, owner: 'none', action: '' });
  } else if (remaining === 0) {
    steps.push({ id: 'daily_active', label: 'Daily đang chạy', status: 'ok', detail: 'không còn việc daily hôm nay', owner: 'none', action: '' });
  } else if (remaining !== null && remaining > 0) {
    steps.push({ id: 'daily_active', label: 'Daily đang chạy', status: 'fail', detail: `còn ${remaining} việc daily nhưng không việc nào đang chạy`, owner: 'auto', action: 'bot tự xếp lại hàng đợi daily (P1)' });
  } else {
    steps.push({ id: 'daily_active', label: 'Daily đang chạy', status: 'unknown', detail: 'chưa rõ còn việc daily hay không', owner: 'auto', action: 'đọc remainingWork' });
  }

  const touchesRemaining = steps.filter((s) => s.owner === 'human').length;
  const hasFail = steps.some((s) => s.status === 'fail');
  const hasUnknown = steps.some((s) => s.status === 'unknown');
  const verdict = hasFail ? 'fail' : hasUnknown ? 'unknown' : 'pass';
  const headline = verdict === 'pass'
    ? 'Cập nhật đạt: build khớp, nhân vật nhận diện, daily đang chạy.'
    : verdict === 'fail'
      ? `Cập nhật chưa đạt: ${steps.filter((s) => s.status === 'fail').map((s) => s.label).join(', ')}.`
      : 'Chưa rõ: còn mục thiếu dữ liệu, không kết luận đạt.';

  return { verdict, headline, steps, touchesRemaining };
}

export function demoUpdateSnapshot(nowMs = Date.now()) {
  return {
    ...demoHealthSnapshot(nowMs),
    expectedBuild: '9df77c84b472',
    build: { disk: '9df77c84b472', running: '9df77c84b472', pending: null },
    daily: { remaining: 5, running: 1, blocked: 0 },
    queue: { holder: 'daily', waitingCount: 4 },
  };
}

function main(argv) {
  const file = argv.find((arg) => !arg.startsWith('--'));
  const snapshot = argv.includes('--demo') || !file
    ? demoUpdateSnapshot()
    : JSON.parse(readFileSync(file, 'utf8'));
  const result = verifyAfterUpdate(snapshot);
  const lines = [result.headline, `Chạm người còn lại: ${result.touchesRemaining}`];
  for (const step of result.steps) {
    lines.push(`- [${step.status}] ${step.label}: ${step.detail}${step.action ? ` → ${step.action}` : ''}`);
  }
  process.stdout.write(`${lines.join('\n')}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
