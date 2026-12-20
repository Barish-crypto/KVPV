/* Lane 18 PvP round 25: invariant 20 — event window closes
 * mid-pending: 74 stops sending, disables native auto, and resumes
 * next day's window without reload.
 *   node --test tests/logic/pvp-lane18-round25.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
let now = RealDate.UTC(2026, 11, 20, 12, 44, 0); // 19:44 VN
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
let matchSends = 0;
const model = { ttiScore: [0, 0, 0, 3], times: [0], atMatch: false, joinAwardStates: [] };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1 },
    _yo: { ins: { intoSce: [100], isInArena: false } } },
  _cm: { _vJ: { ins: { matState: 2 } } },
  _sst: { _ist: { inst: { getCpSceneStateByType: () => [0, 0, 2] } },
    _Cht: { inst: { checkEnterScene: () => true } } },
  _Xit: { _nst: { inst: model },
    _hst: { inst: { getTti() {}, rqBeginMatch: () => matchSends++ } } },
};

test('invariant 20: window closes mid-pending, resumes next day', async () => {
  const mod = await import('../../esm/modules/74-tien-ton-native-auto.mjs');
  mod.initialize();
  const tt = globalThis.KVPV_TIEN_TON_AUTO;
  tt.tick(); now += 6000; tt.tick();
  const inWindow = matchSends;
  now = RealDate.UTC(2026, 11, 20, 12, 46, 0); // 19:46 VN, closed
  tt.tick(); now += 60000; tt.tick();
  assert.equal(matchSends, inWindow, 'no sends after window closes');
  assert.equal(tt.status().reason, 'outside_1930_1945');
  assert.equal(model.atMatch, false, 'native auto released');
  now = RealDate.UTC(2026, 11, 21, 12, 35, 0); // next day 19:35 VN
  tt.tick(); now += 6000; tt.tick(); now += 6000; tt.tick();
  assert.notEqual(tt.status().reason, 'outside_1930_1945', 'resumes next day');
  tt.stop();
});
