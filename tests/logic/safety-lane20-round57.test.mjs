/* Lane 20 safety round 57 (2026-12-20): future trusted-input.
 * Future __KVPV_LAST_TRUSTED_INPUT_AT made age negative and
 * exempted purchase/watchdog indefinitely.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('future trusted input: guard disabled passes through, future-timestamp pin stays', async () => {
  const fs = await import('node:fs');
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  assert.match(s, /const manual=lastTrusted&&nowMs>=lastTrusted&&nowMs-lastTrusted<8000;/);
  globalThis.window = globalThis;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round57=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now() + 3600000;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  const v = globalThis.KVPV_NO_TOUCH_SCENE.checkAuction('rpc', 'Tzbh', [[]]);
  assert.deepEqual(v, { blocked: false, reason: 'guard_disabled' });
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
});
