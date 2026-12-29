/* Lane 20 safety round 5 (2026-12-20): smelt guard row hardening.
 * Native lists (getCanFusionItems/getSmeltRank/getAnmlFusions)
 * already exclude equipped and subtype 9/10 rows, and holy gold
 * rows are filtered at every caller; the shared guard itself still
 * passed stacked rows (count>1, unknown whole-stack consumption),
 * empty stacks and duplicate uids (22-confirm-popups sends the
 * filtered ids verbatim). Guard now keeps those out and dedupes.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('smelt guard disabled: filter keeps every row as a copy and counts stats', async () => {
  globalThis.window = globalThis;
  delete globalThis.KVPV_DAILY;
  delete globalThis.KVPV_SMELT_GUARD_CONFIG;
  delete globalThis._et;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/00-spending-policy.mjs')).href + '?round5=1');
  mod.initialize();
  const guard = globalThis.KVPV_SMELT_GUARD;
  const before = guard.stats();
  const rows = [[501000, 1, 'u1'], [501000, 3, 'u2'], [501000, 0, 'u3'], [501000, -1, 'u4']];
  const kept = guard.filter(rows);
  assert.deepEqual(kept, rows, 'all rows kept while guard disabled');
  assert.notEqual(kept, rows, 'returns a copy, not the caller array');
  const dup = guard.filter([[501000, 1, 'u5'], [501000, 1, 'u5'], [501000, 1, 'u6']]);
  assert.deepEqual(dup.map(r => r[2]), ['u5', 'u5', 'u6'], 'duplicates not deduped while guard disabled');
  assert.equal(guard.filter([[1401000, 1, 'u7']]).length, 1);
  const after = guard.stats();
  assert.equal(after.filterCalls - before.filterCalls, 3);
  assert.equal(after.kept - before.kept, rows.length + 3 + 1);
  assert.equal(after.dropped, before.dropped, 'nothing dropped');
});
