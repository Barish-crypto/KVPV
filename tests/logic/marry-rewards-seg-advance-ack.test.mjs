/* Marry rewards (69) round 30: daily ACK required seg===id && state===2.
 * If claiming advanced the segment (seg 9 -> 10), pending timed out and
 * retried a reward already claimed. Segment advancing past the claimed
 * id is now ACK. Wasted retry sends: up to 3 -> 0.
 *   node --test tests/logic/marry-rewards-seg-advance-ack.test.mjs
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
const daily = { seg: 9, state: 0 };
const model = { getWifeInfo: () => [1, 2], getSegAwdInfos: () => [],
  getSegAwdState: () => 2, getDailyState: () => daily,
  hasDailyAwd: () => daily.state === 0 };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111' } } },
  _Yo: { marryFight: { _Z9t: { ins: model },
    _qGt: { ins: { GetMarryArenaSegAward() {},
      GetMarryArenaDailyAward: () => claims++ } } } },
};
globalThis.KVPV_DAILY = { config: { tinhThanMainId: '11111', tinhThanCloneId: '' },
  quickState: () => ({ running: true }) };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/69-marry-rewards.mjs');
initialize();
const rewards = globalThis.KVPV_MARRY_REWARDS;
assert.ok(rewards);

test('daily segment advancing ACKs the claim', () => {
  assert.equal(claims, 1, 'daily claimed on init tick');
  daily.seg = 10; daily.state = 2; // claimed, segment advanced
  now += 3000; rewards.sync();
  assert.equal(rewards.status().confirmed, 1, 'ACKed on seg advance');
  now += 31000; rewards.sync();
  assert.equal(claims, 1, 'no wasted retry of claimed reward');
});
