/* Bulk "Bật tất cả module" hardening (2026-12-29): modules that spend KNB
 * (20-daily-trial paidSweep) must not be armed by the bulk toggle while
 * paidSweep is ON; an individual tick remains the explicit opt-in. With
 * paidSweep OFF the module spends nothing, so bulk ON may enable it. Bulk
 * OFF always disables everything. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { makeHarness } = require('../../tools/runtime-console.cjs');

test('paidSweep defaults OFF and bulk ON skips the spender only while it is ON', () => {
  const harness = makeHarness({ sceneRpc: true });
  harness.boot();
  const s = harness.sandbox;
  const panel = s.KVPV_MODULE_PANEL;
  const trial = s.KVPV_DAILY_TRIAL;
  assert.equal(typeof panel.bulk, 'function');
  assert.equal(trial.status().paidSweep, false, 'paid sweep must default OFF');
  assert.equal(panel.spendReason('KVPV_DAILY_TRIAL'), null, 'OFF spends nothing');
  assert.equal(panel.spendReason('KVPV_DAILY_CORE'), null);

  // OFF: bulk ON may enable the module (no KNB spend possible).
  trial.stop();
  panel.bulk(true);
  assert.equal(trial.status().enabled, true);

  // ON: bulk ON must skip it and report why.
  trial.configure({ paidSweep: true });
  assert.equal(trial.status().paidSweep, true);
  assert.equal(panel.spendReason('KVPV_DAILY_TRIAL'), 'quét thí luyện trả phí (paidSweep)');
  trial.stop();
  const on = panel.bulk(true);
  assert.ok(on.skipped.some(item => item.name === 'KVPV_DAILY_TRIAL'));
  assert.equal(trial.status().enabled, false, 'bulk ON must not arm paidSweep');

  // Individual tick is the explicit opt-in.
  assert.equal(panel.toggle('KVPV_DAILY_TRIAL', true), true);
  assert.equal(trial.status().enabled, true);

  // Bulk OFF still disables spenders.
  const off = panel.bulk(false);
  assert.equal(off.skipped.length, 0);
  assert.equal(trial.status().enabled, false);
  assert.equal(harness.report().errors.length, 0);
});

test('module panel pins: ledger readout + unlock button + paid-sweep checkbox', async () => {
  const { readFileSync } = await import('node:fs');
  const { fileURLToPath } = await import('node:url');
  const path = await import('node:path');
  const src = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../esm/modules/43-context-brain.mjs'), 'utf8');
  assert.match(src, /id='kvpv-module-panel-ledger'/);
  assert.match(src, /id='kvpv-module-panel-ledger-summary'/);
  assert.match(src, /data-kvpv-ledger-unlock/);
  assert.match(src, /W\.KVPV_ENTRY_LEDGER\?\.unlock\?\.\(item\.target\)/);
  assert.match(src, /id='kvpv-module-panel-paid-sweep'/);
  assert.match(src, /W\.KVPV_DAILY_TRIAL\?\.configure\?\.\(\{paidSweep:psBox\.checked\}\)/);
  assert.match(src, /renderLedger\(\)/);
});
