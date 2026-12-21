/* Marry rewards (69) round 27, measurable evolution: exhaustedAt keys
 * from previous days (not in sent) and a stale deferKey accumulated
 * forever in a long-lived tab. Old-day entries now prune each tick.
 * Stale entries: unbounded -> 0 after day rollover tick.
 *   node --test tests/logic/marry-rewards-old-day-prune.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
const now = RealDate.UTC(2026, 11, 20, 3, 0, 0);
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '11111';
globalThis.KVPV_MARRY_REWARDS = {
  _handoff: () => ({ actor: '11111', pending: null, sent: [],
    attempts: [], requests: 0, confirmed: 0,
    deferKey: '2026-12-19/rank/5',
    exhaustedAt: [['2026-12-19/rank/5', now - 3600000],
      ['2026-12-18/daily/9', now - 7200000]] }),
  stop() {},
};
const model = { getWifeInfo: () => [1, 2], getSegAwdInfos: () => [],
  getSegAwdState: () => 2, getDailyState: () => ({ seg: 9, state: 2 }),
  hasDailyAwd: () => false };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111' } } },
  _Yo: { marryFight: { _Z9t: { ins: model },
    _qGt: { ins: { GetMarryArenaSegAward() {}, GetMarryArenaDailyAward() {} } } } },
};
globalThis.KVPV_DAILY = { config: { tinhThanMainId: '11111', tinhThanCloneId: '' },
  quickState: () => ({ running: true }) };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/69-marry-rewards.mjs');
initialize();
const rewards = globalThis.KVPV_MARRY_REWARDS;
assert.ok(rewards);

test('old-day defer/exhausted entries prune', () => {
  const h = rewards._handoff();
  assert.equal(h.exhaustedAt.length, 0, 'old-day exhausted pruned');
  assert.equal(h.deferKey, '', 'stale deferKey cleared');
});
