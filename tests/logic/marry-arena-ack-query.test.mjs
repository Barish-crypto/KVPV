/* Marry arena (65): an entered battle is ACKed, not pending — the 30s
 * pending-ACK limit used to release the scene lease mid-battle. The
 * readonly state query also fired once per reload, so one swallowed
 * reply left the arena idle until F5.
 *   node --test tests/logic/marry-arena-ack-query.test.mjs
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
  remain: undefined, wife: undefined, list: undefined,
  getRemainCount: () => model.remain,
  getWifeInfo: () => model.wife,
  getFightInfo: () => model.list,
  getTotalFightVal: () => 1000,
  getCanRef: () => false,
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

test('missing state re-queries after 60s instead of idling until reload', () => {
  assert.equal(queries, 1, 'first tick queries readonly state');
  now += 30000; arena.sync();
  assert.equal(queries, 1, 'no re-query inside the stale window');
  now += 31000; arena.sync();
  assert.equal(queries, 2, 'swallowed reply is re-asked');
});

test('entered battle past 30s keeps its lease; return to common confirms', () => {
  model.remain = 1; model.wife = [1, 2];
  model.list = [[0, 500, 2, 0]]; // weaker opponent, tier 2, available
  now += 6000; arena.sync();
  assert.deepEqual(entries, [[2391, 2, [1]]]);
  globalThis._C._Mn._Cn.currentID = 2391;
  globalThis._Ba._$a.SceneUtil.isCommonScene = false;
  arena.sync();
  assert.equal(arena.status().reason, 'native_arena_battle');
  now += 120000; arena.sync(); // battle runs past the old 30s ACK limit
  assert.equal(releases, 0, 'lease not released mid-battle');
  assert.ok(arena.status().pending, 'battle still tracked');
  globalThis._C._Mn._Cn.currentID = 100;
  globalThis._Ba._$a.SceneUtil.isCommonScene = true;
  arena.sync();
  assert.equal(arena.status().confirmed, 1);
  assert.equal(releases, 1, 'lease released on confirmed return');
  // Award state unknown (no hasDailyAwd on model): re-query, not idle.
  const q = queries; now += 66000; arena.sync();
  assert.equal(queries, q + 1, 'unknown award state re-queried');
});
