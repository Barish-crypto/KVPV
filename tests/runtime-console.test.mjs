import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { makeHarness, run } = require('../tools/runtime-console.cjs');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');

test('generated full bundle boots with no initializer, timer or console errors', () => {
  const report = run({ steps: 120, stepMs: 100 });
  assert.equal(report.runtimeReady, '1.0.0');
  assert.equal(report.moduleSet, 97);
  assert.deepEqual(report.initErrors, {});
  assert.deepEqual(report.uncaught, []);
  assert.deepEqual(report.errors, []);
  assert.ok(report.drive.fired > 100, 'recurring module timers must actually run');
});

test('Linh Lung far-ring scenario starts TH300 at the 307 goal without errors', () => {
  const report = run({ scenario: 'LINH_LUNG', steps: 120, stepMs: 100 });
  assert.deepEqual(report.initErrors, {});
  assert.deepEqual(report.errors, []);
  const scope = report.calls.find(call => call.label === 'farScope.status');
  assert.equal(scope.value.kind, 'LINH_LUNG');
  assert.equal(scope.value.inside, true);
  const start = report.calls.find(call => call.label === 'mode.start');
  assert.equal(start.ok, true);
  assert.equal(start.value.mode, 'BOSS_TH300_SCAN');
  assert.equal(start.value.lastError, '');
  const th = report.calls.find(call => call.label === 'th300.status');
  assert.equal(th.value.running, true);
  assert.equal(th.value.goalDistance, 307);
  assert.ok(report.drive.fired > 100);
});

test('far-cast watchdog recovers a stalled skill sweep without waiting for AI', () => {
  const harness = makeHarness({ scenario: 'LINH_LUNG', stallSkill: true });
  harness.boot();
  harness.driveFarRing();
  harness.advance(100, 50);
  const watchdog = harness.sandbox.KVPV_MODE.status().farWatchdog;
  assert.equal(watchdog.recoveries, 1);
  assert.match(watchdog.lastReason, /skill_profile_rearm/);
  harness.injectSkills();
  harness.advance(100, 20);
  assert.ok(harness.sandbox.__KVPV_HARNESS_CASTS.length > 0, 'casts must resume after the self-heal');
  assert.deepEqual(harness.report().errors, []);
});

test('force-all ordering no longer blocks the V9 installer on later event modules', () => {
  const engine = read('esm/modules/04-engine.mjs');
  assert.ok(!engine.includes("missingV9.push('events24')"), 'EVENTS24 is installed after this module');
  assert.ok(!engine.includes("missingV9.push('events25')"), 'EVENTS25 is installed after this module');
  assert.match(engine, /event25:E25\?\.status\?\./);
  assert.match(engine, /event24Reward:E24\?\.worldRewardStatus\?\./);
  assert.match(engine, /E13\?\.stop\?\./);
  assert.match(engine, /E13\?\.start\?\./);
});
