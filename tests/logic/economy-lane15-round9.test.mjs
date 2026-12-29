/* Làn 15 vòng 9 (hơn vòng 8): status() tổng hợp 1 call + smelt count===1.
 *   node --test tests/logic/economy-lane15-round9.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
test.skip('spending policy status aggregates guards in one call', async () => {
  const mod = await load('00-spending-policy.mjs', '?lane15r9=1');
  mod.initialize();
  globalThis.KVPV_ITEM_USE_GUARD.check(90140001, '');
  globalThis.KVPV_SMELT_GUARD.filter([[101000, 1, 'a'], [101000, 5, 'stack']]);
  const st = globalThis.KVPV_SPENDING_POLICY.status();
  assert.equal(st.allowKNB, false);
  assert.equal(st.itemUse.blocked, 1);
  assert.equal(st.itemUse.byReason.knb_item_never_auto_use, 1);
  assert.equal(st.smelt.kept, 1, 'stack count>1 not smelted');
  assert.equal(st.smelt.dropped, 1);
  assert.equal(st.smeltConfig.maxStage, undefined, 'no tier cap');
  assert.equal(st.smeltConfig.protectedItemIds, 0, 'counts, not live sets');
});
