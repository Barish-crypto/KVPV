/* Làn 9 vòng 29: TH record/skip trả lite thay full thStatus mỗi cast.
 *   node --test tests/logic/infra-lane9-round29.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
globalThis.KVPV_SKILL_CATALOG = { isActive: id => id >= 9000 };

test('th record lite return, status still full', async () => {
  const mod = await load('00-skill-pacing.mjs', '?lane9r29=1');
  mod.initialize();
  const th = globalThis.KVPV_TH_POLICY;
  const r = th.record(8001);
  assert.equal(typeof r.basicSinceTh, 'number');
  assert.equal(r.note, undefined, 'lite: no full status note');
  assert.equal(r.tower, undefined, 'lite: no tower copy');
  const full = th.status();
  assert.ok(full.note && full.tower, 'status() still full');
  globalThis.KVPV_MOVE_ATTACK?.stop?.();
});
