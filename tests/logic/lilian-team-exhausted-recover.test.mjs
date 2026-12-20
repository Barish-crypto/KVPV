/* Lilian/team rewards (88) round 15, measurable evolution: three lost
 * claim ACKs exhausted the reward for the whole day even though native
 * state still said claimable. Exhausted now defers 30 minutes, then a
 * fresh bounded budget retries. Reward recovery: up to 24h -> 30m,
 * sends stay bounded at 3 per defer window.
 *   node --test tests/logic/lilian-team-exhausted-recover.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
let now = RealDate.UTC(2026, 11, 20, 3, 0, 0); // 10:00 VN
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '11111';
let claims = 0;
const store = new Map();
globalThis.sessionStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, v),
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111' } } },
  _Xo: { _Ko: { instance: { getRpKeyState: (id) => id === 17 } } },
  _$qt: {
    _tKt: { ins: { tasks: [[1001, 1]], getOtherValue: () => 0 } },
    TemperCrtl: { ins: { getLiLianTaskAward: () => claims++, getLiLianDayAward() {} } },
  },
  _Zpt: { _Jpt: { inst: { fightTeamCopyAchievement: [], _wzn: {} } }, _nZt: { ins: {} } },
};
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/88-lilian-team-rewards.mjs');
initialize();
const rewards = globalThis.KVPV_LILIAN_TEAM_REWARDS;
assert.ok(rewards);

test('exhausted claim recovers after 30m defer, not next day', () => {
  assert.equal(claims, 1, 'first claim on init tick');
  for (let i = 0; i < 3; i++) { now += 31000; rewards.tick(); }
  assert.equal(claims, 3, 'bounded retries, then exhausted');
  now += 10 * 60000; rewards.tick();
  assert.equal(claims, 3, 'still deferred inside 30m window');
  now += 21 * 60000; rewards.tick();
  assert.equal(claims, 4, 'fresh budget after defer, same day');
  assert.deepEqual(rewards.status().exhausted, []);
});
