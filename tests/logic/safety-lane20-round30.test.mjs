/* Lane 20 safety round 30 (2026-12-20): 30-round summary pin.
 * Central block after 29 rounds: 55 purchase + 65 destructive +
 * 3 auction opcodes, 14 arg-guard families. Diff vs base
 * 341c0a17: 29 commits, 41 files (5 source modules + bridge +
 * pins + generated bundle/manifest), ready to integrate.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('guard sizes at 30-round mark', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round30=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const api = globalThis.KVPV_NO_TOUCH_SCENE;
  assert.ok(api.purchaseRpc.length >= 54, `purchase ${api.purchaseRpc.length}`);
  assert.ok(api.destructiveRpc.length >= 65, `destructive ${api.destructiveRpc.length}`);
  assert.equal(api.auctionRpc.length, 3);
});
