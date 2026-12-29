/* Abigail 2026-12-29: Thiên Quan must keep its 310 ring even while an event
 * runs. Inside TQ (far scope THIEN_QUAN inside / TQ scope inside) an opening
 * tientuyen hold still returns hold() so other entry owners stay vetoed, but
 * canYield() is false and tqStay() true: 62 never stops the mode, never pauses
 * native stage-auto and never calls exitDungeon/rqEtScene(0). Outside TQ the
 * same hold still yields a non-common scene as before.
 *   node --test tests/logic/tq-stay-310-during-event.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
const now = RealDate.UTC(2026, 11, 20, 12, 0, 0);
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
const sends = []; let exits = 0, modeStops = 0, stageWrites = 0;
const intoSce = [2992];
let farStatus = { inside: true, kind: 'THIEN_QUAN', effectiveKind: 'THIEN_QUAN', physical: 'THIEN_QUAN', current: 2992 };
let tqStatus = { inside: true, current: 2992, type: 35, proof: 'stage_boss' };
const model = { auto: false, curLv: 1 };
globalThis._Sa = { svrTime: now };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _Co: { _Mo: { ins: model } },
  _$a: { SceneUtil: { isCommonScene: false }, _yo: { ins: { intoSce, isInMission: true } }, _Gr: { ins: { exitDungeon: () => exits++ } } },
  _sst: { _Cht: { inst: { rqEtScene: (...a) => sends.push(a) } } },
  _W8t: { entry: { _yWt: { ins: { limitTime: 0 } } } },
};
globalThis._ft = {
  _h$: { ins: { getCfgByLv: () => [2011, 0, 3] } },
  _gY: { ins: { getCfgById: () => [0, 0, [0]] } },
};
globalThis.KVPV = {
  timeline: { config: { enabled: true }, reservation: () => ({
    key: 'tientuyen', name: 'Boss Chiến Tuyến', phase: 'opening', time: '19:00',
    end: now / 60000 + 420 + 60, minutesUntil: 0, priority: 2,
  }) },
  core: { scene: { statusLite: () => null, release() {} } },
};
globalThis.KVPV_DAILY = { config: {}, lichData: () => ({ active: [], upcoming: [] }) };
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_FAR_SCOPE = { status: () => farStatus, statusLite: () => ({ ...farStatus }) };
globalThis.KVPV_TQ_SCOPE = { status: () => tqStatus };
globalThis.KVPV_BOSS_TEAM = { priority: () => false };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis.KVPV_MODE = { stop: () => { modeStops++; } };
globalThis.KVPV_STAGE_AUTO = { request: () => { stageWrites++; return { ok: true }; } };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/62-event-priority.mjs');
initialize();
const ep = globalThis.KVPV_EVENT_PRIORITY;
assert.ok(ep);

test('inside TQ: hold stays a veto but never yields, stops, or exits', () => {
  assert.equal(ep.hold()?.key, 'tientuyen', 'hold still reported for other entry owners');
  assert.equal(ep.tqStay(), true, 'TQ stay exemption exposed');
  assert.equal(ep.canYield(), false, 'event may not preempt TQ');
  assert.equal(exits, 0, 'exitDungeon must not fire inside TQ');
  assert.deepEqual(sends, [], 'rqEtScene(0) fallback must not fire inside TQ');
  assert.equal(modeStops, 0, 'KVPV_MODE.stop must not be called inside TQ');
  assert.equal(stageWrites, 0, 'native stage-auto must not be paused inside TQ');
  assert.match(String(ep.status().reason), /tq_stay_310_during_event/);
});

test('outside TQ: same hold still yields a non-common scene', () => {
  farStatus = { inside: false, kind: '' };
  tqStatus = { inside: false };
  model.auto = false;
  assert.equal(ep.tqStay(), false);
  assert.equal(ep.canYield(), true, 'non-TQ scene still yields to opening event');
  ep.tick();
  assert.equal(exits >= 1, true, 'exitDungeon called for non-TQ non-common scene');
});
