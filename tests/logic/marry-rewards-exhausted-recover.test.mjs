/* Marry rewards (69) round 19, measurable evolution: three lost claim
 * ACKs exhausted the reward for the whole day. Exhausted now defers
 * 30 minutes, then a fresh bounded budget retries same day.
 * Recovery: up to 24h -> 30m, sends bounded at 3 per defer window.
 *   node --test tests/logic/marry-rewards-exhausted-recover.test.mjs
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
const model = {
  getWifeInfo: () => [1, 2],
  getSegAwdInfos: () => [],
  getSegAwdState: () => 2,
  getDailyState: () => ({ seg: 9, state: 0 }),
  hasDailyAwd: () => true,
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111' } } },
  _Yo: { marryFight: {
    _Z9t: { ins: model },
    _qGt: { ins: {
      GetMarryArenaSegAward() {},
      GetMarryArenaDailyAward: () => claims++, // ACK never lands
    } },
  } },
};
globalThis.KVPV_DAILY = { config: { tinhThanMainId: '11111', tinhThanCloneId: '' },
  quickState: () => ({ running: true }) };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/69-marry-rewards.mjs');
initialize();
const rewards = globalThis.KVPV_MARRY_REWARDS;
assert.ok(rewards);

test('exhausted marry claim recovers after 30m defer', () => {
  assert.equal(claims, 1, 'first claim on init tick');
  for (let i = 0; i < 3; i++) { now += 31000; rewards.sync(); now += 3000; rewards.sync(); }
  assert.equal(claims, 3, 'bounded retries, then exhausted');
  now += 10 * 60000; rewards.sync();
  assert.equal(claims, 3, 'still deferred inside 30m');
  now += 21 * 60000; rewards.sync();
  assert.equal(claims, 4, 'fresh budget after defer, same day');
});
