import assert from 'node:assert/strict';
import test from 'node:test';
import { demoUnifiedSnapshot, runAll, summarizeSession } from './unified-snapshot.mjs';

const NOW = Date.parse('2026-12-20T10:00:00+07:00');

test('một snapshot chung nuôi đủ 8 module quyết định', () => {
  const all = runAll(demoUnifiedSnapshot(NOW), { now: NOW });
  assert.equal(all.modules, 8);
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
  assert.equal(all.modules, 8);
  assert.equal(all.results.session.verdict, 'unknown');
});
