/* Lilian/team rewards (88) round 38, new client knowledge: Tiên Minh
 * treasure box rows [id,owner,...,state at 5]; mineBoxLst = own boxes
 * state!=0; state 4 = award ready, claim getBoxAward([id]) (TApu).
 * openBox costs an item (cfg36019, _laa gate) so it is never sent.
 * Missed free box awards: all -> claimed.
 *   node --test tests/logic/lilian-team-guild-box-award.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '11111';
const claims = []; let opens = 0;
const faction = { fctId: 9, lv: 3, ht: 0, hrtAwardLst: [], dialInfo: [0, 0, 0, 0],
  mineBoxLst: [], tpBox: [[601, '22222', 0, 0, 0, 4, 0, 0, '11111'], [602, '22222', 0, 0, 0, 2, 0, 0, '11111']] };
globalThis.sessionStorage = { getItem: () => null, setItem() {} };
globalThis._Sa = { getCfg: () => [] };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111' } } },
  _Co: { _Mo: { ins: { curLv: 100 } } },
  _Xo: { _Ko: { instance: { getRpKeyState: () => true } } },
  _$qt: { _tKt: { ins: { tasks: [], getOtherValue: () => 0 } },
    TemperCrtl: { ins: { getLiLianTaskAward() {}, getLiLianDayAward() {} } } },
  _Zpt: { _Jpt: { inst: { fightTeamCopyAchievement: [], _wzn: {} } },
    _nZt: { ins: { GetFightTeamCopyAchievementReward() {}, GetFightTeamCopyTaskReward() {} } } },
  _We: { _eJ: { inst: faction },
    _Oe: { inst: { getBlsAward() {}, getHtAward() {}, fctTurn() {},
      getBoxAward: (a) => claims.push(a), openBox: () => opens++ } } },
};
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/88-lilian-team-rewards.mjs');
initialize();
const rewards = globalThis.KVPV_LILIAN_TEAM_REWARDS;
assert.ok(rewards);

test('assisted tpBox state-4 award claimed, openBox never sent', () => {
  assert.deepEqual(claims, [[601]], 'tpBox state4 claimed, state2 skipped');
  assert.equal(opens, 0, 'openBox costs item, never sent');
  rewards.tick();
  assert.equal(claims.length, 1, 'locked while waiting ACK');
  faction.tpBox = [[602, '22222', 0, 0, 0, 2, 0, 0, '11111']];
  rewards.tick();
  assert.equal(rewards.status().locks.length, 0, 'ACK when box leaves list');
});
