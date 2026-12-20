/* Marry rewards (69) round 17, measurable evolution: round 10 deferred a
 * timed-out rank row behind other rank rows, but the daily reward was
 * still checked after ranks, so a deferred rank row kept blocking daily
 * for its whole 3x30s retry budget. Daily now claims before a deferred
 * rank row. Daily wait: up to 90s -> one tick (2s).
 *   node --test tests/logic/marry-rewards-daily-fairness.test.mjs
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
const claims = [];
let dailyState = 0;
const model = {
  getWifeInfo: () => [1, 2],
  getSegAwdInfos: () => [[1]],
  getSegAwdState: () => 0, // rank ACK never lands
  getDailyState: () => ({ seg: 9, state: dailyState }),
  hasDailyAwd: () => dailyState === 0,
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111' } } },
  _Yo: { marryFight: {
    _Z9t: { ins: model },
    _qGt: { ins: {
      GetMarryArenaSegAward: (id) => claims.push('rank' + id),
      GetMarryArenaDailyAward: () => { claims.push('daily'); dailyState = 2; },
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

test('daily claims before deferred rank row retry', () => {
  assert.deepEqual(claims, ['rank1'], 'rank claimed first');
  now += 31000; rewards.sync(); // rank ACK timeout -> deferred
  now += 3000; rewards.sync();
  assert.deepEqual(claims, ['rank1', 'daily'], 'daily next tick, not after 90s of rank retries');
  now += 3000; rewards.sync();
  assert.deepEqual(claims, ['rank1', 'daily', 'rank1'], 'deferred rank still retries after daily');
});
