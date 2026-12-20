/* Lane 18 PvP round 23: invariant 18 — claim rejected locally
 * (bag full / api returns false) does not burn unbounded retries:
 * 87 treats false as uncertain ACK, bounded retries, 30min defer,
 * and succeeds once the api accepts again.
 *   node --test tests/logic/pvp-lane18-round23.test.mjs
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
globalThis.__KVPV_OWN_ACTOR_ID = '123456';
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };
let bagFull = true, sends = 0;
const model = { crossServerCopyAchievement: [[42, 0, 1]] };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '123456' } } },
  _Xo: { _Ko: { instance: { getRpKeyState: id => id === 471 } } },
  _gg: { _Z5t: { inst: model },
    _Rhn: { ins: { GetCrossServerCopyAchievementInfo() {},
      GetCrossServerCopyAchievementReward: () => { sends++; return !bagFull; } } } },
};

test('invariant 18: bag-full claim defers bounded, then succeeds', async () => {
  const mod = await import('../../esm/modules/87-crossserver-achievements.mjs');
  mod.initialize();
  const ach = globalThis.KVPV_CROSSSERVER_ACHIEVEMENTS;
  ach.tick();
  assert.equal(sends, 1, 'first claim attempt');
  for (let i = 0; i < 6; i++) { now += 31000; ach.tick(); now += 6000; ach.tick(); }
  assert.ok(sends <= 4, 'bounded retries while bag full, sends=' + sends);
  const atDefer = sends;
  now += 60000; ach.tick();
  assert.equal(sends, atDefer, 'deferred, not hammering');
  bagFull = false;
  now += 31 * 60000; ach.tick();
  assert.equal(sends, atDefer + 1, 'retries after defer');
  model.crossServerCopyAchievement = [[42, 0, 2]];
  now += 6000; ach.tick();
  assert.equal(ach.status().acked, 1, 'acked once bag freed');
  ach.stop();
});
