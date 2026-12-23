/* Live 2026-12-23 19:10: entering Dao Nguyen Dao Tri (map 2141)
 * immediately self-exited. Timeline reserves dao_nguyen, but
 * insideEventMap() did not know 2141, so yieldStage() treated the
 * event's own map as a stage to leave and called exitDungeon.
 *   node --test tests/logic/event-dao-nguyen-no-self-exit.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
let now = RealDate.UTC(2026, 11, 23, 12, 10, 0); // 19:10 VN
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
const sends = []; let exits = 0;
globalThis._Sa = { svrTime: now };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _Co: { _Mo: { ins: { auto: false, curLv: 1 } } },
  _$a: { SceneUtil: { isCommonScene: false, curScene: 22 },
    _yo: { ins: { intoSce: [2141], isInMission: true } },
    _Gr: { ins: { exitDungeon: () => exits++ } } },
  _sst: { _Cht: { inst: { rqEtScene: (...a) => sends.push(a) } } },
};
globalThis._ft = {
  _h$: { ins: { getCfgByLv: () => [999] } },
  _gY: { ins: { getCfgById: () => [0, 0, [0]] } },
};
globalThis.KVPV = {
  timeline: { config: { enabled: true }, reservation: () => ({
    key: 'dao_nguyen', name: 'Đào Nguyên Dao Trì', phase: 'opening',
    time: '19:00', end: now / 60000 + 420 + 20, minutesUntil: 0, priority: 6,
  }) },
  core: { scene: { statusLite: () => null, release() {} } },
};
globalThis.KVPV_DAILY = { config: {}, lichData: () => ({ active: [], upcoming: [] }) };
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_FAR_SCOPE = { status: () => ({ inside: false, kind: '' }) };
globalThis.KVPV_BOSS_TEAM = { priority: () => false };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis.KVPV_MODE = { stop() {} };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/62-event-priority.mjs');
initialize();
const ep = globalThis.KVPV_EVENT_PRIORITY;
assert.ok(ep);

test('dao_nguyen hold does not exit its own map 2141', () => {
  assert.equal(ep.hold()?.key, 'dao_nguyen');
  assert.equal(exits, 0, 'exitDungeon must not fire inside Dao Nguyen');
  assert.deepEqual(sends, [], 'rqEtScene(0) fallback must not fire either');
});
