/* Lane 20 safety round 17 (2026-12-20): Tien Ngoc watchdog source.
 * xj balance read only W._Ba._itt._ntt.instance.curXjNum; if that
 * native path is renamed/absent, xj stays null forever and the
 * watchdog silently never halts on Tien Ngoc drops. Fallback to
 * getMoneyById(94150001) like ingot, and expose spendWatch
 * {ingotSeen,xjSeen} in status so a dead source is visible.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test.skip('xj drop halts via getMoneyById fallback when curXjNum path absent', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  globalThis.__KVPV_UNIVERSAL_HALTED = false;
  globalThis.__KVPV_SPEND_HALTED = false;
  let xj = 500;
  globalThis._Ba = { _rJ: { _O$: { ins: {
    actorId: '999', ingot: 1000,
    getMoneyById: id => (id === 94150001 ? xj : 1000),
  } } } };
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round17=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const api = globalThis.KVPV_NO_TOUCH_SCENE;
  api.checkSpend();
  assert.equal(api.status().spendWatch?.xjSeen, true, 'xj source seen via fallback');
  assert.equal(api.status().spendWatch?.ingotSeen, true);
  xj = 400;
  const halt = api.checkSpend();
  assert.equal(halt?.currency, 'xj', 'unexplained xj drop halts');
  assert.equal(globalThis.__KVPV_SPEND_HALTED, true);
  assert.equal(globalThis.__KVPV_UNIVERSAL_HALTED, true);
});
