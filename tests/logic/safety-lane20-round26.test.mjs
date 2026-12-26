/* Lane 20 safety round 26 (2026-12-20): smelt config hard clamp.
 * Raising caps via config is intentional (red-dot-p1 pin), but
 * absurd values (99/9) had no ceiling. Clamp to native maxima
 * grade 18 / star 5; tightening still works.
 * Soaring/refining audited: material-count checked, left open.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('smelt tier/star config is dead: all native-eligible smelt (Abigail 2026-12-26)', async () => {
  globalThis.window = globalThis;
  globalThis._et = { getNameById: () => 'Trang bi' };
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/00-spending-policy.mjs')).href + '?round26=1');
  mod.initialize?.();
  const guard = globalThis.KVPV_SMELT_GUARD;
  globalThis.KVPV_SMELT_GUARD_CONFIG = { maxStage: 0, maxStar: 0 };
  const cfg = guard.config();
  assert.equal(cfg.maxStage, undefined);
  assert.equal(cfg.maxStar, undefined);
  assert.deepEqual(guard.filter([[1404000, 1, 'u-high']]), [[1404000, 1, 'u-high']],
    'bậc 14 sao 3 smelts despite legacy caps');
  delete globalThis.KVPV_SMELT_GUARD_CONFIG;
});
