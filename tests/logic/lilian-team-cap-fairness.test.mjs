/* Lilian/team rewards (88): tick picked the first ready candidate, then
 * checked that kind's hourly cap. Forty lian sends in an hour therefore
 * blocked team rewards too, even though the team cap (12) is separate.
 * Skip capped/cooldown kinds and claim the next eligible reward.
 *   node --test tests/logic/lilian-team-cap-fairness.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
const now = RealDate.UTC(2026, 11, 20, 3, 0, 0);
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '11111';
let lianClaims = 0, teamClaims = 0;
const day = new Date(now + 7 * 3600000).toISOString().slice(0, 10);
const store = new Map([['KVPV_LILIAN_TEAM_REWARDS_V1_11111', JSON.stringify({
  day, sentAt: Array.from({ length: 40 }, () => ({ at: now - 60000, kind: 'lian' })),
  locks: [], retryCounts: [], exhausted: [],
})]]);
globalThis.sessionStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, v),
};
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

test('lian hourly cap does not block team reward claim', () => {
  assert.equal(lianClaims, 0, 'lian at cap, not sent');
  assert.equal(teamClaims, 1, 'team reward claimed instead');
  assert.equal(rewards.status().reason, 'reward_requested_waiting_ack');
});
