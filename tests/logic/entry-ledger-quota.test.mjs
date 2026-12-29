/* Shared daily entry-quota ledger (2026-12-29): dungeons/bosses/trials have
 * daily participation counts and modules run in bulk. The ledger lives in
 * 02-scene and wraps rqEtScene/swpCpy: declared/native quotas deny exhausted,
 * in-flight or day-locked targets; undeclared map hops stay untouched;
 * manual clicks are never denied. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { makeHarness } = require('../../tools/runtime-console.cjs');

test('entry ledger: wraps native entry, confirms on scene change, denies exhausted quota', () => {
  const harness = makeHarness({ sceneRpc: true, sceneAckMs: 0 });
  harness.boot();
  const s = harness.sandbox;
  const ledger = s.KVPV_ENTRY_LEDGER;
  assert.equal(ledger.installed(), true);
  const rpc = s._Ba._sst._Cht.inst;
  const calls = s.__KVPV_HARNESS_SCENE_CALLS || [];
  calls.length = 0;

  ledger.observe(2051, { remaining: 1, cap: 1, source: 'probe' });
  assert.equal(rpc.rqEtScene(2051, 1), true);
  assert.equal(calls.length, 1);
  harness.advanceExact(10);
  ledger.reconcile();
  const after = ledger.status();
  const row = after.targets.find(item => item.target === 2051);
  assert.equal(row.confirmed, 1);
  assert.equal(row.sent, 1);
  assert.equal(after.blocked.some(item => item.target === 2051 && item.reason === 'daily_cap_reached'), true);

  // Cap reached: the wrapper refuses before calling native.
  assert.equal(rpc.rqEtScene(2051, 1), false);
  assert.equal(calls.length, 1);
  assert.equal(ledger.status().stats.denied, 1);
  // Undeclared targets are observed only, never denied.
  assert.equal(ledger.allow(9999, { via: 'rqEtScene' }).allow, true);
  // Ledger persists per actor+day.
  const stored = Object.keys(s.localStorage?.dump?.() || {}).filter(key => key.startsWith('kvpv_entry_ledger_v1_'));
  assert.equal(stored.length, 1);
});

test('entry ledger: ambiguous ACK backs off once then locks declared target for the day', () => {
  const harness = makeHarness({ sceneRpc: true, sceneAck: false });
  harness.boot();
  const s = harness.sandbox;
  const ledger = s.KVPV_ENTRY_LEDGER;
  const rpc = s._Ba._sst._Cht.inst;
  ledger.observe(2052, { remaining: 2, cap: 2, source: 'probe' });

  assert.equal(rpc.rqEtScene(2052, 1), true);
  assert.equal(ledger.allow(2052, { via: 'rqEtScene' }).reason, 'entry_in_flight');
  harness.advanceExact(26000);
  assert.equal(ledger.allow(2052, { via: 'rqEtScene' }).reason, 'entry_backoff');
  harness.advanceExact(31000);
  assert.equal(ledger.allow(2052, { via: 'rqEtScene' }).allow, true);
  assert.equal(rpc.rqEtScene(2052, 1), true);
  harness.advanceExact(26000);
  assert.equal(ledger.allow(2052, { via: 'rqEtScene' }).reason, 'entry_locked_for_day');
  assert.equal(rpc.rqEtScene(2052, 1), false);

  // Manual click (trusted UI window) is never denied, even on a locked target.
  s.__KVPV_USER_UI_UNTIL = Date.now() + 5000;
  assert.equal(rpc.rqEtScene(2052, 1), true);

  // Undeclared map hops never lock or back off.
  assert.equal(rpc.rqEtScene(8888, 1), true);
  harness.advanceExact(26000);
  assert.equal(ledger.allow(8888, { via: 'rqEtScene' }).allow, true);
  harness.advanceExact(31000);
  assert.equal(rpc.rqEtScene(8888, 1), true);
  harness.advanceExact(26000);
  assert.equal(ledger.allow(8888, { via: 'rqEtScene' }).allow, true);
  assert.deepEqual(harness.report().errors, []);
});

test('entry ledger: manual unlock clears day lock, keeps sent/confirmed counts', () => {
  const harness = makeHarness({ sceneRpc: true, sceneAck: false });
  harness.boot();
  const s = harness.sandbox;
  const ledger = s.KVPV_ENTRY_LEDGER;
  const rpc = s._Ba._sst._Cht.inst;
  ledger.observe(2053, { remaining: 2, cap: 2, source: 'probe' });
  assert.equal(rpc.rqEtScene(2053, 1), true);
  harness.advanceExact(26000);
  harness.advanceExact(31000);
  assert.equal(rpc.rqEtScene(2053, 1), true);
  harness.advanceExact(26000);
  assert.equal(ledger.allow(2053, { via: 'rqEtScene' }).reason, 'entry_locked_for_day');
  const before = ledger.status().targets.find(t => t.target === 2053);
  const row = ledger.unlock(2053);
  assert.equal(row.lockedDay, false);
  assert.equal(row.sent, before.sent);
  assert.equal(row.timeouts, 0);
  assert.equal(ledger.allow(2053, { via: 'rqEtScene' }).allow, true);
  assert.equal(ledger.unlock(99999), null);
  assert.deepEqual(harness.report().errors, []);
});
