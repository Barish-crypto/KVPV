/* Event entry ACK (62-event-priority): entryPlan() returns null for
 * tien_ma/diet_tho_hao precisely when the actor is already on the event
 * map, so plan.inside() could never confirm a successful entry; the
 * common-scene gate also ran before the ACK check, hiding it entirely.
 * Pending state timed out and re-sent after leaving the event.
 *   node --test tests/logic/event-entry-ack.test.mjs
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
  _W8t: { entry: { _yWt: { ins: { limitTime: 0 } } } },
};
globalThis._ft = {
  _h$: { ins: { getCfgByLv: () => [999] } },
  _gY: { ins: { getCfgById: () => [0, 0, [0]] } },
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

test('tien_ma entry confirms on event map and does not re-send inside', () => {
  assert.deepEqual(sends, [[2191]], 'entry sent once from common scene');
  intoSce[0] = 2191;
  globalThis._Ba._$a.SceneUtil.isCommonScene = false;
  now += 1100; globalThis._Sa.svrTime = now;
  ep.tick();
  assert.equal(ep.status().confirmedEvents, 1, 'ACK confirmed inside event map');
  assert.equal(ep.status().eventEntry, null, 'pending entry cleared');
  now += 1100; globalThis._Sa.svrTime = now;
  ep.tick();
  assert.deepEqual(sends, [[2191]], 'no re-send while inside the event');
  assert.equal(ep.status().reason, 'inside_event');
});
