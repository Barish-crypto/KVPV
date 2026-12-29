/* Lane 20 safety round 53 (2026-12-20): no-touch names never smelt.
 * filter only excluded fireworks by name; a Than Binh-named row
 * at low stage passed.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('smelt filter disabled: no-touch named rows are kept too', async () => {
  globalThis.window = globalThis;
  globalThis._et = { getNameById: id => (id === 501000 ? 'Thần Binh Kiếm' : 'Kiếm thường') };
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/00-spending-policy.mjs')).href + '?round53=1');
  mod.initialize?.();
  const kept = globalThis.KVPV_SMELT_GUARD.filter([
    [501000, 1, 'u1'],
    [502000, 1, 'u2'],
  ]);
  assert.deepEqual(kept.map(r => r[2]), ['u1', 'u2']);
  delete globalThis._et;
});
