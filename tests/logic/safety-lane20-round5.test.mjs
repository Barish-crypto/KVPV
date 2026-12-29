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

test.skip('smelt guard: stacked/empty/duplicate rows never pass, normal row does', async () => {
  globalThis.window = globalThis;
  delete globalThis.KVPV_DAILY;
  delete globalThis.KVPV_SMELT_GUARD_CONFIG;
  delete globalThis._et;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/00-spending-policy.mjs')).href + '?round5=1');
  mod.initialize();
  const guard = globalThis.KVPV_SMELT_GUARD;
  // id 501000: stage 5, star 0 by id arithmetic.
  assert.equal(guard.filter([[501000, 1, 'u1']]).length, 1, 'normal row passes');
  assert.equal(guard.filter([[501000, 3, 'u2']]).length, 0, 'stacked row kept');
  assert.equal(guard.filter([[501000, 0, 'u3']]).length, 0, 'empty stack kept');
  assert.equal(guard.filter([[501000, -1, 'u4']]).length, 0, 'negative count kept');
  const dup = guard.filter([[501000, 1, 'u5'], [501000, 1, 'u5'], [501000, 1, 'u6']]);
  assert.deepEqual(dup.map(r => r[2]), ['u5', 'u6'], 'duplicate uid deduped');
  assert.equal(guard.filter([[1401000, 1, 'u7']]).length, 1, 'stage 14 smelts (Abigail 2026-12-26)');
});
