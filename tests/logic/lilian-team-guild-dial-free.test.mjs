/* Lilian/team rewards (88) round 37, new client knowledge: Tiên Minh
 * dial free turns = dialInfo[3]; panel spins fctTurn(1) free while
 * free turns remain, item cfg36030 only after. Bot spins only the
 * free turn, never the item turn. ACK when free count drops.
 * Wasted free spins: all -> used.
 *   node --test tests/logic/lilian-team-guild-dial-free.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '11111';
const spins = [];
const faction = { fctId: 9, lv: 3, ht: 0, hrtAwardLst: [], dialInfo: [0, 0, 0, 2] };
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
    _Oe: { inst: { getBlsAward() {}, getHtAward() {}, fctTurn: (n) => spins.push(n) } } },
};
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/88-lilian-team-rewards.mjs');
initialize();
const rewards = globalThis.KVPV_LILIAN_TEAM_REWARDS;
assert.ok(rewards);

test('free dial turn spun once, item turn never', () => {
  assert.deepEqual(spins, [1], 'one free spin');
  rewards.tick();
  assert.equal(spins.length, 1, 'locked while waiting ACK');
  faction.dialInfo[3] = 1;
  rewards.tick();
  assert.equal(rewards.status().locks.length, 0, 'ACK on count drop');
  faction.dialInfo[3] = 0;
  rewards.tick();
  assert.equal(spins.length, 1, 'no item spin at zero free turns');
});
