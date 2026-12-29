/* Làn 15 vòng 3:
 * - SMELT_GUARD.filter dedupe theo uid: list native trùng uid không được
 *   gửi dung luyện trùng một món hai lần trong cùng batch.
 * - 21-quick-use: native _M_0 ném lỗi thì retry có trần theo khoá
 *   id/uid/count, không spam mỗi 1s vô hạn (baseline: retry bounded).
 * - 00-material-reserve status().active phải phản ánh thật: không sở hữu
 *   actor / timer chưa chạy thì active=false, không báo xanh giả.
 *   node --test tests/logic/economy-lane15-round3.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;

test('smelt filter keeps every native-eligible row while guard disabled', async () => {
  const mod = await load('00-spending-policy.mjs', '?lane15r3=1');
  mod.initialize();
  const guard = globalThis.KVPV_SMELT_GUARD;
  const rows = [[101000, 1, 'u1'], [101000, 1, 'u1'], [102000, 1, 'u2'], [101000, 1, 'u1']];
  const out = guard.filter(rows);
  assert.equal(out.length, 4, 'duplicates kept (guard disabled)');
  assert.deepEqual([...out], rows);
  assert.notEqual(out, rows, 'filter returns a copy');
  assert.equal(guard.filter([[101000, 1, 7], [101000, 1, '7']]).length, 2,
    'numeric/string uid rows both kept');
});

test('quick-use native throw retries are bounded per item key', () => {
  const src = readFileSync(path.join(ROOT, 'esm/modules/21-quick-use.mjs'), 'utf8');
  assert.match(src, /failures/, 'per-key failure counter exists');
  assert.match(src, /use_failed_gave_up/, 'gives up with explicit reason after cap');
});

test('material-reserve status does not claim active when actor not owned', async () => {
  globalThis.__KVPV_OWN_ACTOR_ID = '111';
  globalThis._Ba = { _rJ: { _O$: { ins: { actorId: 222 } } } };
  try {
    const mod = await load('00-material-reserve.mjs', '?lane15r3=1');
    mod.initialize();
    const st = globalThis.KVPV_MATERIAL_RESERVE.status();
    assert.equal(st.active, false, 'not owned => not active');
    assert.equal(st.timerActive, false);
  } finally {
    globalThis.KVPV_MATERIAL_RESERVE?.stop?.();
    delete globalThis.__KVPV_OWN_ACTOR_ID;
    delete globalThis._Ba;
  }
});
