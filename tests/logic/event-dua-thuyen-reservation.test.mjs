/* Đua Thuyền Rồng is action:'auto' with no timeline lead and no manual
 * key, so nothing reserved/yielded for it; entry owner 75 waits for a
 * common scene + idle daily job that farm/stage never gave up.
 * 62 must reserve/yield only and delegate entry to 75 (no second sender).
 *   node --test tests/logic/event-dua-thuyen-reservation.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
let now = RealDate.UTC(2026, 11, 24, 8, 5, 0); // 15:05 VN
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
      key: 'dua_thuyen', name: 'Đua Thuyền Rồng', action: 'auto',
      start: wallMinute - 5, end: wallMinute + 25, time: '15:00-15:30', priority: 6,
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

test('dua_thuyen auto row reserves in 62 and delegates entry to 75', () => {
  const hold = ep.hold();
  assert.equal(hold?.key, 'dua_thuyen', 'hold exists despite action auto');
  assert.equal(hold?.phase, 'opening');
  assert.deepEqual(sends, [], '62 must not send entry; 75 owns it');
  assert.equal(ep.status().reason, 'entry_delegated_to_75_dragon_boat');
});
