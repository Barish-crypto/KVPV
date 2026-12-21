import assert from 'node:assert/strict';
import test from 'node:test';
import { demoUnifiedSnapshot, runAll, summarizeSession, touchesTrend, buildVerdict, summaryLine } from './unified-snapshot.mjs';

const NOW = Date.parse('2026-12-20T10:00:00+07:00');

test('một snapshot chung nuôi đủ 10 module quyết định', () => {
  const all = runAll(demoUnifiedSnapshot(NOW), { now: NOW });
  assert.equal(all.modules, 10);
  assert.ok(all.results.dailyReport);
  assert.ok(all.results.whyPanel);
  assert.ok(all.results.healthCard);
  assert.ok(all.results.preset);
  assert.equal(all.results.quizBackup.action, 'connect_file_once');
  assert.ok(['pass', 'fail', 'unknown'].includes(all.results.updateVerify.verdict));
  assert.ok(Array.isArray(all.results.eventPlan.rows));
  assert.equal(all.results.session.verdict, 'ok');
});

test('thống kê phiên tính từ mẫu tích luỹ, không bịa EXP', () => {
  const s = summarizeSession([
    { at: NOW - 2 * 3600000, tasksDone: 10, errors: 1, touches: 2 },
    { at: NOW, tasksDone: 34, errors: 2, touches: 3 },
  ]);
  assert.equal(s.tasksDone, 24);
  assert.equal(s.tasksPerHour, 12);
  assert.equal(s.errors, 1);
  assert.equal(s.touches, 1);
  assert.match(s.note, /Không có EXP/);
});

test('thiếu mẫu: unknown, không kết luận', () => {
  assert.equal(summarizeSession([]).verdict, 'unknown');
  assert.equal(summarizeSession([{ at: NOW, tasksDone: 1 }]).verdict, 'unknown');
});

test('snapshot rỗng: runAll không crash, module tự báo unknown', () => {
  const all = runAll({}, { now: NOW });
  assert.equal(all.modules, 10);
  assert.equal(all.results.session.verdict, 'unknown');
});

test('pin vòng 16: xu hướng chạm người cải thiện/xấu đi/ít dữ liệu', () => {
  const H = 3600000;
  const improving = touchesTrend([
    { at: NOW - 4 * H, touches: 0 }, { at: NOW - 3 * H, touches: 4 },
    { at: NOW - 2 * H, touches: 8 }, { at: NOW - H, touches: 9 },
    { at: NOW, touches: 10 },
  ]);
  assert.equal(improving.verdict, 'improving');
  assert.ok(improving.secondTouchesPerHour < improving.firstTouchesPerHour);
  const worsening = touchesTrend([
    { at: NOW - 4 * H, touches: 0 }, { at: NOW - 3 * H, touches: 1 },
    { at: NOW - 2 * H, touches: 2 }, { at: NOW - H, touches: 6 },
    { at: NOW, touches: 10 },
  ]);
  assert.equal(worsening.verdict, 'worsening');
  assert.equal(touchesTrend([{ at: NOW, touches: 1 }]).verdict, 'unknown');
  assert.equal(touchesTrend([
    { at: NOW - 60000, touches: 0 }, { at: NOW - 40000, touches: 1 },
    { at: NOW - 20000, touches: 2 }, { at: NOW, touches: 3 },
  ]).verdict, 'unknown');
});

test('pin vòng 17: thẻ giữ/rollback theo build', () => {
  const H = 3600000;
  const worse = buildVerdict([
    { at: NOW - 4 * H, build: 'old', tasksDone: 0, errors: 0, touches: 0 },
    { at: NOW - 2 * H, build: 'old', tasksDone: 20, errors: 2, touches: 2 },
    { at: NOW - H, build: 'new', tasksDone: 20, errors: 2, touches: 2 },
    { at: NOW, build: 'new', tasksDone: 30, errors: 6, touches: 6 },
  ]);
  assert.equal(worse.verdict, 'consider_rollback');
  const better = buildVerdict([
    { at: NOW - 4 * H, build: 'old', tasksDone: 0, errors: 0, touches: 0 },
    { at: NOW - 2 * H, build: 'old', tasksDone: 20, errors: 4, touches: 4 },
    { at: NOW - H, build: 'new', tasksDone: 20, errors: 4, touches: 4 },
    { at: NOW, build: 'new', tasksDone: 32, errors: 5, touches: 5 },
  ]);
  assert.equal(better.verdict, 'keep');
  assert.equal(buildVerdict([{ at: NOW, build: 'x', tasksDone: 1 }]).verdict, 'unknown');
});

test('pin vòng 18: một dòng monitor, rollback đứng đầu, trần 160 ký tự', () => {
  const H = 3600000;
  const snap = demoUnifiedSnapshot(NOW);
  snap.session.samples = [
    { at: NOW - 4 * H, build: 'old', tasksDone: 0, errors: 0, touches: 0 },
    { at: NOW - 2 * H, build: 'old', tasksDone: 20, errors: 2, touches: 2 },
    { at: NOW - H, build: 'newbuild123', tasksDone: 20, errors: 2, touches: 2 },
    { at: NOW, build: 'newbuild123', tasksDone: 30, errors: 6, touches: 6 },
  ];
  const line = summaryLine(snap, { now: NOW });
  assert.ok(line.startsWith('⚠ cân nhắc rollback'), line);
  assert.ok(line.length <= 160, line);
  assert.match(line, /chạm còn/);
  const empty = summaryLine({}, { now: NOW });
  assert.ok(empty.length <= 160);
  assert.match(empty, /cập nhật/);
});

test('pin vòng 32: vùng chết xu hướng chạm, nhiễu nhỏ là flat', () => {
  const H = 3600000;
  const mk = (rates) => rates.map((t, i) => ({ at: i * H, touches: t }));
  // 2/h -> 2,5/h: đổi nhỏ, flat (trước vòng 32: worsening giả)
  assert.equal(touchesTrend(mk([0, 2, 4, 6, 9, 11])).verdict, 'flat');
  // 4/h -> 1/h: giảm thật rõ
  assert.equal(touchesTrend(mk([0, 4, 8, 9, 10, 11])).verdict, 'improving');
  // 1/h -> 4/h: tăng thật rõ
  assert.equal(touchesTrend(mk([0, 1, 2, 6, 10, 14])).verdict, 'worsening');
});

test('pin vòng 33: buildVerdict nhiễu nhỏ không gọi rollback/watch', () => {
  const H = 3600000;
  const samples = [
    { at: 0, build: 'old', tasksDone: 0, errors: 0, touches: 0 },
    { at: 2 * H, build: 'old', tasksDone: 20, errors: 4, touches: 4 },
    { at: 3 * H, build: 'new', tasksDone: 20, errors: 4, touches: 4 },
    { at: 5 * H, build: 'new', tasksDone: 40, errors: 9, touches: 9 },
  ];
  // lỗi 2->2,5/h, chạm 2->2,5/h: nhiễu, giữ (trước: consider_rollback)
  assert.equal(buildVerdict(samples).verdict, 'keep');
});
