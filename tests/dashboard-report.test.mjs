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
