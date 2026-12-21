/* Lilian/team rewards (88) round 40, new client knowledge: guild ht
 * list is fetched only when the panel opens (getHtAwardLst), dial/box
 * at init. Without a refresh the guild executors read stale model
 * state all session. Bounded refresh every 10m when in a faction:
 * getHtAwardLst + getFctTurn + getBoxLst (info RPCs only).
 * Stale-model blindness: whole session -> <=10m.
 *   node --test tests/logic/lilian-team-guild-refresh.test.mjs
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
const fetches = { ht: 0, turn: 0, box: 0, ast: 0, info: 0, cp: 0 };
const faction = { fctId: 9, lv: 3, ht: 0, hrtAwardLst: [],
  dialInfo: [0, 0, 0, 0], mineBoxLst: [] };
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
    _Oe: { inst: { getBlsAward() {}, getHtAward() {}, fctTurn() {}, getBoxAward() {},
      getHtAwardLst: () => fetches.ht++, getFctTurn: () => fetches.turn++,
      getBoxLst: () => fetches.box++,
      getAstBoxLst: () => fetches.ast++, getBoxInfo: () => fetches.info++,
      getFctCpInfo: () => fetches.cp++ } } },
};
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/88-lilian-team-rewards.mjs');
initialize();
const rewards = globalThis.KVPV_LILIAN_TEAM_REWARDS;
assert.ok(rewards);

test('guild info refreshed bounded every 10m', () => {
  assert.deepEqual(fetches, { ht: 1, turn: 1, box: 1, ast: 1, info: 1, cp: 1 }, 'initial refresh');
  rewards.tick();
  assert.equal(fetches.ht, 1, 'no spam inside interval');
  now += 10 * 60 * 1000 + 1000;
  rewards.tick();
  assert.deepEqual(fetches, { ht: 2, turn: 2, box: 2, ast: 2, info: 2, cp: 2 }, 'refresh at 10m');
});
