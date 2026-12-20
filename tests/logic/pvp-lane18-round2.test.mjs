/* Lane 18 PvP round 2 pin: 87-crossserver-achievements.
 * Three lost ACKs used to blacklist a ready row for the whole session;
 * now it defers 30 minutes and retries. Missing achievement data
 * re-queries after 60s instead of idling 10 minutes.
 *   node --test tests/logic/pvp-lane18-round2.test.mjs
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
globalThis.sessionStorage = { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = v; } };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };
globalThis.KVPV_ENTRY_POLICY = { manual: false };

const claims = [], queries = [];
const model = { crossServerCopyAchievement: undefined };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1' } } },
  _Xo: { _Ko: { instance: { getRpKeyState: id => id === 471 } } },
  _gg: {
    _Z5t: { inst: model },
    _Rhn: { ins: {
      GetCrossServerCopyAchievementInfo: () => queries.push(now),
      GetCrossServerCopyAchievementReward: id => claims.push(id),
    } },
  },
};
const mod = await import('../../esm/modules/87-crossserver-achievements.mjs');
mod.initialize();
const cs = globalThis.KVPV_CROSSSERVER_ACHIEVEMENTS;

test('missing data re-queries after 60s, not 10 minutes', () => {
  assert.equal(queries.length, 1, 'initial query at start');
  now += 30000; cs.tick();
  assert.equal(queries.length, 1, 'no spam inside 60s');
  now += 31000; cs.tick();
  assert.equal(queries.length, 2, 're-query while data still missing');
  assert.equal(cs.status().reason, 'waiting_achievement_data');
});

test('3 lost ACKs defer 30min then retry; ACK clears retry state', () => {
  model.crossServerCopyAchievement = [[7, 0, 1]];
  now += 6000; cs.tick();
  assert.deepEqual(claims, [7], 'first claim');
  for (let i = 0; i < 2; i++) {
    now += 31000; cs.tick(); // ACK timeout, bounded retry armed
    now += 6000; cs.tick();
  }
  assert.deepEqual(claims, [7, 7, 7], 'two bounded retries');
  now += 31000; cs.tick(); // third timeout -> defer
  now += 6000; cs.tick();
  assert.deepEqual(claims, [7, 7, 7], 'deferred, not re-claiming');
  assert.equal(cs.status().retryCounts[7].n, 3);
  now += 31 * 60000; cs.tick();
  assert.deepEqual(claims, [7, 7, 7, 7], 'retries after deferral expires');
  model.crossServerCopyAchievement = [[7, 0, 2]];
  now += 6000; cs.tick();
  assert.equal(cs.status().acked, 1, 'state 2 ACKs the claim');
  assert.equal(cs.status().retryCounts[7], undefined, 'retry state cleared');
});
