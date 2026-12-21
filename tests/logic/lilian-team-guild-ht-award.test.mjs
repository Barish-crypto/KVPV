/* Lilian/team rewards (88) round 36, new client knowledge: Tiên Minh
 * heart (ht) awards: thresholds = faction_boss_award cfg row for guild
 * lv, field [1]; claimable when idx not in hrtAwardLst && ht >= thr
 * && fctId && curLv-1>=65; claim getHtAward(idx) (TMAo), ACK when idx
 * enters hrtAwardLst. Config via _Sa.getCfg('faction_boss_award').
 * Missed free guild rewards: all -> claimed.
 *   node --test tests/logic/lilian-team-guild-ht-award.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '11111';
const claims = [];
const faction = { fctId: 9, lv: 3, ht: 500, hrtAwardLst: [0], dialInfo: [0, 0, 0, 0] };
globalThis.sessionStorage = { getItem: () => null, setItem() {} };
globalThis._Sa = { getCfg: (n) => n === 'faction_boss_award'
  ? [[3, [100, 300, 900]]] : [] };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111' } } },
  _Co: { _Mo: { ins: { curLv: 100 } } },
  _Xo: { _Ko: { instance: { getRpKeyState: () => true } } },
  _$qt: { _tKt: { ins: { tasks: [], getOtherValue: () => 0 } },
    TemperCrtl: { ins: { getLiLianTaskAward() {}, getLiLianDayAward() {} } } },
  _Zpt: { _Jpt: { inst: { fightTeamCopyAchievement: [], _wzn: {} } },
    _nZt: { ins: { GetFightTeamCopyAchievementReward() {}, GetFightTeamCopyTaskReward() {} } } },
  _We: { _eJ: { inst: faction },
    _Oe: { inst: { getBlsAward() {}, getHtAward: (i) => claims.push(i) } } },
};
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/88-lilian-team-rewards.mjs');
initialize();
const rewards = globalThis.KVPV_LILIAN_TEAM_REWARDS;
assert.ok(rewards);

test('ht award claimed only when threshold met and unclaimed', () => {
  assert.deepEqual(claims, [1], 'idx1 claimable, idx0 claimed, idx2 locked');
  rewards.tick();
  assert.equal(claims.length, 1, 'locked while waiting ACK');
  faction.hrtAwardLst = [0, 1];
  rewards.tick();
  assert.equal(rewards.status().locks.length, 0, 'ACK cleared lock');
});
