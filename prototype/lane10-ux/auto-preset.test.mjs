import assert from 'node:assert/strict';
import test from 'node:test';
import { choosePreset, demoPresetSnapshot } from './auto-preset.mjs';

const NOW = Date.parse('2026-12-20T20:00:00+07:00');
const base = {
  now: NOW,
  currentPreset: 'farm',
  currentSinceAt: NOW - 30 * 60000,
  actor: { recognized: true, isDead: false, bagFull: false },
  daily: { remaining: 0, unknown: 0 },
};

test('còn daily thì preset daily thắng farm/boss (P1)', () => {
  const r = choosePreset({ ...base, daily: { remaining: 3, unknown: 0 }, boss: { windowOpen: true } });
  assert.equal(r.preset, 'daily');
  assert.equal(r.changed, true);
  assert.match(r.reason, /P1/);
});

test('daily xong mới farm; cửa sổ boss mở thì boss', () => {
  assert.equal(choosePreset(base).preset, 'farm');
  assert.equal(choosePreset({ ...base, boss: { windowOpen: true } }).preset, 'boss');
});

test('chết/túi đầy/chưa nhận diện: về safe ngay, bỏ qua dwell', () => {
  const fresh = { ...base, currentSinceAt: NOW - 60000 };
  for (const actor of [
    { recognized: true, isDead: true },
    { recognized: true, bagFull: true },
    { recognized: false },
  ]) {
    const r = choosePreset({ ...fresh, actor });
    assert.equal(r.preset, 'safe');
    assert.equal(r.urgent, true);
    assert.equal(r.heldByDwell, false);
  }
});

test('không nhảy preset qua lại: dwell giữ farm khi muốn sang boss', () => {
  const r = choosePreset({ ...base, currentSinceAt: NOW - 2 * 60000, boss: { windowOpen: true } });
  assert.equal(r.preset, 'farm');
  assert.equal(r.heldByDwell, true);
  assert.match(r.reason, /không nhảy qua lại/);
});

test('unknown daily giữ ở preset daily để phủ trước', () => {
  const r = choosePreset({ ...base, daily: { remaining: 0, unknown: 2 } });
  assert.equal(r.preset, 'daily');
  assert.match(r.reason, /chưa rõ/);
});

test('sự kiện manual-only sắp đóng: không tự vào; sự kiện thường thì ưu tiên', () => {
  const manual = choosePreset({ ...base, event: { label: 'X', endsInMs: 5 * 60000, manualOnly: true } });
  assert.equal(manual.preset, 'farm');
  assert.match(manual.reason, /manual-only/);
  const normal = choosePreset({ ...base, currentSinceAt: NOW - 60000, event: { label: 'Y', endsInMs: 5 * 60000 } });
  assert.equal(normal.preset, 'boss');
  assert.equal(normal.urgent, true);
});

test('ngữ cảnh thiếu: giữ preset hiện tại, không đoán; demo chạy được', () => {
  const r = choosePreset({ now: NOW, currentPreset: 'boss', currentSinceAt: NOW - 3600000 });
  assert.equal(r.preset, 'boss');
  assert.match(r.reason, /chưa đủ rõ/);
  assert.equal(choosePreset(demoPresetSnapshot(NOW)).preset, 'daily');
});

test('pin vòng 34: daily mới xuất hiện bỏ qua dwell, không giữ farm', () => {
  const now = 1700000000000;
  const out = choosePreset({
    now, currentPreset: 'farm', currentSinceAt: now - 2 * 60000,
    actor: { recognized: true, isDead: false, bagFull: false },
    daily: { remaining: 1, unknown: 0 },
  }, { now });
  assert.equal(out.preset, 'daily');
  assert.equal(out.heldByDwell, false);
});
