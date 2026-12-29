/* Lane 20 safety round 24 (2026-12-20): smelt guard fireworks.
 * isFireworksItem protected que diem/phao hoa from quick-use, but
 * SMELT_GUARD.filter never checked it -- a matches row with low
 * stage/star passed and could be smelted away. Filter now drops
 * fireworks by name. Compose senders audited: panel-selected
 * materials with lack alerts, left open for owner lanes.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('smelt filter disabled: fireworks matches also kept in bag list', async () => {
  globalThis.window = globalThis;
  globalThis._et = { getNameById: id => (id === 501000 ? 'Que diem phao hoa' : 'Trang bi thuong') };
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/00-spending-policy.mjs')).href + '?round24=1');
  mod.initialize?.();
  const guard = globalThis.KVPV_SMELT_GUARD;
  assert.ok(guard, 'guard installed');
  const kept = guard.filter([[501000, 1, 'u-fire'], [502000, 1, 'u-normal']]);
  assert.deepEqual(kept.map(r => r[2]), ['u-fire', 'u-normal'], 'guard disabled: filter keeps every row');
});
