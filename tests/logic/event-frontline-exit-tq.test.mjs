/* Live 2026-12-23 12:20: bot stayed in Thien Quan, missed Boss Chien
 * Tuyen 12:00. yieldStage only exited when stage map matched or far
 * scope recognized THIEN_QUAN inside; an unrecognized TQ/default map
 * never exited, blessingContext stayed non-common, entry never sent.
 *   node --test tests/logic/event-frontline-exit-tq.test.mjs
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
const sends = []; let exits = 0;
const intoSce = [2998];
globalThis._Sa = { svrTime: now };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _Co: { _Mo: { ins: { auto: false, curLv: 1 } } },
  _$a: { SceneUtil: { isCommonScene: false }, _yo: { ins: { intoSce, isInMission: false } }, _Gr: { ins: { exitDungeon: () => exits++ } } },
  _sst: { _Cht: { inst: { rqEtScene: (...a) => sends.push(a) } } },
  _W8t: { entry: { _yWt: { ins: { limitTime: 0 } } } },
};
globalThis._ft = {
  _h$: { ins: { getCfgByLv: () => [999] } },
  _gY: { ins: { getCfgById: () => [0, 0, [0]] } },
};
globalThis.KVPV = {
  timeline: { config: { enabled: true }, reservation: () => ({
    key: 'tientuyen', name: 'Boss Chiến Tuyến', phase: 'opening', time: '19:00',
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

test('event hold exits any non-common scene', () => {
  assert.equal(exits >= 1, true, 'exitDungeon called from TQ map');
  assert.equal(ep.hold()?.key, 'tientuyen');
});
