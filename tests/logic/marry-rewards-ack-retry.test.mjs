/* Marry rewards (69): one lost ACK used to lose the reward for the whole
 * day — `sent` held the day key and the timeout path never released it,
 * even though the native state still said claimable (state 0). Bounded
 * retry like 88: three sends, then stop for the day.
 *   node --test tests/logic/marry-rewards-ack-retry.test.mjs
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
  getSegAwdState: () => 0,
  getDailyState: () => ({ seg: 1, state: 0 }), // still claimable, ACK lost
  hasDailyAwd: () => true,
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111' } } },
  _Yo: { marryFight: {
    _Z9t: { ins: model },
    _qGt: { ins: { GetMarryArenaDailyAward: () => claims++, GetMarryArenaSegAward() {} } },
  } },
};
globalThis.KVPV_DAILY = { config: { tinhThanMainId: '11111', tinhThanCloneId: '' },
  quickState: () => ({ running: true }) };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/69-marry-rewards.mjs');
initialize();
const rewards = globalThis.KVPV_MARRY_REWARDS;
assert.ok(rewards);

test('lost ACK retries bounded, then stops for the day', () => {
  assert.equal(claims, 1, 'first claim on init tick');
  for (let i = 0; i < 3; i++) {
    now += 31000; rewards.sync(); // ACK timeout
    now += 3000; rewards.sync(); // retry window
  }
  assert.equal(claims, 3, 'three bounded sends total');
  now += 31000; rewards.sync();
  now += 3000; rewards.sync();
  assert.equal(claims, 3, 'exhausted for today, no spam');
});
