/* Lane 20 safety round 54 (2026-12-20): companion names never smelt.
 * Round 53 covered 5 systems; boi duong Linh Thu/Ngu Thu left.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('smelt filter disabled: companion-system rows are kept too', async () => {
  globalThis.window = globalThis;
  globalThis._et = { getNameById: id => (id === 501000 ? 'Bồi dưỡng Linh Thú đan' : id === 502000 ? 'Bồi dưỡng Ngự Thú đan' : 'Kiếm thường') };
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/00-spending-policy.mjs')).href + '?round54=1');
  mod.initialize?.();
  const kept = globalThis.KVPV_SMELT_GUARD.filter([
    [501000, 1, 'u1'],
    [502000, 1, 'u2'],
    [500000, 1, 'u3'],
  ]);
  assert.deepEqual(kept.map(r => r[2]), ['u1', 'u2', 'u3']);
  delete globalThis._et;
});
