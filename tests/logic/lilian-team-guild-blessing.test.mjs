/* Lilian/team rewards (88) round 35, new client knowledge: Tiên Minh
 * blessing reward gate is faction model dialInfo[2] truthy, claimed
 * with rpc.getBlsAward() (TrhP, no arg); panel claims exactly that
 * way. No module claimed it. ACK when dialInfo[2] clears.
 * Missed free guild reward: all -> claimed.
 *   node --test tests/logic/lilian-team-guild-blessing.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '11111';
let claims = 0;
const faction = { fctId: 9, dialInfo: [0, 0, 1, 0] };
globalThis.sessionStorage = { getItem: () => null, setItem() {} };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111' } } },
  _Xo: { _Ko: { instance: { getRpKeyState: () => true } } },
  _$qt: { _tKt: { ins: { tasks: [], getOtherValue: () => 0 } },
    TemperCrtl: { ins: { getLiLianTaskAward() {}, getLiLianDayAward() {} } } },
  _Zpt: { _Jpt: { inst: { fightTeamCopyAchievement: [], _wzn: {} } },
    _nZt: { ins: { GetFightTeamCopyAchievementReward() {}, GetFightTeamCopyTaskReward() {} } } },
  _We: { _eJ: { inst: faction },
    _Oe: { inst: { getBlsAward: () => claims++ } } },
};
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/88-lilian-team-rewards.mjs');
initialize();
const rewards = globalThis.KVPV_LILIAN_TEAM_REWARDS;
assert.ok(rewards);

test('guild blessing claimed, ACK clears lock', () => {
  assert.equal(claims, 1, 'blessing claimed on init tick');
  rewards.tick();
  assert.equal(claims, 1, 'locked while waiting ACK');
  faction.dialInfo[2] = 0;
  rewards.tick();
  assert.equal(rewards.status().locks.length, 0, 'ACK cleared lock');
  assert.equal(claims, 1, 'no re-claim after ACK');
});
