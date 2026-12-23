/* Escort/boat reward claims are plain RPCs (arena-award precedent):
 * gating them on idle daily + common scene lets continuous farm delay a
 * claim that blocks the next escort start inside the x2 window.
 * Siege entry keeps the idle gate.
 *   node --test tests/logic/event-claim-not-idle-gated.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const now = Date.now();
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
const store = new Map();
globalThis.sessionStorage = {
  getItem: k => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, v),
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: false, curScene: 1 },
    _yo: { ins: { intoSce: [100], isInMission: true, isInArena: false } } },
  _htt: { _stt: { inst: { beforeFlag: true, flag: 0, myRanking: 2 } },
    _z0n: { inst: { GetDragonBoatRandAward() {}, GetDragonBoatRandData() {} } } },
  _m8: { _gmi: { ins: { sendState: 2, escort: 1, fairyId: 1 } },
    _bmi: { ins: { getFairyAward() {}, escortFairy() {} } } },
  _sst: { _Cht: { inst: { rqEtScene() {} } },
    _ist: { inst: { getCpSceneStateByType: () => null } } },
};
globalThis._Sa = { svrTime: now, notify: { on() {}, off() {} } };
globalThis._ft = { _gY: { ins: { getCfgById: () => [0, 0, [3]] } } };
globalThis.KVPV_DAILY = {
  lichEvents: () => [], lichData: () => ({ active: [], upcoming: [] }),
  quickState: () => ({ running: true, job: 'train', common: false }),
};
globalThis.KVPV_DAILY_CLOCK = { key: () => '2026-12-20' };
globalThis.KVPV_V8 = { register() {}, toggle() {}, report: () => ({ plugins: [] }) };
globalThis.KVPV_UPGRADES = { busy: () => false };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} },
  diagnostics: { record() {} } };

const { initialize } = await import('../../esm/modules/05-event-manager.mjs');
initialize();
const e25 = globalThis.KVPV_EVENTS25;
assert.ok(e25, 'KVPV_EVENTS25 installed');

test('escort claim ready while daily busy/non-common; siege still gated', () => {
  const escort = e25.action('escort');
  assert.equal(escort.ready, true, escort.reason);
  const siege = e25.action('siege');
  assert.equal(siege.ready, false, 'siege entry keeps idle gate');
});
