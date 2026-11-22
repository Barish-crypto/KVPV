import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { summarizeReport, maskedActor, getModuleCatalog } = require('../tools/kvpv-dashboard/server.cjs');

const build = 'abcdef123456';
const actor = '10158939833447';

function baseReport(overrides = {}) {
  return {
    schema: 1,
    actor,
    at: Date.now(),
    heartbeatAt: Date.now(),
    build,
    sourceBuild: build,
    modulePresence: [
      { file: '01-red-dot-module.js', present: ['KVPV_RED_DOT'] },
      { file: '02-scene.js', present: [] },
      { file: '99-missing.js', present: [] }
    ],
    combat: {
      state: 'combat_dispatch_wait',
      activeController: 'far',
      targetName: 'Boss',
      targetHP: [80, 100],
      distance: 305.6,
      hitReason: 'cooldown',
      timerActive: true,
      tickAgeMs: 12
    },
    comboPolicy: {
      cadence: 3,
      basicOrder: [8005, 8004, 8002, 8003, 8001],
      useReadyRowsOnly: true,
      nativeCooldownPreserved: true
    },
    allowKNB: false,
    eventSchedule: {
      data: {
        tz: 'Asia/Ho_Chi_Minh',
        localTime: '19:35',
        active: [{ key: 'tien_ton', name: 'Tiên Tôn', time: '19:30-19:45', dateKey: '2026-11-22', action: 'auto', priority: 5 }],
        upcoming: [{ key: 'vinh_du', name: 'Vinh Dự', time: '19:45-20:00', dateKey: '2026-11-22', action: 'auto', priority: 6 }]
      },
      catalog: [
        { key: 'tranh_ba_dinh_cao', name: 'Tranh Bá Đỉnh Cao', days: [2, 4, 6], slots: ['21:00-21:30'], action: 'auto', entry: 'tranh_ba_dinh_cao', priority: 3 },
        { key: 'boss_thien_mo', name: 'Thiên Mộ', days: [0, 1, 2, 3, 4, 5, 6], slots: ['06:00-03:00'], unlock: 'Liên server đủ 28 ngày', priority: 20 }
      ]
    },
    eventPriority: {
      reason: 'yield_to_tien_ton',
      hold: { key: 'tien_ton', name: 'Tiên Tôn', phase: 'opening', mode: 'auto', minutesUntil: 0 },
      eventEntry: { key: 'tien_ma', attempts: 2, maxAttempts: 3, nextRetryInMs: 15000, lastReason: 'entry_ack_timeout' },
      confirmedEvents: 4,
      history: [
        { kind: 'native_enter', detail: 'tien_ma/1' },
        { kind: 'entry_ack_timeout', detail: 'tien_ma/1' }
      ]
    },
    dailyTrial: { phase: 'WAITING', reason: 'other_scene', knbInspireAllowed: false },
    redDots: [],
    redDotCatalog: [],
    desktopControl: { modules: {} },
    ...overrides
  };
}

test('maskedActor hides the actor id', () => {
  assert.equal(maskedActor(actor), '101…447');
  assert.equal(maskedActor('123'), '***');
});

test('summarizeReport counts modules with a non-empty present array', () => {
  const summary = summarizeReport(baseReport(), `${actor}.json`);
  assert.ok(summary, 'valid report must be summarized');
  assert.equal(summary.modules, 1, 'only one module has a present api');
  assert.equal(summary.watcher, undefined, 'dead watcher telemetry must not be exposed');
  assert.equal(summary.allowKNB, false);
  assert.equal(summary.dailyTrial.knbInspireAllowed, false);
});

test('summarizeReport projects combat and combo policy without leaking raw fields', () => {
  const summary = summarizeReport(baseReport(), `${actor}.json`);
  assert.equal(summary.combat.state, 'combat_dispatch_wait');
  assert.equal(summary.combat.activeController, 'far');
  assert.deepEqual(summary.combat.targetHP, [80, 100]);
  assert.equal(summary.combat.timerActive, true);
  assert.equal(summary.combat.stall, '');
  assert.deepEqual(summary.comboPolicy.basicOrder, [8005, 8004, 8002, 8003, 8001]);
  assert.equal(summary.comboPolicy.cadence, 3);
  assert.equal(summary.comboPolicy.useReadyRowsOnly, true);
  assert.equal(summary.actor, '101…447');
  assert.ok(!JSON.stringify(summary).includes(actor), 'raw actor id must not reach the browser');
});

test('summarizeReport sanitizes hostile oversized values', () => {
  const summary = summarizeReport(baseReport({
    combat: { state: 'x'.repeat(500), targetHP: [NaN, -1], distance: Infinity, tickAgeMs: -5 },
    comboPolicy: { cadence: 999, basicOrder: [1, 8001, 99999] },
    allowKNB: true,
    dailyTrial: { knbInspireAllowed: true }
  }), `${actor}.json`);
  assert.equal(summary.combat.state.length, 40);
  assert.deepEqual(summary.combat.targetHP, [null, null]);
  assert.equal(summary.combat.distance, null);
  assert.equal(summary.combat.tickAgeMs, null);
  assert.equal(summary.comboPolicy.cadence, null);
  assert.deepEqual(summary.comboPolicy.basicOrder, [8001]);
  assert.equal(summary.allowKNB, true);
  assert.equal(summary.dailyTrial.knbInspireAllowed, true);
});

test('summarizeReport rejects malformed reports', () => {
  assert.equal(summarizeReport({ ...baseReport(), schema: 2 }, `${actor}.json`), null);
  assert.equal(summarizeReport(baseReport(), 'other.json'), null);
  assert.equal(summarizeReport({ ...baseReport(), build: 'xyz' }, `${actor}.json`), null);
});

test('summarizeReport projects client-derived event schedule and entry retry', () => {
  const summary = summarizeReport(baseReport(), `${actor}.json`);
  assert.equal(summary.eventSchedule.localTime, '19:35');
  assert.equal(summary.eventSchedule.tz, 'Asia/Ho_Chi_Minh');
  assert.equal(summary.eventSchedule.active[0].key, 'tien_ton');
  assert.equal(summary.eventSchedule.active[0].priority, 5);
  assert.equal(summary.eventSchedule.upcoming[0].key, 'vinh_du');
  assert.equal(summary.eventSchedule.catalog.length, 2);
  const dinhCao = summary.eventSchedule.catalog.find(e => e.key === 'tranh_ba_dinh_cao');
  assert.deepEqual(dinhCao.days, [2, 4, 6], 'mature-server weekdays must survive projection');
  const thienMo = summary.eventSchedule.catalog.find(e => e.key === 'boss_thien_mo');
  assert.ok(thienMo.unlock.includes('28'));
  assert.equal(summary.eventPriority.hold.key, 'tien_ton');
  assert.equal(summary.eventPriority.eventEntry.attempts, 2);
  assert.equal(summary.eventPriority.eventEntry.maxAttempts, 3);
  assert.equal(summary.eventPriority.eventEntry.nextRetryInMs, 15000);
  assert.equal(summary.eventPriority.eventEntry.lastReason, 'entry_ack_timeout');
  assert.equal(summary.eventPriority.confirmedEvents, 4);
  assert.equal(summary.eventPriority.history.length, 2);
});

test('event projection sanitizes hostile values and degrades gracefully', () => {
  const summary = summarizeReport(baseReport({
    eventSchedule: {
      data: { active: [{ key: 'x'.repeat(200), name: 'y'.repeat(300), priority: 999, dateKey: 'not-a-date' }], upcoming: 'bad' },
      catalog: [{ key: 'k', days: [-1, 7, 2.5, 3, 4], unlock: 'z'.repeat(400), slots: ['a'.repeat(100)] }]
    },
    eventPriority: {
      eventEntry: { attempts: -3, nextRetryInMs: Infinity, lastReason: 'r'.repeat(200) },
      history: new Array(30).fill(0).map((_, i) => ({ kind: 'k' + i, detail: 'd'.repeat(200) }))
    }
  }), `${actor}.json`);
  assert.equal(summary.eventSchedule.active[0].key.length, 60);
  assert.equal(summary.eventSchedule.active[0].name.length, 80);
  assert.equal(summary.eventSchedule.active[0].priority, null);
  assert.equal(summary.eventSchedule.active[0].dateKey, null);
  assert.ok(Array.isArray(summary.eventSchedule.upcoming) && summary.eventSchedule.upcoming.length === 0);
  assert.deepEqual(summary.eventSchedule.catalog[0].days, [3, 4]);
  assert.equal(summary.eventSchedule.catalog[0].unlock.length, 120);
  assert.equal(summary.eventPriority.eventEntry.attempts, null);
  assert.equal(summary.eventPriority.eventEntry.nextRetryInMs, null);
  assert.equal(summary.eventPriority.eventEntry.lastReason.length, 80);
  assert.equal(summary.eventPriority.history.length, 8);

  const absent = summarizeReport(baseReport({ eventSchedule: undefined, eventPriority: undefined }), `${actor}.json`);
  assert.deepEqual(absent.eventSchedule.active, []);
  assert.deepEqual(absent.eventSchedule.catalog, []);
  assert.equal(absent.eventPriority.eventEntry, null);
  assert.ok(!JSON.stringify(absent).includes(actor));
});

test('module catalog covers all 98 schema modules with deterministic order', () => {
  const catalog = getModuleCatalog();
  assert.equal(catalog.length, 98);
  const keys = new Set(catalog.map(module => module.file));
  assert.equal(keys.size, 98);
  const groupOrder = ['Giao tranh (tự chọn theo map)', 'Hằng ngày', 'PvP', 'Khác'];
  for (let i = 1; i < catalog.length; i++) {
    const previous = catalog[i - 1];
    const current = catalog[i];
    const groupDiff = groupOrder.indexOf(previous.group) - groupOrder.indexOf(current.group);
    assert.ok(groupDiff < 0 || (groupDiff === 0 && previous.label.localeCompare(current.label, 'vi') <= 0),
      `catalog must be sorted: ${previous.file} before ${current.file}`);
  }
});
