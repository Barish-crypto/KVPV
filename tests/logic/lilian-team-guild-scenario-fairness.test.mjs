/* Scenario round 82: blessing + free dial both ready, blessing ACK
 * lost (lock held). Dial must not starve behind the locked blessing:
 * after team cooldown it claims next.
 *   node --test tests/logic/lilian-team-guild-scenario-fairness.test.mjs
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
let blessing = 0, dial = 0;
const faction = { fctId: 9, dialInfo: [0, 0, 1, 2], mineBoxLst: [], tpBox: [] };
globalThis.sessionStorage = { getItem: () => null, setItem() {} };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111' } } },
  _Xo: { _Ko: { instance: { getRpKeyState: () => true } } },
  _$qt: { _tKt: { ins: { tasks: [], getOtherValue: () => 0 } },
    TemperCrtl: { ins: { getLiLianTaskAward() {}, getLiLianDayAward() {} } } },
  _Zpt: { _Jpt: { inst: { fightTeamCopyAchievement: [], _wzn: {} } },
    _nZt: { ins: { GetFightTeamCopyAchievementReward() {}, GetFightTeamCopyTaskReward() {} } } },
  _We: { _eJ: { inst: faction },
    _Oe: { inst: { getBlsAward: () => blessing++, fctTurn: () => dial++ } } },
};
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };
const { initialize } = await import('../../esm/modules/88-lilian-team-rewards.mjs');
initialize();
const rewards = globalThis.KVPV_LILIAN_TEAM_REWARDS;

test('locked blessing does not starve free dial', () => {
  assert.equal(blessing, 1, 'blessing first');
  assert.equal(dial, 0);
  now += 10000; rewards.tick();
  assert.equal(dial, 1, 'dial claims after cooldown despite blessing lock');
  assert.equal(blessing, 1, 'blessing not spammed');
});
