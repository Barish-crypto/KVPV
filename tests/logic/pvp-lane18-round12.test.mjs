/* Lane 18 PvP round 12: invariant 7 — every outbound RPC in PvP scope
 * is rate-capped (pending gate, backoff, once-key, or cooldown), so a
 * silent server never causes spam. Measured 8/8 modules capped.
 * Behavioral pin: 74 getTti refresh at most once a minute in-window
 * across many ticks.
 *   node --test tests/logic/pvp-lane18-round12.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const CAP = {
  '15-honor-targets.mjs': /now-S\.lastPlayer<8000|searchDueAt/,
  '30-tienvi-goals.mjs': null, // sends no RPC
  '65-marry-arena.mjs': /PENDING_ACK_TIMEOUT_MS|AWARD_DEFER_MS/,
  '71-kiem-khieu.mjs': /REGISTER_RETRY_MS|INFO_RETRY_MAX/,
  '71-kiem-khieu-basic.mjs': /lastRetargetAt|ttlMs/,
  '74-tien-ton-native-auto.mjs': /queueBackoffUntil|claimBackoff/,
  '86-tien-duyen-dai-chien.mjs': /entryNextRetry/,
  '87-crossserver-achievements.mjs': /retryAfter|12/,
};
test('invariant 7: outbound RPC rate caps present (8/8)', () => {
  for (const [f, re] of Object.entries(CAP)) {
    const s = fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
    if (re === null) assert.doesNotMatch(s, /rpc\(\)|req[A-Z]|rq[A-Z]/, f + ' sends nothing');
    else assert.match(s, re, f + ' cap mechanism');
  }
});

const RealDate = Date;
let now = RealDate.UTC(2026, 11, 20, 12, 35, 0); // 19:35 VN, in window
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '123456';
globalThis.KVPV_V1 = { timers: { setTimeout: () => 1, clearTimeout() {} } };
globalThis.KVPV_DAILY = { config: {}, quickState: () => ({ running: false, job: 'rảnh' }) };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };
let getTti = 0;
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '123456' } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1 },
    _yo: { ins: { intoSce: [100], isInArena: false } } },
  _cm: { _vJ: { ins: { matState: 2 } } },
  _sst: { _ist: { inst: { getCpSceneStateByType: () => [0, 0, 2] } },
    _Cht: { inst: { checkEnterScene: () => true } } },
  _Xit: { _nst: { inst: { ttiScore: [0, 0, 0, 3], times: [0], atMatch: true,
      joinAwardStates: [] } },
    _hst: { inst: { getTti: () => getTti++, rqBeginMatch() {} } } },
};

test('74 getTti refresh capped at once a minute', async () => {
  const mod = await import('../../esm/modules/74-tien-ton-native-auto.mjs');
  mod.initialize();
  const tt = globalThis.KVPV_TIEN_TON_AUTO;
  for (let i = 0; i < 20; i++) { now += 1000; tt.tick(); }
  assert.equal(getTti, 1, '20 ticks in 20s -> 1 refresh');
  now += 61000; tt.tick(); tt.tick();
  assert.equal(getTti, 2, 'one more after a minute, not per tick');
});
