/* Lane 18 PvP round 18: invariant 13 — mid-battle, PvP modules do
 * not send competing entry/queue RPCs. 74 with arena flag set sends
 * no rqBeginMatch; 86 already inside boss map sends no re-entry.
 *   node --test tests/logic/pvp-lane18-round18.test.mjs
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
globalThis._C = { _Mn: { _Cn: { currentID: 2812 } } }; // boss map
let matchSends = 0, entrySends = 0;
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: false, curScene: 2812, isCommonSceneByType: () => true },
    _yo: { ins: { intoSce: [2812], isInArena: true } } },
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

test('invariant 13: mid-battle sends no competing entry/queue', async () => {
  const tt74 = await import('../../esm/modules/74-tien-ton-native-auto.mjs');
  tt74.initialize();
  const tt = globalThis.KVPV_TIEN_TON_AUTO;
  tt.tick(); tt.tick();
  assert.equal(matchSends, 0, '74 queues nothing while arena fight runs');
  const td86 = await import('../../esm/modules/86-tien-duyen-dai-chien.mjs');
  now = RealDate.UTC(2026, 11, 21, 13, 5, 0); // Monday 20:05 VN
  td86.initialize();
  const td = globalThis.KVPV_TIEN_DUYEN_DAI_CHIEN;
  td.tick(); td.tick();
  assert.equal(entrySends, 0, '86 re-enters nothing while inside boss map');
  assert.equal(td.status().enteredToday, true);
});
