/* EVENTS25 ACK locks (05-event-manager): a lost ACK marked the lock
 * 'unconfirmed' and blocked boat/escort claims and Sa Thanh entry
 * forever (persisted across days, manual clearUnconfirmed only), and a
 * 'waiting' lock restored after reload never expired at all. Baseline:
 * full automation, no human step. After a second ACK deadline, server
 * state showing the action did not land clears the lock for one bounded
 * retry (EVENTS24 noAckLockMs precedent, user-approved 2026-12-10).
 *   node --test tests/logic/event25-unconfirmed-lock.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const now = Date.now();
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
const store = new Map([['KVPV_EVENT25_MAIN_SOLO_actor1', JSON.stringify({
  day: '2026-12-20',
  locks: {
    boat: { day: '2026-12-20', at: now - 400000, status: 'unconfirmed', signature: 'x' },
    escort: { day: '2026-12-20', at: now - 200000, status: 'waiting', signature: 'x' },
    siege: { day: '2026-12-20', at: now - 400000, status: 'unconfirmed', signature: 'x' },
  },
})]]);
globalThis.sessionStorage = {
  getItem: k => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, v),
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1 },
    _yo: { ins: { intoSce: [100], isInMission: false, isInArena: false } } },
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
  quickState: () => ({ running: false, job: 'rảnh', common: true }),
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

test('stale unconfirmed locks clear for bounded retry; waiting lock expires', () => {
  const locks = e25.diagnostics().locks;
  assert.equal(locks.boat, undefined, 'boat claim unblocked (server: unclaimed)');
  assert.equal(locks.siege, undefined, 'siege entry unblocked (not on siege map)');
  assert.equal(locks.escort?.status, 'unconfirmed',
    'restored waiting lock expires to unconfirmed, not stuck waiting');
  const boat = e25.status(false).actions.find(a => a.key === 'boat');
  assert.equal(boat.lock, '', 'boat action no longer locked');
});
