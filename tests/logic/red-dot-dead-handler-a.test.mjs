/* Offline: dead-handler fixes, cluster A (2027-01-02).
 * - rp63 rune resolve had handler/pending/blocking wiring but was never
 *   registered (and sat in the item-use triage list), so it never sent.
 *   Rivera chốt 2027-01-02: rp63 tiêu vật phẩm nên GIỮ THỦ CÔNG —
 *   registered automatic:false, scan không dispatch, chỉ runManual(63).
 * - rp1423 / rp36,37,44,377 claimed automatic with no handler behind them
 *   when the daily dispatch owner is absent.
 * - 44 gear-craft `opened` latch never released: a panel that failed to
 *   open (or was closed) wedged route 249 for the whole session.
 *   node --test tests/logic/red-dot-dead-handler-a.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const ACTOR = '12345';
let now = Date.UTC(2027, 0, 2, 3, 0, 0);
Date.now = () => now;
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = ACTOR;
globalThis.__KVPV_UNIVERSAL_HALTED = false;
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};
globalThis.setTimeout = () => 1;
globalThis.clearTimeout = () => {};
globalThis.KVPV = { core: { scene: { status: () => ({ owner: null }) } } };
globalThis.KVPV_CONFIRM_POPUPS = { beforeTask: () => false };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
// No redDotDispatch here: the daily dispatch owner is absent on purpose.
globalThis.KVPV_DAILY = {
  config: {}, quickState: () => ({ running: true, job: 'rảnh' }),
  redDotTick: () => ({}), tuVuotCanRun: () => false,
};
delete globalThis.KVPV_RED_DOT_TASKS;
const baseBa = () => ({
  _rJ: { _O$: { ins: { actorId: ACTOR, isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } },
});
let seq = 0;
const load = async name => {
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules', name)).href + '?v=' + (++seq));
  mod.initialize();
};

test('01: rp63 rune resolve is manual-only: scan never sends, runManual(63) sends once', async () => {
  const reds = new Set([63]);
  const rp = { _Uu: new Map([[63, 1]]), getRpKeyState: id => reds.has(id) };
  const sent = [];
  globalThis._Ba = { ...baseBa(),
    _Xo: { _Ko: { instance: rp } },
    _QV: { _Bri: { ins: { rflags: [] } }, _Wri: { ins: { resolveRune: rows => sent.push(rows) } } },
    _Ic: { _aQ: { ins: { getItemsByBagType: () => [[1001, 2, 55]], getItemCountById: () => 0 } } } };
  globalThis._ft = { _CY: { ins: { resolveRuneSubTypeId: 7 } } };
  globalThis._et = { getQltyById: () => 1, getStnTypeById: () => 7 };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load('01-red-dot-module.mjs');
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  api.sync(); api.sync();
  assert.deepEqual(sent, [], 'automatic scan must not dispatch rp63');
  const byId = new Map(globalThis.KVPV_RED_DOT.catalog().map(e => [e.id, e]));
  assert.equal(byId.get(63).automatic, false, 'rp63 catalog manual-only');
  assert.match(byId.get(63).route, /thủ công/, 'rp63 route states manual');
  assert.ok(byId.get(63).handlers.length > 0, 'rp63 handler stays registered for manual run');
  assert.equal(api.status().runeResolve.automatic, false, 'rp63 status automatic false');
  assert.equal(api.status().runeResolve.manual, true, 'rp63 status manual true');
  assert.equal(api.status().runeResolve.reason, 'manual_only', 'rp63 reason manual_only before press');
  // Controls cannot re-enable a non-automatic id.
  api.setControls({ groups: {}, ids: { 63: true } });
  api.sync();
  assert.deepEqual(sent, [], 'controls cannot turn rp63 automatic');
  const pressed = api.runManual(63);
  assert.equal(pressed.ok, true, 'runManual(63) accepted');
  assert.deepEqual(sent, [[[55, 2]]], 'manual press sent the eligible row once');
  assert.equal(api.runManual(20).ok, false, 'runManual refuses automatic handlers');
  api.stop();
});

test('01: no automatic claim without a handler (1423, dispatch-absent 36/37/44/377)', async () => {
  globalThis._Ba = { ...baseBa(),
    _Xo: { _Ko: { instance: { _Uu: new Map(), getRpKeyState: () => false } } } };
  delete globalThis.KVPV_RED_DOT_MODULE;
  await load('01-red-dot-module.mjs');
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  const byId = new Map(globalThis.KVPV_RED_DOT.catalog().map(e => [e.id, e]));
  for (const id of [1423, 36, 37, 44, 377]) {
    assert.equal(byId.get(id)?.automatic, false, `rp${id} not automatic without handler`);
    assert.equal(byId.get(id)?.handlers.length, 0, `rp${id} has no handler in this setup`);
    assert.equal(byId.get(id)?.module, '', `rp${id} claims no owning module without handler`);
    assert.match(byId.get(id)?.route || '', /catalog-only|chưa xác minh/, `rp${id} route is honest`);
  }
  api.stop();
});

test('44: gear-craft panel open latch releases (failed open retries, closed panel reopens)', async () => {
  class CraftPanel {}
  let opens = 0, panelOpened = false;
  globalThis._Ba = { ...baseBa(),
    _xf: {
      BotmTabData: { instance: {
        getPanelIdArr: () => [413],
        getRpsByPanelId: () => [249],
        getTabDataByPanelId: () => [0, 0, 0, 999],
      } },
      _Kf: { instance: { openPanelByPanelId: () => { opens++; } } },
    },
    _k6: { _Rji: CraftPanel, _rRt: { ins: { tClsNow: 807 } } },
    _Ic: { _aQ: { ins: { getItemCountById: () => 3 } } },
    _Xo: { _Ko: { instance: { getRpKeyState: id => id === 249 } } } };
  globalThis._ft = {
    _Cji: { ins: { getCfgById: () => [0, 0, 0, [807]] } },
    _Y4n: { ins: {
      isOpened: () => panelOpened,
      getWindowConfigById: () => [0, 0, CraftPanel, 0, 0, 249],
      getPanelById: () => Object.assign(new CraftPanel(), { parent: {}, visible: true }),
      openByActionId: () => { opens++; },
    } },
  };
  globalThis.KVPV_RED_DOT = { isActive: id => id === 249 };
  globalThis.KVPV_CRAFT_LOW = { sync: () => {} };
  globalThis.KVPV_BG_RESOURCES = {
    status: () => ({ running: true, active: true, busy: false, halted: {}, stats: { gearCraft: { verified: 0 } }, pending: null }),
    config: { enabled: { gearCraft: true }, gearCraft: { approvedRecipeIds: [1] } },
    preview: () => ({ gearCraft: { recipe: 1, materialIds: [10] } }),
    tick: () => {},
  };
  delete globalThis.KVPV_RED_NAVIGATOR;
  delete globalThis.KVPV_BOT_MANAGER;
  await load('44-red-navigator.mjs');
  const nav = globalThis.KVPV_RED_NAVIGATOR;
  assert.equal(opens, 1, 'first tick opens the craft panel');
  nav.sync();
  assert.equal(opens, 1, 'no open spam while the open is fresh');
  now += 20000; // panel never appeared: bounded retry must re-open
  nav.sync();
  assert.equal(opens, 2, 'failed open retries after the bounded window');
  panelOpened = true;
  nav.sync(); // panel up: latch clears, worker turn runs
  panelOpened = false; // panel closed again while rp249 still lit
  nav.sync();
  assert.equal(opens, 3, 'closed panel reopens instead of wedging on the latch');
  nav.stop();
});
