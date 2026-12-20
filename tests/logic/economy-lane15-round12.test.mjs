/* Làn 15 vòng 12: bag-open status bản copy + stats chuẩn hoá.
 *   node --test tests/logic/economy-lane15-round12.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
test('bag-open status copies state and exposes stats', async () => {
  const mod = await load('72-bag-open-session.mjs', '?lane15r12=1');
  mod.initialize();
  try {
    const api = globalThis.KVPV_BAG_OPEN_SESSION;
    const st = api.status();
    assert.deepEqual(Object.keys(st.stats).sort(),
      ['confirmed', 'done', 'pending', 'requests', 'skipped']);
    assert.equal(st.stats.pending, false);
    st.done.push('hacked'); st.history.push({ skipped: 'x' });
    const again = api.status();
    assert.equal(again.done.includes('hacked'), false, 'done is a copy');
    assert.equal(again.stats.skipped, 0, 'history is a copy');
  } finally { globalThis.KVPV_BAG_OPEN_SESSION?.stop?.(); }
});
