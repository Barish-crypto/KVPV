/* Bulk "Bật tất cả module" hardening (2026-12-29): modules that spend KNB
 * (20-daily-trial paidSweep) must not be armed by the bulk toggle; an
 * individual tick remains the explicit opt-in. Bulk OFF still turns them off. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { makeHarness } = require('../../tools/runtime-console.cjs');

test('module panel bulk ON skips KNB spenders, individual toggle still enables them', () => {
  const harness = makeHarness({ sceneRpc: true });
  harness.boot();
  const s = harness.sandbox;
  const panel = s.KVPV_MODULE_PANEL;
  assert.equal(typeof panel.bulk, 'function');
  assert.equal(panel.spendReason('KVPV_DAILY_TRIAL'), 'quét thí luyện trả phí (paidSweep)');
  assert.equal(panel.spendReason('KVPV_DAILY_CORE'), null);

  s.KVPV_DAILY_TRIAL.stop();
  assert.equal(s.KVPV_DAILY_TRIAL.status().enabled, false);
  const on = panel.bulk(true);
  assert.ok(on.skipped.some(item => item.name === 'KVPV_DAILY_TRIAL'));
  assert.equal(s.KVPV_DAILY_TRIAL.status().enabled, false, 'bulk ON must not arm paidSweep');

  assert.equal(panel.toggle('KVPV_DAILY_TRIAL', true), true);
  assert.equal(s.KVPV_DAILY_TRIAL.status().enabled, true, 'individual tick is explicit opt-in');

  const off = panel.bulk(false);
  assert.equal(off.skipped.length, 0);
  assert.equal(s.KVPV_DAILY_TRIAL.status().enabled, false, 'bulk OFF still disables spenders');
  assert.equal(harness.report().errors.length, 0);
});
