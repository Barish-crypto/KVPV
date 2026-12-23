/* Upcoming auto/partial events read executable:false until active, so
 * plannerNextExecutable could not reserve the next executable event.
 *   node --test tests/logic/event-upcoming-executable.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
const now = RealDate.UTC(2026, 11, 21, 11, 45, 0); // Mon 18:45 VN
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
globalThis.sessionStorage = { getItem: () => null, setItem() {} };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1 },
    _yo: { ins: { intoSce: [100], isInMission: false, isInArena: false } } },
  _htt: { _stt: { inst: {} }, _z0n: { inst: {} } },
  _m8: { _gmi: { ins: {} }, _bmi: { ins: {} } },
  _sst: { _Cht: { inst: {} }, _ist: { inst: { getCpSceneStateByType: () => null } } },
};
globalThis._Sa = { svrTime: now, notify: { on() {}, off() {} } };
globalThis._ft = { _gY: { ins: { getCfgById: () => [0, 0, [3]] } } };
globalThis.KVPV_DAILY = {
  lichEvents: () => { globalThis.__lichCalls = (globalThis.__lichCalls || 0) + 1;
    return [{ key: 'tam_tien', name: 'Tầm Tiên', days: [2, 6], slots: ['19:00-19:30'], priority: 9 }]; },
  lichData: () => ({ active: [], upcoming: [] }),
  quickState: () => ({ running: false, job: 'rảnh', common: true }),
};
globalThis.KVPV_DAILY_CLOCK = { key: () => '2026-12-20' };
globalThis.KVPV_V8 = { register() {}, toggle() {}, report: () => ({ plugins: [] }) };
globalThis.KVPV_UPGRADES = { busy: () => false };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} },
  diagnostics: { record() {} } };

const { initialize } = await import('../../esm/modules/05-event-manager.mjs');
initialize();

test('upcoming auto event is planner-next executable', () => {
  const row = globalThis.KVPV_EVENTS13.probe('tam_tien');
  assert.equal(row.active, false);
  assert.equal(row.executable, true, row.blocked);
  assert.equal(globalThis.KVPV_EVENTS13.status().plannerNextExecutable?.key, 'tam_tien');
});
