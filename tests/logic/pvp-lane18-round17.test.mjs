/* Lane 18 PvP round 17: invariant 12 — dead character sends no PvP
 * entry/queue RPC and resumes after revive. 74/86 lacked isDead
 * guards (dead sends burned queue/entry attempts); 15/65/71/71-basic
 * already guard, 30 sends nothing, 87 claim is mail-like (allowed).
 *   node --test tests/logic/pvp-lane18-round17.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
let now = RealDate.UTC(2026, 11, 21, 12, 35, 0); // Monday 19:35 VN
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '123456';
globalThis.KVPV = {};
globalThis.KVPV_V1 = { timers: { setTimeout: () => 1, clearTimeout() {},
  setInterval: () => 1, clearInterval() {} } };
globalThis.KVPV_DAILY = { config: {}, lichData: () => ({ active: [] }),
  quickState: () => ({ running: false, job: 'rảnh' }) };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };
const player = { actorId: '123456', isDead: true };
let matchSends = 0, entrySends = 0;
globalThis._Ba = {
  _rJ: { _O$: { ins: player } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1, isCommonSceneByType: () => true },
    _yo: { ins: { intoSce: [100], isInArena: false } } },
  _cm: { _q3t: { ins: { getHasTeams: () => false } },
    _vJ: { ins: { matState: 2 } } },
  _Yo: { _tdt: { instance: { isMarry: () => true } } },
  _sst: { _Cht: { inst: { rqEtScene: () => { entrySends++; return true; },
      checkEnterScene: () => true } },
    _ist: { inst: { getCpSceneStateByType: () => [0, 0, 2] } } },
  _B_: { _I_t: { ins: { getIsCrossGlobal: () => false } } },
  _Xit: { _nst: { inst: { ttiScore: [0, 0, 0, 3], times: [0], atMatch: false,
      joinAwardStates: [] } },
    _hst: { inst: { getTti() {}, rqBeginMatch: () => matchSends++ } } },
};
globalThis._rka = { inst: { getFcIsOpen: id => id === 859 } };

test('invariant 12: dead sends nothing, revive resumes (74+86)', async () => {
  const tt74 = await import('../../esm/modules/74-tien-ton-native-auto.mjs');
  tt74.initialize();
  const tt = globalThis.KVPV_TIEN_TON_AUTO;
  tt.tick();
  assert.equal(tt.status().reason, 'waiting_revive');
  assert.equal(matchSends, 0, 'no queue send while dead');
  const td86 = await import('../../esm/modules/86-tien-duyen-dai-chien.mjs');
  now = RealDate.UTC(2026, 11, 21, 13, 5, 0); // Monday 20:05 VN
  td86.initialize();
  const td = globalThis.KVPV_TIEN_DUYEN_DAI_CHIEN;
  td.tick();
  assert.equal(td.status().reason, 'waiting_revive');
  assert.equal(entrySends, 0, 'no entry send while dead');
  player.isDead = false;
  td.tick();
  assert.ok(entrySends >= 1, 'entry resumes after revive');
  now = RealDate.UTC(2026, 11, 21, 12, 35, 0);
  tt.tick(); tt.tick();
  assert.notEqual(tt.status().reason, 'waiting_revive', '74 resumes after revive');
});
