/* Lilian/team rewards (88) round 25, measurable evolution: claim
 * cooldown was per-kind in intent (lian 3s, team 9s) but lastClaim
 * was shared, so a lian claim blocked a team claim for 9s.
 * Team wait after a lian claim: 9s -> 0s.
 *   node --test tests/logic/lilian-team-cooldown-fairness.test.mjs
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
globalThis.__KVPV_OWN_ACTOR_ID = '11111';
let lianClaims = 0, teamClaims = 0;
globalThis.sessionStorage = { getItem: () => null, setItem() {} };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111' } } },
  _Xo: { _Ko: { instance: { getRpKeyState: () => true } } },
  _$qt: {
    _tKt: { ins: { tasks: [[1001, 1]], getOtherValue: () => 0 } },
    TemperCrtl: { ins: { getLiLianTaskAward: () => lianClaims++, getLiLianDayAward() {} } },
  },
  _Zpt: {
    _Jpt: { inst: { fightTeamCopyAchievement: [[7, 0, 1]], _wzn: {} } },
    _nZt: { ins: { GetFightTeamCopyAchievementReward: () => teamClaims++,
      GetFightTeamCopyTaskReward() {} } },
  },
};
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/88-lilian-team-rewards.mjs');
initialize();
const rewards = globalThis.KVPV_LILIAN_TEAM_REWARDS;
assert.ok(rewards);

test('lian claim does not cooldown-block team claim', () => {
  assert.equal(lianClaims, 1, 'lian claimed on init tick');
  now += 1000; rewards.tick();
  assert.equal(teamClaims, 1, 'team claimed 1s later, not after 9s shared cooldown');
});
