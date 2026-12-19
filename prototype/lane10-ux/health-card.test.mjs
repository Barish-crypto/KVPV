import assert from 'node:assert/strict';
import test from 'node:test';
import { buildHealthCard, demoHealthSnapshot } from './health-card.mjs';

const NOW = Date.parse('2026-12-20T01:00:00+07:00');
const at = (minutes) => new Date(NOW + minutes * 60000).toISOString();

test('mọi thứ ổn: 0 lần chạm, bot tự chạy', () => {
  const card = buildHealthCard(demoHealthSnapshot(NOW), { now: NOW });
  assert.equal(card.overall, 'ok');
  assert.equal(card.touchesRemaining, 0);
  assert.match(card.markdown, /Người cần chạm vào: 0 lần/);
});

test('build lệch + chưa nhận diện + chờ duyệt = 3 lần chạm của người', () => {
  const card = buildHealthCard({
    generatedAt: at(0),
    actor: { recognized: false, isDead: false },
    build: { disk: 'aaaaaaaaaaaa', running: 'bbbbbbbbbbbb', pending: 'cccccccccccc' },
    profileSynced: true,
    governor: { level: 0 },
  }, { now: NOW });
  assert.equal(card.overall, 'fail');
  assert.equal(card.touchesRemaining, 3);
  assert.deepEqual(card.humanActions.map((c) => c.id), ['actor', 'build', 'pending']);
});

test('chết/quarantine/lỗi gần đây là việc bot tự xử lý, không tính chạm người', () => {
  const card = buildHealthCard({
    generatedAt: at(0),
    actor: { recognized: true, isDead: true },
    build: { disk: 'abc123def456', running: 'abc123def456', failed: { sha: 'dddddddddddd', reason: 'test fail' } },
    profileSynced: false,
    governor: { level: 2, driftMs: 80 },
    lastError: { at: at(-5), module: '03-daily-core', message: 'timeout' },
  }, { now: NOW });
  assert.equal(card.touchesRemaining, 0);
  assert.ok(card.autoActions.length >= 4);
  assert.match(card.markdown, /Governor \(chỉ đo\): level 2/);
  assert.match(card.markdown, /không chặn việc/);
});

test('thiếu dữ liệu là unknown + bot tự đọc lại, không đoán là ổn', () => {
  const card = buildHealthCard({}, { now: NOW });
  assert.equal(card.overall, 'warn');
  assert.equal(card.touchesRemaining, 0);
  assert.ok(card.checks.some((c) => c.status === 'unknown'));
  assert.doesNotMatch(card.markdown, /\[✓\] Nhận diện nhân vật/);
});

test('dữ liệu cũ và lỗi cũ không báo động giả', () => {
  const card = buildHealthCard({
    ...demoHealthSnapshot(NOW),
    generatedAt: at(-60),
    lastError: { at: at(-300), module: 'x', message: 'lỗi cũ' },
  }, { now: NOW });
  const fresh = card.checks.find((c) => c.id === 'fresh');
  const error = card.checks.find((c) => c.id === 'error');
  assert.equal(fresh.status, 'warn');
  assert.equal(error.status, 'ok');
});
