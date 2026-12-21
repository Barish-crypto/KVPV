/* Lilian/team rewards (88) round 31, client excavation: native
 * getLiLianTaskAward itself switches to oneKeyGetAwd() (TrwD, claim
 * all) when _ot.ins.isOpenOneKey. The bot still paced per-task claims
 * 3s apart and locked each row. With one-key open and >=2 ready tasks,
 * one send claims all and locks every row for ACK tracking.
 * Sends for 3 tasks: 3 over >=6s -> 1 immediately.
 *   node --test tests/logic/lilian-team-onekey-claim.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '11111';
let singles = 0, oneKeys = 0;
globalThis.sessionStorage = { getItem: () => null, setItem() {} };
globalThis._ot = { ins: { isOpenOneKey: true } };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111' } } },
  _Xo: { _Ko: { instance: { getRpKeyState: () => true } } },
  _$qt: { _tKt: { ins: { tasks: [[1001, 1], [1004, 1], [1005, 1]], getOtherValue: () => 0 } },
    TemperCrtl: { ins: { getLiLianTaskAward: () => singles++,
      oneKeyGetAwd: () => oneKeys++, getLiLianDayAward() {} } } },
  _Zpt: { _Jpt: { inst: { fightTeamCopyAchievement: [], _wzn: {} } },
    _nZt: { ins: { GetFightTeamCopyAchievementReward() {}, GetFightTeamCopyTaskReward() {} } } },
};
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/88-lilian-team-rewards.mjs');
initialize();
const rewards = globalThis.KVPV_LILIAN_TEAM_REWARDS;
assert.ok(rewards);

test('one-key open claims all ready lian tasks in one send', () => {
  assert.equal(oneKeys, 1, 'one-key send');
  assert.equal(singles, 0, 'no per-task sends');
  assert.equal(rewards.status().locks.length, 3, 'all rows locked for ACK');
});
