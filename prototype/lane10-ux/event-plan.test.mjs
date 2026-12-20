import assert from 'node:assert/strict';
import test from 'node:test';
import { demoEventSnapshot, planEvents } from './event-plan.mjs';

const NOW = Date.parse('2026-12-20T19:00:00+07:00');
const MIN = 60000;

test('sự kiện được phép đang mở: bot tự vào, manual-only chỉ nhắc', () => {
  const plan = planEvents(demoEventSnapshot(NOW));
  assert.equal(plan.rows[0].action, 'enter_now');
  assert.equal(plan.rows[0].owner, 'auto');
  assert.equal(plan.rows[1].action, 'remind');
  assert.equal(plan.rows[1].owner, 'human');
  assert.equal(plan.nextEnter, 'Tầm Tiên Vấn Đạo');
  assert.equal(plan.touchesRemaining, 1);
});

test('thiếu lịch: unknown, không đoán giờ, không tự vào', () => {
  const plan = planEvents(demoEventSnapshot(NOW));
  assert.equal(plan.rows[2].action, 'unknown');
});

test('chồng nhau: vào sự kiện đóng sớm nhất trước', () => {
  const plan = planEvents({
    now: NOW,
    events: [
      { name: 'Đóng muộn', startAt: NOW - MIN, endAt: NOW + 60 * MIN, autoEnterAllowed: true },
      { name: 'Đóng sớm', startAt: NOW - MIN, endAt: NOW + 10 * MIN, autoEnterAllowed: true },
    ],
  });
  assert.equal(plan.nextEnter, 'Đóng sớm');
});

test('bận việc dở ACK: chờ nếu còn kịp, at_risk nếu kéo qua giờ đóng', () => {
  const base = { now: NOW, events: [{ name: 'E', startAt: NOW - MIN, endAt: NOW + 20 * MIN, autoEnterAllowed: true }] };
  assert.equal(planEvents({ ...base, busyUntil: NOW + 5 * MIN }).rows[0].action, 'wait_busy');
  assert.equal(planEvents({ ...base, busyUntil: NOW + 30 * MIN }).rows[0].action, 'at_risk');
});

test('đã vào/đã đóng: done/missed, 0 chạm', () => {
  const plan = planEvents({
    now: NOW,
    events: [
      { name: 'A', startAt: NOW - 30 * MIN, endAt: NOW + 30 * MIN, entered: true, autoEnterAllowed: true },
      { name: 'B', startAt: NOW - 90 * MIN, endAt: NOW - 30 * MIN, autoEnterAllowed: true },
    ],
  });
  assert.deepEqual(plan.rows.map((r) => r.action), ['done', 'missed']);
  assert.equal(plan.touchesRemaining, 0);
});
