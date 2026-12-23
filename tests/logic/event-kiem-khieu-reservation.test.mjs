/* Kiếm Khiếu (Sun 20:00) has unlock text + priority 20 and no timeline
 * lead/manual key, so nothing reserved/yielded; entry owner 71 waits for
 * idle daily + common scene. Reserve only when native state reports the
 * elimination open (state[7] truthy, stageStat 0); delegate entry to 71.
 *   node --test tests/logic/event-kiem-khieu-reservation.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
let now = RealDate.UTC(2026, 11, 20, 13, 5, 0); // 20:05 VN Sun
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
const sends = [];
const intoSce = [100];
const wallMinute = now / 60000 + 420;
globalThis._Sa = { svrTime: now };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _Co: { _Mo: { ins: { auto: false, curLv: 1 } } },
  _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { intoSce, isInMission: false } } },
  _sst: {
    _Cht: { inst: { rqEtScene: (...a) => sends.push(a) } },
    _ist: { inst: { getCpSceneStateByType: (type) => type === 64 ? [64, 0, 1] : null } },
  },
  _$d: { _oet: { ins: { state: 1 } } },
  _T_t: { _k_t: { ins: { stageStat: 0, getSceneState1: () => [0,0,2,0,0,0,0,1] } } },
};
globalThis._ft = {
  _h$: { ins: { getCfgByLv: () => [999] } },
  _gY: { ins: { getCfgById: () => [0, 0, [0]] } },
};
globalThis.KVPV = {
  // Timeline automatic set has no diet_tho_hao lead, so it reserves nothing.
  timeline: { config: { enabled: true }, reservation: () => null },
  core: { scene: { statusLite: () => null, release() {} } },
};
globalThis.KVPV_DAILY = {
  config: {},
  lichData: () => ({
    active: [{
      key: 'kiem_khieu_quan_hung', name: 'Kiếm Khiếu Quần Hùng', action: 'nhắc lịch', unlock: 'Liên server đủ 18 ngày',
      start: wallMinute - 5, end: wallMinute + 25, time: '20:00-20:30', priority: 20,
    }],
    upcoming: [],
  }),
};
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

test('kiem_khieu native-open row reserves in 62 and delegates entry to 71', () => {
  const hold = ep.hold();
  assert.equal(hold?.key, 'kiem_khieu_quan_hung', 'hold exists when native open');
  assert.equal(hold?.phase, 'opening');
  assert.deepEqual(sends, [], '62 must not send entry; 71 owns it');
  assert.equal(ep.status().reason, 'entry_delegated_to_71_kiem_khieu');
});
