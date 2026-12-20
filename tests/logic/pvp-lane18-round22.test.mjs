/* Lane 18 PvP round 22: invariant 17 — feature config toggled off
 * mid-window stops sends immediately and releases native auto;
 * toggled back on resumes without reload. Pinned on 74
 * (enableTienTonAuto), the scope module with a live config gate.
 *   node --test tests/logic/pvp-lane18-round22.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
let now = RealDate.UTC(2026, 11, 20, 12, 35, 0); // 19:35 VN
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '123456';
globalThis.KVPV_V1 = { timers: { setTimeout: () => 1, clearTimeout() {} } };
const dailyConfig = { enableTienTonAuto: false };
globalThis.KVPV_DAILY = { config: dailyConfig,
  quickState: () => ({ running: false, job: 'rảnh' }) };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };
let matchSends = 0;
const model = { ttiScore: [0, 0, 0, 3], times: [0], atMatch: true, joinAwardStates: [] };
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

test('invariant 17: config off stops sends, on resumes', async () => {
  const mod = await import('../../esm/modules/74-tien-ton-native-auto.mjs');
  mod.initialize();
  const tt = globalThis.KVPV_TIEN_TON_AUTO;
  tt.tick(); tt.tick();
  assert.equal(matchSends, 0, 'no queue while config off');
  assert.equal(tt.status().reason, 'daily_or_event_disabled');
  dailyConfig.enableTienTonAuto = true;
  now += 6000; tt.tick(); now += 6000; tt.tick();
  assert.notEqual(tt.status().reason, 'daily_or_event_disabled',
    'resumes without reload: ' + tt.status().reason);
  dailyConfig.enableTienTonAuto = false;
  const before = matchSends;
  now += 6000; tt.tick(); now += 6000; tt.tick();
  assert.equal(matchSends, before, 'off again stops sends immediately');
  tt.stop();
});
