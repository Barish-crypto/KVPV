/* Lane 18 PvP round 72: 87 claims last-season cross-PvP rank
 * reward (choice 0) when native getLastHasAwd() && !hasGet —
 * found by *Pvp* client sweep; previously nobody claimed it.
 *   node --test tests/logic/pvp-lane18-round72.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
let now = RealDate.UTC(2026, 11, 21, 3, 0, 0);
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

const rankClaims = [], rankQueries = [];
let hasAwd = false, hasGet = false;
const model = {
  crossServerCopyAchievement: [],
  getLastHasAwd: () => hasAwd,
  getLastAwdHasGet: () => hasGet,
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1' } } },
  _Xo: { _Ko: { instance: { getRpKeyState: id => id === 471 } } },
  _gg: {
    _Z5t: { inst: model },
    _Rhn: { ins: {
      GetCrossServerCopyAchievementInfo() {},
      GetCrossServerCopyAchievementReward() {},
      GetCrossPvpLastRank: () => rankQueries.push(now),
      GetCrossPvpLastRankReward: i => rankClaims.push(i),
    } },
  },
};
const mod = await import('../../esm/modules/87-crossserver-achievements.mjs');
mod.initialize();
const cs = globalThis.KVPV_CROSSSERVER_ACHIEVEMENTS;

test('last rank reward claimed once per 10min until hasGet', () => {
  assert.deepEqual(rankClaims, [], 'no award yet, only query');
  assert.equal(rankQueries.length, 1);
  hasAwd = true;
  now += 6000; cs.tick();
  assert.deepEqual(rankClaims, [0], 'choice 0 claimed');
  now += 60000; cs.tick();
  assert.deepEqual(rankClaims, [0], 'no resend inside 10min');
  hasGet = true;
  now += 11 * 60000; cs.tick();
  assert.deepEqual(rankClaims, [0], 'already got: stop');
});
