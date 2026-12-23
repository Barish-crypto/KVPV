/* Marry arena entry refused (no ACK, never enters 2391): retry used a
 * flat 30s cooldown forever, re-sending the same entry every ~60s.
 * Escalate consecutive entry-ACK timeouts, cap 5min.
 *   node --test tests/logic/marry-arena-entry-backoff.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
let now = RealDate.UTC(2026, 11, 20, 3, 0, 0);
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
let queries = 0, releases = 0, entries = [];
const model = {
  remain: 1, wife: [1,2], list: [[0,500,2,0]],
  getRemainCount: () => model.remain,
  getWifeInfo: () => model.wife,
  getFightInfo: () => model.list,
  getTotalFightVal: () => 1000,
  getCanRef: () => false, getCurScore: () => 0,
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } },
  _cm: { _q3t: { ins: { getHasTeams: () => false } } },
  _Co: { _Mo: { ins: { auto: false } } },
  _sst: { _Cht: { inst: { rqEtScene: (...a) => entries.push(a) } } },
  _Yo: { marryFight: {
    _Z9t: { ins: model },
    _qGt: { ins: {
      GetMarryArenaInfo: () => queries++,
      GetMarryArenaRankInfo() {}, GetMarryArenaChallengeList() {},
      FlushMarryArenaChallengeList() {},
    } },
  } },
};
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };
globalThis.KVPV = { core: { scene: {
  acquire: () => true, renew() {}, release: () => releases++,
  statusLite: () => null,
} } };
globalThis.KVPV_DAILY = { config: {}, quickState: () => ({ running: false, job: 'rảnh' }) };
globalThis.KVPV_CONFIRM_POPUPS = { beforeTask: () => false };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/65-marry-arena.mjs');
initialize();
const arena = globalThis.KVPV_MARRY_ARENA;
assert.ok(arena);

test('consecutive entry ACK timeouts escalate backoff', () => {
  now += 6000; arena.sync(); // past readonly-query tick
  assert.deepEqual(entries, [[2391, 2, [1]]], 'first entry');
  now += 31000; arena.sync(); // ACK timeout 1
  assert.equal(arena.status().reason, 'ack_timeout_released');
  now += 37000; arena.sync(); now += 6000; arena.sync(); // cooldown + query tick -> second entry
  assert.equal(entries.length, 2);
  now += 31000; arena.sync(); // ACK timeout 2 -> 60s backoff
  now += 37000; arena.sync(); now += 6000; arena.sync();
  assert.equal(entries.length, 2, 'no re-entry inside escalated backoff');
  now += 31000; arena.sync(); now += 6000; arena.sync();
  assert.equal(entries.length, 3, 'retries after escalated backoff');
});
