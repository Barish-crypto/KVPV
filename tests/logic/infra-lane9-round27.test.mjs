/* Làn 9 vòng 27: priorityOf cache (tier/rank tĩnh), giá trị không đổi.
 *   node --test tests/logic/infra-lane9-round27.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;

test('priorityOf stable for known and unknown files', async () => {
  delete globalThis.KVPV_BOT_MANAGER;
  const mod = await load('00-bot-manager.mjs', '?lane9r27=1');
  mod.initialize();
  const bm = globalThis.KVPV_BOT_MANAGER;
  for (let i = 0; i < 3; i++) {
    assert.equal(bm.priorityOf('03-daily-core.js'), 130);
    assert.equal(bm.priorityOf('unknown-file.js'), 150); // all-P1: tier1*100+misc rank50
    assert.equal(bm.priorityOf(''), 150);
    assert.equal(bm.priorityOf(null), 150);
  }
});
