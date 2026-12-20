/* Làn 15 vòng 11: material-reserve đếm config thật sự bị tắt.
 *   node --test tests/logic/economy-lane15-round11.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
test('material reserve counts real disable transitions', async () => {
  globalThis.__KVPV_OWN_ACTOR_ID = '42';
  globalThis._Ba = { _rJ: { _O$: { ins: { actorId: 42 } } } };
  globalThis.KVPV_UPGRADES = { config: { a: true, b: false, c: true } };
  try {
    const mod = await load('00-material-reserve.mjs', '?lane15r11=1');
    mod.initialize();
    const reserve = globalThis.KVPV_MATERIAL_RESERVE;
    assert.equal(reserve.status().disabledTotal, 2, 'two true configs turned off');
    reserve.apply();
    assert.equal(reserve.status().disabledTotal, 2, 're-apply adds nothing');
    globalThis.KVPV_UPGRADES.config.a = true;
    reserve.apply();
    assert.equal(reserve.status().disabledTotal, 3, 're-enabled config counted again');
  } finally {
    globalThis.KVPV_MATERIAL_RESERVE?.stop?.();
    delete globalThis.__KVPV_OWN_ACTOR_ID; delete globalThis._Ba;
    delete globalThis.KVPV_UPGRADES;
  }
});
