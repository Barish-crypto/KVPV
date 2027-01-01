/* Lane 18 PvP round 16: invariant 11 — day rollover (VN midnight)
 * resets day-scoped latches/counters in PvP scope; yesterday's done
 * state never blocks today. Behavioral: 86 doneDay/attempts reset on
 * Tuesday, 74 re-queries native info on the new day.
 *   node --test tests/logic/pvp-lane18-round16.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
let now = RealDate.UTC(2026, 11, 21, 13, 5, 0); // Monday 20:05 VN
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
let getTti = 0;
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '123456' } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 2812, isCommonSceneByType: () => true },
    _yo: { ins: { intoSce: [2812], isInArena: false } } },
  _cm: { _q3t: { ins: { getHasTeams: () => false } },
    _vJ: { ins: { matState: 2 } } },
  _Yo: { _tdt: { instance: { isMarry: () => true } } },
  _sst: { _Cht: { inst: { rqEtScene: () => false, checkEnterScene: () => true } },
    _ist: { inst: { getCpSceneStateByType: () => [0, 0, 2] } } },
  _B_: { _I_t: { ins: { getIsCrossGlobal: () => false } } },
  _Xit: { _nst: { inst: { ttiScore: [0, 0, 0, 3], times: [0], atMatch: false,
      joinAwardStates: [] } },
    _hst: { inst: { getTti: () => getTti++, rqBeginMatch() {} } } },
};
globalThis._rka = { inst: { getFcIsOpen: id => id === 859 } };

test('invariant 11: day rollover resets 86 latch and 74 refresh', async () => {
  const td86 = await import('../../esm/modules/86-tien-duyen-dai-chien.mjs');
  td86.initialize();
  const td = globalThis.KVPV_TIEN_DUYEN_DAI_CHIEN;
  td.tick(); // inside boss map Monday
  assert.equal(td.status().enteredToday, true);
  globalThis._C._Mn._Cn.currentID = 100; // leave boss map -> done
  globalThis._Ba._$a.SceneUtil.curScene = 1;
  globalThis._Ba._$a._yo.ins.intoSce = [100];
  td.tick();
  // Done latch needs a stable common-scene exit for >=2s (anti flicker).
  assert.equal(td.status().doneToday, false, 'exit not yet confirmed');
  now += 3000;
  td.tick();
  assert.equal(td.status().doneToday, true, 'Monday done latch set');
  const tt74 = await import('../../esm/modules/74-tien-ton-native-auto.mjs');
  tt74.initialize();
  const tt = globalThis.KVPV_TIEN_TON_AUTO;
  tt.tick();
  const queriesMonday = getTti;
  assert.ok(queriesMonday >= 1, '74 queried Monday');
  // Jump to Tuesday 20:05 VN (next Monday event is a week away, but
  // day state must already have rolled over).
  now += 24 * 3600 * 1000;
  td.tick(); tt.tick();
  assert.equal(td.status().doneToday, false, 'done latch cleared Tuesday');
  assert.equal(td.status().enteredToday, false);
  assert.equal(td.status().entry.attempts, 0, 'entry batch reset');
  assert.ok(getTti > queriesMonday, '74 re-queried native info new day');
});
