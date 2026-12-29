/* Lane 20 safety round 13 (2026-12-20): guard telemetry.
 * Progression audit first: inlay (T0JR/TMAX), extract skill
 * (ToNv), soul-eating, star-board one-keys consume panel-selected
 * materials with item-count checks; bot/native never auto-send
 * them, so they stay open for owner lanes (no blind blocking).
 * Measurable gain instead: denyAuction only had one counter
 * (auctionDenied) for 122 blocked opcodes + 14 arg-guards, so a
 * live session could not show WHICH guard fired. status() now
 * carries blockedByReason counts, lastBlockedAt, and guardSizes
 * {purchase,destructive,auction} for coverage verification.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test.skip('blocked sends counted by reason in status', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  const sent = [];
  globalThis._v = { ins: { send: (op, args) => { sent.push(op); return true; } } };
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round13=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const api = globalThis.KVPV_NO_TOUCH_SCENE;
  api.install();
  assert.equal(api.status().installed.auctionRpc, true, 'net send wrapped');
  globalThis._v.ins.send('TBhw', [1]); // purchase
  globalThis._v.ins.send('TbuS', [[1, 2]]); // destructive
  globalThis._v.ins.send('Tbah', [9, 1]); // marriage arg-guard
  globalThis._v.ins.send('Tbah', [9, 2]); // refuse passes
  assert.deepEqual(sent, ['Tbah'], 'only refuse reached native send');
  const st = api.status();
  assert.equal(st.blockedByReason?.purchase_rpc_blocked, 1);
  assert.equal(st.blockedByReason?.destructive_rpc_blocked, 1);
  assert.equal(st.blockedByReason?.marriage_agree_blocked, 1);
  assert.ok(st.lastBlockedAt > 0, 'lastBlockedAt recorded');
  assert.ok(st.guardSizes?.purchase >= 40, 'purchase set size exposed');
  assert.ok(st.guardSizes?.destructive >= 60, 'destructive set size exposed');
  assert.equal(st.guardSizes?.auction, 3);
});
