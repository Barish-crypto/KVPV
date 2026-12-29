/* Lane 20 safety round 58 (2026-12-20): panel-lock cap at read.
 * USER_UI_UNTIL far future exempted auction indefinitely;
 * setter cap is 600s, reader now ignores beyond that.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('far-future panel lock: guard disabled passes through, 600s read cap pin stays', async () => {
  globalThis.window = globalThis;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round58=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = Date.now() + 3600000;
  const v = globalThis.KVPV_NO_TOUCH_SCENE.checkAuction('panel', 903, []);
  assert.deepEqual(v, { blocked: false, reason: 'guard_disabled' });
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  assert.match(s, /uiUntil-now<=600000/);
  globalThis.__KVPV_USER_UI_UNTIL = 0;
});
