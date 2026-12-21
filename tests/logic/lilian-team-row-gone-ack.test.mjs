/* Lilian/team rewards (88) round 29: ACK was only detected when the
 * row state flipped to 2. If the server removed the claimed row, the
 * lock held 30s, counted a retry, and could exhaust a reward that was
 * actually claimed. A locked row absent from a present model array is
 * now ACKed. Lock hold: 30s + retry penalty -> next tick.
 *   node --test tests/logic/lilian-team-row-gone-ack.test.mjs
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
let claims = 0;
const lianModel = { tasks: [[1001, 1]], getOtherValue: () => 0 };
globalThis.sessionStorage = { getItem: () => null, setItem() {} };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111' } } },
  _Xo: { _Ko: { instance: { getRpKeyState: () => true } } },
  _$qt: { _tKt: { ins: lianModel },
    TemperCrtl: { ins: { getLiLianTaskAward: () => claims++, getLiLianDayAward() {} } } },
  _Zpt: { _Jpt: { inst: { fightTeamCopyAchievement: [], _wzn: {} } },
    _nZt: { ins: { GetFightTeamCopyAchievementReward() {}, GetFightTeamCopyTaskReward() {} } } },
};
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/88-lilian-team-rewards.mjs');
initialize();
const rewards = globalThis.KVPV_LILIAN_TEAM_REWARDS;
assert.ok(rewards);

test('claimed row removed by server ACKs the lock', () => {
  assert.equal(claims, 1, 'lian claimed on init tick');
  lianModel.tasks = []; // server removed claimed row, no state-2 flip
  now += 1000; rewards.tick();
  assert.equal(rewards.status().acked, 1, 'lock ACKed next tick, not after 30s');
  now += 31000; rewards.tick();
  assert.equal(claims, 1, 'no retry penalty send for claimed reward');
});
