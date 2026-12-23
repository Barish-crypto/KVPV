/* 62 waits for diet state===1 but never asks GetWorldOverlordInfo; the
 * 80 fallback that does ask is deferred by 62's own hold. Deadlock.
 *   node --test tests/logic/event-diet-info-request.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
let now = RealDate.UTC(2026, 11, 24, 13, 5, 0); // 20:05 VN, Thu
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
const sends = []; let info = 0;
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
  _$d: { _oet: { ins: { state: 0 } }, _X_t: { ins: { GetWorldOverlordInfo: () => info++ } } },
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
      key: 'diet_tho_hao', name: 'Diệt Thổ Hào', action: 'auto',
      start: wallMinute - 5, end: wallMinute + 25, time: '20:00-20:30', priority: 7,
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

test('62 requests overlord info while state not open', () => {
  assert.deepEqual(sends, []);
  assert.equal(info, 1);
  assert.equal(ep.status().reason, 'waiting_native_entry_gate_diet_tho_hao');
});
