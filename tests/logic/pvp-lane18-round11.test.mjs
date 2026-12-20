/* Lane 18 PvP round 11: invariant 6 — every PvP module self-starts
 * its timer at initialize even if actor/role is unresolved at boot,
 * and recovers when it resolves. Measured: 6/8 -> 8/8 (86 gated start
 * on owned/role, 74 returned before installing on actor mismatch).
 *   node --test tests/logic/pvp-lane18-round11.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('invariant 6: no boot-time actor gate on self-start (8/8)', () => {
  const scope = ['15-honor-targets.mjs', '30-tienvi-goals.mjs',
    '65-marry-arena.mjs', '71-kiem-khieu.mjs', '71-kiem-khieu-basic.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs'];
  for (const f of scope) {
    const s = fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
    assert.doesNotMatch(s, /if\(owned\(\)&&role\(\)!=='none'\)start\(\)/,
      f + ' must arm timer unconditionally');
    assert.doesNotMatch(s, /actorId\?\?''\)!==actor\)return;/,
      f + ' must install even if actor unresolved at boot');
  }
});

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '123456';
globalThis.KVPV = {};
globalThis.KVPV_V1 = { timers: { setTimeout: () => 1, clearTimeout() {},
  setInterval: () => 1, clearInterval() {} } };
globalThis.KVPV_DAILY = { config: {}, lichData: () => ({ active: [] }),
  quickState: () => ({ running: false, job: 'rảnh' }) };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };
const player = { actorId: '999999' }; // unresolved/mismatched at boot
globalThis._Ba = {
  _rJ: { _O$: { ins: player } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1, isCommonSceneByType: () => true },
    _yo: { ins: { intoSce: [100], isInArena: false } } },
  _cm: { _q3t: { ins: { getHasTeams: () => false } },
    _vJ: { ins: { matState: 2 } } },
  _Yo: { _tdt: { instance: { isMarry: () => true } } },
  _sst: { _Cht: { inst: { rqEtScene: () => true, checkEnterScene: () => true } },
    _ist: { inst: { getCpSceneStateByType: () => [0, 0, 2] } } },
  _B_: { _I_t: { ins: { getIsCrossGlobal: () => false } } },
  _Xit: { _nst: { inst: { ttiScore: [0, 0, 0, 3], times: [0], atMatch: false,
      joinAwardStates: [] } },
    _hst: { ins: { getTti() {}, rqBeginMatch() {} } } },
};
globalThis._rka = { inst: { getFcIsOpen: () => true } };

test('86 and 74 install at boot with mismatched actor, then recover', async () => {
  const td86 = await import('../../esm/modules/86-tien-duyen-dai-chien.mjs');
  td86.initialize();
  const td = globalThis.KVPV_TIEN_DUYEN_DAI_CHIEN;
  assert.ok(td, '86 installed despite boot mismatch');
  assert.equal(td.status().enabled, true, '86 timer armed');
  const tt74 = await import('../../esm/modules/74-tien-ton-native-auto.mjs');
  tt74.initialize();
  const tt = globalThis.KVPV_TIEN_TON_AUTO;
  assert.ok(tt, '74 installed despite boot mismatch');
  player.actorId = '123456';
  td.tick(); tt.tick();
  assert.notEqual(td.status().reason, 'actor_changed_or_halted');
  assert.notEqual(tt.status().reason, 'actor_changed');
});
