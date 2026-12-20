import assert from 'node:assert/strict';
import test from 'node:test';
import { demoQuizSnapshot, planQuizBackup, snapshotFileName } from './quiz-backup-plan.mjs';

const NOW = Date.parse('2026-12-20T08:00:00+07:00');

test('chưa kết nối file: rủi ro cao, đúng 1 chạm người duy nhất', () => {
  const plan = planQuizBackup(demoQuizSnapshot(NOW));
  assert.equal(plan.action, 'connect_file_once');
  assert.equal(plan.owner, 'human');
  assert.equal(plan.risk, 'high');
  assert.equal(plan.touchesRemaining, 1);
  assert.match(plan.reason, /321 câu/);
});

test('đã kết nối nhưng chưa có mốc sao lưu: bot tự sao lưu ngay', () => {
  const plan = planQuizBackup({ now: NOW, answerCount: 321, fileConnected: true });
  assert.equal(plan.action, 'backup_now');
  assert.equal(plan.owner, 'auto');
  assert.equal(plan.touchesRemaining, 0);
});

test('học thêm đủ câu mới hoặc sao lưu quá cũ: bot tự sao lưu', () => {
  const fresh = { now: NOW, answerCount: 335, fileConnected: true, lastBackupAt: NOW - 3600000, lastBackupCount: 321 };
  assert.equal(planQuizBackup(fresh).action, 'backup_now');
  const stale = { ...fresh, answerCount: 322, lastBackupAt: NOW - 48 * 3600000, lastBackupCount: 321 };
  assert.equal(planQuizBackup(stale).action, 'backup_now');
});

test('sao lưu nhiều hơn kho: kiểm chứng, không ghi đè', () => {
  const plan = planQuizBackup({
    now: NOW, answerCount: 300, fileConnected: true,
    lastBackupAt: NOW - 3600000, lastBackupCount: 321,
  });
  assert.equal(plan.action, 'verify');
  assert.match(plan.reason, /không ghi đè/);
});

test('khớp và mới: ok, 0 chạm; tên file snapshot có mốc + số câu', () => {
  const plan = planQuizBackup({
    now: NOW, answerCount: 321, fileConnected: true,
    lastBackupAt: NOW - 3600000, lastBackupCount: 321,
  });
  assert.equal(plan.action, 'ok');
  assert.equal(plan.touchesRemaining, 0);
  assert.match(snapshotFileName(NOW, 321), /^kvpv-quiz-bank-\d{8}-\d{4}-321cau\.jsonl$/);
});

test('snapshot rỗng không crash, mặc định coi như chưa kết nối', () => {
  assert.equal(planQuizBackup({ now: NOW }).action, 'connect_file_once');
  assert.equal(planQuizBackup().owner, 'human');
});
