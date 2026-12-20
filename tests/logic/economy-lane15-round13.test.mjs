/* Làn 15 vòng 13: policy status gộp 4 nguồn stats scope kinh tế.
 *   node --test tests/logic/economy-lane15-round13.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
test('policy status aggregates all economy module stats', async () => {
  const policy = await load('00-spending-policy.mjs', '?lane15r13=1');
  policy.initialize();
  globalThis.KVPV_QUICK_USE = { status: () => ({ guardStats: { blocked: 2 }, failuresTracked: 1, sentTracked: 3 }) };
  globalThis.KVPV_MATERIAL_RESERVE = { status: () => ({ disabledTotal: 4, applications: 9 }) };
  globalThis.KVPV_BAG_OPEN_SESSION = { status: () => ({ stats: { confirmed: 5, skipped: 1 } }) };
  try {
    const st = globalThis.KVPV_SPENDING_POLICY.status();
    assert.equal(st.quickUse.failuresTracked, 1);
    assert.equal(st.materialReserve.disabledTotal, 4);
    assert.equal(st.bagOpen.confirmed, 5);
    assert.equal(st.sources, 5, 'smelt+itemUse+quickUse+material+bagOpen');
  } finally {
    delete globalThis.KVPV_QUICK_USE; delete globalThis.KVPV_MATERIAL_RESERVE;
    delete globalThis.KVPV_BAG_OPEN_SESSION;
  }
  const bare = globalThis.KVPV_SPENDING_POLICY.status();
  assert.equal(bare.quickUse, null, 'missing module reads null, not throw');
  assert.equal(bare.sources, 2);
});
