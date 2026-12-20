/* Marry rewards (69) round 10, measurable evolution: rows are claimed in
 * order, and a row whose ACK keeps timing out was retried first every time,
 * blocking every other ready reward for 3 x 30s = 90s. A timed-out row now
 * defers behind other ready rows: the next reward claims within one tick
 * (2s) instead of after the failing row exhausts.
 *   node --test tests/logic/marry-rewards-row-fairness.test.mjs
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
const states = { 1: 0, 2: 0 }; // row 1 ACK never lands, row 2 ACKs
const model = {
  getWifeInfo: () => [1, 2],
  getSegAwdInfos: () => [[1], [2]],
  getSegAwdState: (id) => states[id],
  getDailyState: () => ({ seg: 9, state: 2 }),
  hasDailyAwd: () => false,
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111' } } },
  _Yo: { marryFight: {
    _Z9t: { ins: model },
    _qGt: { ins: {
      GetMarryArenaSegAward: (id) => { claims.push(id); if (id === 2) states[2] = 2; },
      GetMarryArenaDailyAward() {},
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

test('timed-out row defers behind other ready rows', () => {
  assert.deepEqual(claims, [1], 'first row claimed first');
  now += 31000; rewards.sync(); // ACK timeout on row 1
  now += 3000; rewards.sync();
  assert.deepEqual(claims, [1, 2], 'row 2 claims next tick, not after 90s of row-1 retries');
  now += 3000; rewards.sync(); // row 2 ACK confirmed, row 1 retry resumes
  assert.deepEqual(claims, [1, 2, 1], 'deferred row still retries after others');
});
