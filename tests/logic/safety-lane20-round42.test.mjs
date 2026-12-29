/* Lane 20 safety round 42 (2026-12-20): empty uid never smelts.
 * filter accepted uid ''/0 rows. Marry buy senders audited:
 * already blocked round 1.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('smelt filter disabled: empty uid rows are kept too', async () => {
  globalThis.window = globalThis;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/00-spending-policy.mjs')).href + '?round42=1');
  mod.initialize?.();
  const kept = globalThis.KVPV_SMELT_GUARD.filter([
    [501000, 1, ''],
    [501000, 1, 0],
    [501000, 1, 'u1'],
  ]);
  assert.deepEqual(kept.map(r => r[2]), ['', 0, 'u1']);
});
