/* dua_thuyen probe only executable for rank claim; active boat entry
 * (owner 75) read executable:false, planner missed it.
 *   node --test tests/logic/event-boat-active-executable.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
const now = RealDate.UTC(2026, 11, 22, 12, 10, 0); // Tue 19:10 VN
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
  lichEvents: () => [{ key: 'dua_thuyen', name: 'Đua Thuyền', slots: ['19:00-19:30'], priority: 7 }],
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

test('active boat entry executable', () => {
  const row = globalThis.KVPV_EVENTS13.probe('dua_thuyen');
  assert.equal(row.active, true);
  assert.equal(row.executable, true, row.blocked);
});
