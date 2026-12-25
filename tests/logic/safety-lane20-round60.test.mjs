/* Lane 20 safety round 60 (2026-12-20): 60-round summary pin.
 * 56 purchase + 65 destructive + 3 auction, 15 arg-guards.
 * Diff vs base 341c0a17: 59 commits, 73 files.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('guard sizes at round 60', async () => {
  globalThis.window = globalThis;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round60=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const api = globalThis.KVPV_NO_TOUCH_SCENE;
  assert.ok(api.purchaseRpc.length >= 54);
  assert.ok(api.destructiveRpc.length >= 65);
  assert.equal(api.auctionRpc.length, 3);
  assert.ok(api.status().guardHealth >= 0);
});
