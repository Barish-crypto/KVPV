/* Lane 18 PvP round 10: invariant 5 — stateful PvP modules preserve
 * pending/latch state across reload via _handoff. Measured: stateful
 * scope 65/71/74/86/87, handoff coverage 4/5 -> 5/5 (86 added).
 * Behavioral pin: 86 entry attempts survive a reload re-initialize.
 *   node --test tests/logic/pvp-lane18-round10.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('invariant 5: stateful PvP modules have _handoff (5/5)', () => {
  for (const f of ['65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs']) {
    const s = fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
    assert.match(s, /_handoff/, f + ' preserves state across reload');
  }
});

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
globalThis.KVPV_V1 = { timers: { setTimeout: () => 1, clearTimeout() {} } };
globalThis.KVPV_DAILY = { config: {}, lichData: () => ({ active: [] }) };
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };
let sends = 0;
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '123456' } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1, isCommonSceneByType: () => true },
    _yo: { ins: { intoSce: [100] } } },
  _cm: { _q3t: { ins: { getHasTeams: () => false } } },
  _Yo: { _tdt: { instance: { isMarry: () => true } } },
  _sst: { _Cht: { inst: { rqEtScene: () => { sends++; return false; } } } },
  _B_: { _I_t: { ins: { getIsCrossGlobal: () => false } } },
};
globalThis._rka = { inst: { getFcIsOpen: id => id === 859 } };

test('86 entry attempts/done latch survive reload', async () => {
  const mod = await import('../../esm/modules/86-tien-duyen-dai-chien.mjs');
  mod.initialize();
  let td = globalThis.KVPV_TIEN_DUYEN_DAI_CHIEN;
  now += 31000; td.tick();
  assert.equal(td.status().entry.attempts, 2, 'two rejected attempts');
  mod.initialize(); // simulated bundle reload
  td = globalThis.KVPV_TIEN_DUYEN_DAI_CHIEN;
  assert.equal(td.status().entry.attempts, 2,
    'attempt batch preserved across reload, not reset');
  assert.equal(td._handoff().actor, '123456');
});
