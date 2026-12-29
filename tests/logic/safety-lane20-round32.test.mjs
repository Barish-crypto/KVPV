/* Lane 20 safety round 32 (2026-12-20): smelt keeps currency.
 * Gift-buy senders audited already blocked (Ttxp/TBMi/TMAJ).
 * SMELT_GUARD.filter stage/star arithmetic passes currency ids
 * (90140001 -> stage 1) -- a currency row in a native list could
 * be smelted. Known money ids now drop in filter by default.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('smelt filter disabled: currency rows are kept like any other row', async () => {
  globalThis.window = globalThis;
  globalThis._et = { getNameById: () => 'Trang bi' };
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/00-spending-policy.mjs')).href + '?round32=1');
  mod.initialize?.();
  const guard = globalThis.KVPV_SMELT_GUARD;
  const rows = [[90140001, 1, 'u-knb'], [94150001, 1, 'u-xj'], [502000, 1, 'u-normal']];
  const kept = guard.filter(rows);
  assert.deepEqual(kept.map(r => r[2]), ['u-knb', 'u-xj', 'u-normal']);
  assert.deepEqual(kept, rows);
});
