/* tam_tien entry is owned by 60-quiz-auto; 62 only reserves the stage.
 * enterOpening used to report no_verified_entry_for_tam_tien, which reads
 * like a missing entry path during live diagnosis.
 *   node --test tests/logic/event-delegated-entry-reason.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
let now = RealDate.UTC(2026, 11, 22, 12, 5, 0); // 19:05 VN Tue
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
    _ist: { inst: { getCpSceneStateByType: (type) => type === 69 ? [69, 0, 2] : null } },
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
      key: 'tam_tien', name: 'Tầm Tiên Vấn Đạo', action: 'nhắc lịch', unlock: 'Liên server đủ 30 ngày',
      start: wallMinute - 5, end: wallMinute + 25, time: '19:00-19:30', priority: 9,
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

test('tam_tien hold reports delegated entry owner, not missing entry', () => {
  const hold = ep.hold();
  assert.equal(hold?.key, 'tam_tien');
  assert.equal(hold?.phase, 'opening');
  assert.deepEqual(sends, [], '62 must not send entry; 60 owns it');
  assert.equal(ep.status().reason, 'entry_delegated_to_60_quiz_auto');
});
