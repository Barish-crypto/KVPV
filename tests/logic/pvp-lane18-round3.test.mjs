/* Lane 18 PvP round 3 pin: 74-tien-ton-native-auto award claim.
 * A missing getTtiJoinAward RPC used to return "claim in progress"
 * forever, blocking matchmaking for the whole 19:30-19:45 window.
 * Now it backs the claim off 60s and matching proceeds; three lost
 * claim ACKs back off 5 minutes instead of re-claiming 3x/minute.
 *   node --test tests/logic/pvp-lane18-round3.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
let now = RealDate.UTC(2026, 11, 20, 12, 35, 0); // 19:35 VN, in window
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
globalThis.KVPV = {};
globalThis.KVPV_V1 = { timers: { setTimeout: () => 1, clearTimeout() {} } };
globalThis.KVPV_DAILY = { config: {}, quickState: () => ({ running: false, job: 'rảnh' }) };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };

const matches = [], claims = [];
const model = {
  ttiScore: [0, 0, 0, 3], times: [0], atMatch: false,
  joinAwardStates: [[0, 1]],
};
const rpc = {
  getTti() {},
  rqBeginMatch: () => matches.push(now),
  // getTtiJoinAward intentionally missing at first
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1' } } },
  _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInArena: false } } },
  _cm: { _vJ: { ins: { matState: 2 } } },
  _sst: {
    _ist: { inst: { getCpSceneStateByType: t => (t === 16 ? [0, 0, 2] : null) } },
    _Cht: { inst: { checkEnterScene: () => true } },
  },
  _Xit: { _nst: { inst: model }, _hst: { inst: rpc } },
};
const mod = await import('../../esm/modules/74-tien-ton-native-auto.mjs');
mod.initialize();
const tt = globalThis.KVPV_TIEN_TON_AUTO;

test('missing claim RPC does not block matchmaking', () => {
  tt.tick(); // refresh day -> getTti, returns
  tt.tick(); // claim RPC missing -> backoff, matching proceeds
  assert.equal(matches.length, 1, 'match requested despite unclaimable award');
  assert.equal(tt.status().claimPending, false);
});

test('3 lost claim ACKs back off 5 minutes, matching interleaves', () => {
  rpc.getTtiJoinAward = i => claims.push(i);
  now += 61000; tt.tick(); // claim backoff over -> claim #1
  assert.deepEqual(claims, [0]);
  for (let i = 0; i < 2; i++) { now += 16000; tt.tick(); }
  assert.deepEqual(claims, [0, 0, 0], 'bounded claim retries');
  now += 16000; tt.tick(); // third timeout -> 5min backoff, fall through
  assert.equal(tt.status().reason, 'native_match_requested',
    'matching resumes in the same tick after claim backoff');
  const before = claims.length;
  now += 60000; tt.tick();
  assert.equal(claims.length, before, 'no re-claim inside 5min backoff');
  model.joinAwardStates = [[0, 2]];
  now += 5 * 60000; tt.tick();
  assert.equal(claims.length, before, 'claimed state needs no more claims');
});
