/* Overnight event slots (05-event-manager range): Daily calendar has
 * wrap-midnight slots (06:00-03:00); from<=minute<to could never be
 * active for them, so the event read as outside-window all night.
 *   node --test tests/logic/event-overnight-slot.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
const now = RealDate.UTC(2026, 11, 19, 19, 30, 0); // 02:30 VN next day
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
    return [{ key: 'ho_tong', name: 'Hộ Tống', slots: ['06:00-03:00'] }]; },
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

test('wrap-midnight slot is active at 02:30 VN', () => {
  const row = globalThis.KVPV_EVENTS13.probe('ho_tong');
  assert.equal(row.active, true);
  assert.equal(row.reason, 'inside-window');
  const before = globalThis.__lichCalls;
  for (let i = 0; i < 13; i++) globalThis.KVPV_EVENTS13.probe('ho_tong');
  assert.equal(globalThis.__lichCalls, before, 'calendar cached across probes');
});
