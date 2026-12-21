/* Marry rewards (69) round 33, new client knowledge: season rank
 * reward gate is model.hasLastTimeReward() (red 432), claimed with
 * GetMarryArenaSeasonRankAward() (TXXt, no arg). No module claimed it.
 * Bounded: retry 60s, max 3 sends while gate stays true.
 * Missed season reward: all -> claimed.
 *   node --test tests/logic/marry-rewards-season-claim.test.mjs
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
let seasonClaims = 0, hasSeason = true;
const model = { getWifeInfo: () => [1, 2], getSegAwdInfos: () => [],
  getSegAwdState: () => 2, getDailyState: () => ({ seg: 9, state: 2 }),
  hasDailyAwd: () => false, hasLastTimeReward: () => hasSeason };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111' } } },
  _Yo: { marryFight: { _Z9t: { ins: model },
    _qGt: { ins: { GetMarryArenaSegAward() {}, GetMarryArenaDailyAward() {},
      GetMarryArenaSeasonRankAward: () => seasonClaims++ } } } },
};
globalThis.KVPV_DAILY = { config: { tinhThanMainId: '11111', tinhThanCloneId: '' },
  quickState: () => ({ running: true }) };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/69-marry-rewards.mjs');
initialize();
const rewards = globalThis.KVPV_MARRY_REWARDS;
assert.ok(rewards);

test('season reward claimed bounded while gate true', () => {
  assert.equal(seasonClaims, 1, 'season claimed on init tick');
  now += 3000; rewards.sync();
  assert.equal(seasonClaims, 1, 'no spam inside retry interval');
  now += 60000; rewards.sync();
  assert.equal(seasonClaims, 2, 'bounded retry if ACK lost');
  now += 60000; rewards.sync();
  assert.equal(seasonClaims, 3, 'third bounded send');
  now += 60000; rewards.sync();
  assert.equal(seasonClaims, 3, 'exhausted: no spam');
  now += 31*60*1000; rewards.sync();
  assert.equal(seasonClaims, 4, 'scenario: 3 lost ACKs recover after 30m, not lost forever');
  hasSeason = false; now += 60000; rewards.sync();
  assert.equal(seasonClaims, 4, 'gate false stops sends');
});
