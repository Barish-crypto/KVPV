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

test('spend watchdog disabled: xj drop never halts, no spendWatch verdict', async () => {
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
  assert.deepEqual(api.checkSpend(), { ok: true, disabled: true });
  assert.equal(api.status().spendWatch?.xjSeen, undefined, 'watchdog disabled, no source seen');
  xj = 400;
  assert.deepEqual(api.checkSpend(), { ok: true, disabled: true });
  assert.equal(globalThis.__KVPV_SPEND_HALTED, false);
  assert.equal(globalThis.__KVPV_UNIVERSAL_HALTED, false);
  // The fallback source (getMoneyById 94150001) still exists in source
  // behind the disabled early return.
  assert.match(await (await import('node:fs/promises')).readFile(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8'),
    /getMoneyById\?\.\(94150001\)|getMoneyById\(94150001\)/);
});
