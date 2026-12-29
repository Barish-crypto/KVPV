/* Làn 15 vòng 10: quick-use status kèm guardStats + kích thước sent/failures.
 *   node --test tests/logic/economy-lane15-round10.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
test('quick-use status exposes guard stats and tracked sizes', async () => {
  const policy = await load('00-spending-policy.mjs', '?lane15r10=1');
  policy.initialize();
  globalThis.KVPV_ITEM_USE_GUARD.check(90140001, '');
  globalThis.__KVPV_OWN_ACTOR_ID = '42';
  globalThis._Ba = { _rJ: { _O$: { ins: { actorId: 42 } } } };
  try {
    const mod = await load('21-quick-use.mjs', '?lane15r10=1');
    mod.initialize();
    const st = globalThis.KVPV_QUICK_USE.status();
    assert.equal(st.guardStats.checks, 1);
    assert.equal(st.guardStats.blocked, 0, 'guard disabled');
    assert.equal(st.guardStats.allowed, 1);
    assert.equal(st.failuresTracked, 0);
    assert.equal(st.sentTracked, 0);
  } finally {
    globalThis.KVPV_QUICK_USE?.stop?.();
    delete globalThis.__KVPV_OWN_ACTOR_ID; delete globalThis._Ba;
  }
});
