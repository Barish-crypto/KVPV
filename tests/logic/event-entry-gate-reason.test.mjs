/* Tien Ma native limit gate not yet satisfied read as
 * no_verified_entry_for_tien_ma, hiding that entry exists but waits.
 *   node --test tests/logic/event-entry-gate-reason.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
let now = RealDate.UTC(2026, 11, 20, 12, 0, 0);
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
const sends = [];
const intoSce = [100];
globalThis._Sa = { svrTime: now };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _Co: { _Mo: { ins: { auto: false, curLv: 1 } } },
  _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { intoSce, isInMission: false } } },
  _sst: { _Cht: { inst: { rqEtScene: (...a) => sends.push(a) } } },
  _W8t: { entry: { _yWt: { ins: { limitTime: now } } } },
};
globalThis._ft = {
  _h$: { ins: { getCfgByLv: () => [999] } },
  _gY: { ins: { getCfgById: () => [0, 0, [60000]] } },
};
globalThis.KVPV = {
  timeline: { config: { enabled: true }, reservation: () => ({
    key: 'tien_ma', name: 'Tiên Ma', phase: 'opening', time: '19:00',
    end: now / 60000 + 420 + 60, minutesUntil: 0, priority: 1,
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

test('native gate wait is not no_verified_entry', () => {
  assert.deepEqual(sends, []);
  assert.equal(ep.status().reason, 'waiting_native_entry_gate_tien_ma');
});
