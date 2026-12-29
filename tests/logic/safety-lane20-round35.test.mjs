/* Lane 20 safety round 35 (2026-12-20): status exposes halt.
 * guardHealth read 100 with no explicit halt flag; integration
 * had to dig spendHalt. status().spendHalted now explicit.
 * Decompose senders: none beyond resolve already blocked.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('status spendHalted explicit', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_SPEND_HALTED = true;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round35=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  // Guard disabled: initialize clears any stale halt flag/persisted latch.
  assert.equal(globalThis.KVPV_NO_TOUCH_SCENE.status().spendHalted, false);
  globalThis.__KVPV_SPEND_HALTED = true;
  assert.equal(globalThis.KVPV_NO_TOUCH_SCENE.status().spendHalted, true);
  globalThis.__KVPV_SPEND_HALTED = false;
  assert.equal(globalThis.KVPV_NO_TOUCH_SCENE.status().spendHalted, false);
});
