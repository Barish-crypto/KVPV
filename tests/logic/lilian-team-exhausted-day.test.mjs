/* Lilian/team rewards (88): exhausted claim keys persisted in sessionStorage
 * with no date. Task ids are reused every day, so three lost ACKs on Monday
 * blocked the same reward on Tuesday for as long as the tab stayed open.
 *   node --test tests/logic/lilian-team-exhausted-day.test.mjs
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

test('three lost ACKs exhaust the claim for the day', () => {
  assert.equal(claims, 1, 'first claim on init tick');
  for (let i = 0; i < 3; i++) { now += 31000; rewards.tick(); }
  assert.equal(claims, 3, 'bounded retries, then exhausted');
  now += 31000; rewards.tick();
  assert.equal(claims, 3, 'no more sends today');
  assert.deepEqual(rewards.status().exhausted, ['lian-task:1001']);
});

test('next VN day the same task id is claimable again', () => {
  now += 24 * 3600000;
  rewards.tick();
  assert.equal(claims, 4, 'exhausted does not leak into the next day');
  assert.deepEqual(rewards.status().exhausted, []);
  const saved = JSON.parse([...store.values()][0]);
  assert.ok(saved.day, 'persisted state carries its day');
});
