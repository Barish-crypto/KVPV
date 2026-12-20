import assert from 'node:assert/strict';
import test from 'node:test';
import { demoUpdateSnapshot, verifyAfterUpdate } from './update-verify.mjs';

const NOW = Date.parse('2026-12-20T08:00:00+07:00');

test('build khớp + daily chạy: đạt, 0 chạm', () => {
  const result = verifyAfterUpdate(demoUpdateSnapshot(NOW), { now: NOW });
  assert.equal(result.verdict, 'pass');
  assert.equal(result.touchesRemaining, 0);
});

test('tab chạy build cũ: chưa đạt, chạm reload+F5', () => {
  const snap = demoUpdateSnapshot(NOW);
  snap.build.running = 'oldbuild1234';
  const result = verifyAfterUpdate(snap, { now: NOW });
  assert.equal(result.verdict, 'fail');
  assert.ok(result.touchesRemaining >= 1);
  assert.match(result.headline, /chưa đạt/);
});

test('còn việc daily mà không việc nào chạy: bot tự xếp lại, không tính đạt', () => {
  const snap = demoUpdateSnapshot(NOW);
  snap.daily = { remaining: 5, running: 0, blocked: 0 };
  snap.queue = { holder: '', waitingCount: 5 };
  const result = verifyAfterUpdate(snap, { now: NOW });
  assert.equal(result.verdict, 'fail');
  const step = result.steps.find((s) => s.id === 'daily_active');
  assert.equal(step.owner, 'auto');
});

test('thiếu dữ liệu daily: chưa rõ, không bao giờ là đạt', () => {
  const snap = demoUpdateSnapshot(NOW);
  delete snap.daily;
  delete snap.queue;
  const result = verifyAfterUpdate(snap, { now: NOW });
  assert.equal(result.verdict, 'unknown');
});

test('hết việc daily hôm nay: đạt dù không có holder', () => {
  const snap = demoUpdateSnapshot(NOW);
  snap.daily = { remaining: 0, running: 0, blocked: 0 };
  snap.queue = { holder: '', waitingCount: 0 };
  assert.equal(verifyAfterUpdate(snap, { now: NOW }).verdict, 'pass');
});
