/* Lane 18 PvP round 121: last-rank claim picks highest unlocked
 * tier (activityCount>t unlocks choice t, client panel) and skips
 * while count is 0 instead of always choice 0.
 *   node --test tests/logic/pvp-lane18-round121.test.mjs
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

const claims = [];
let count = 0;
const model = {
  crossServerCopyAchievement: [],
  getLastHasAwd: () => true,
  getLastAwdHasGet: () => false,
  getActivityCount: () => count,
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1' } } },
  _Xo: { _Ko: { instance: { getRpKeyState: id => id === 471 } } },
  _gg: {
    _Z5t: { inst: model },
    _Rhn: { ins: {
      GetCrossServerCopyAchievementInfo() {},
      GetCrossServerCopyAchievementReward() {},
      GetCrossPvpLastRank() {},
      GetCrossPvpLastRankReward: i => claims.push(i),
    } },
  },
};
const mod = await import('../../esm/modules/87-crossserver-achievements.mjs');
mod.initialize();
const cs = globalThis.KVPV_CROSSSERVER_ACHIEVEMENTS;

test('highest unlocked tier, skip at count 0', () => {
  assert.deepEqual(claims, [], 'count 0: panel blocks, no claim');
  count = 3;
  now += 6000; cs.tick();
  assert.deepEqual(claims, [2], 'count 3 unlocks choice 2');
});
