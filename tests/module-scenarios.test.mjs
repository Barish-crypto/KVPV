import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { run, loadConfig } = require('../tools/module-scenarios.cjs');

test('module scenario config drives the guard and passes every auto-check', () => {
  const result = run();
  assert.deepEqual(result.failures, []);
  assert.equal(result.ok, true);
  assert.ok(result.modules >= 32);
  assert.ok(result.scenarios >= 4);
});

test('module scenario config pins Beast cooldown and common-map bypass', () => {
  const config = loadConfig();
  assert.equal(config.version, 1);
  assert.equal(config.defaults.commonSceneBypass, true);
  const beast = config.modules.find(module => module.global === 'KVPV_BEAST_ISLAND');
  assert.equal(beast?.holdOwner, 'infinite_cycle_cooldown');
  assert.deepEqual(beast?.deadlinePaths, ['infiniteCycle.nextEntryAt']);
  // Auto-hold is a per-user dashboard choice, so pin the wiring rather than
  // the current on/off value (it can be toggled without changing this config).
  const demon = config.modules.find(module => module.global === 'KVPV_DEMON_KING_RECOVERY');
  assert.equal(typeof demon?.autoHold, 'boolean');
});
