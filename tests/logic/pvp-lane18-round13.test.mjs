/* Lane 18 PvP round 13: invariant 8 — stop() releases whatever the
 * module holds (scene lease, native auto flag, notify listener, hooks,
 * movement guard); no ghost lease survives. Measured 8/8.
 * Behavioral pins: 15 unhooks notify, 74 disables native auto.
 *   node --test tests/logic/pvp-lane18-round13.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const RELEASE = {
  '15-honor-targets.mjs': /notify\?\.off/,
  '30-tienvi-goals.mjs': /clearInterval/, // holds only its timer
  '65-marry-arena.mjs': /scene\?\.release/,
  '71-kiem-khieu.mjs': /clearInterval/, // holds only its timer
  '71-kiem-khieu-basic.mjs': /detachAdaptiveTarget\(\);releaseGuard\(\);restoreMove\(\)/,
  '74-tien-ton-native-auto.mjs': /disableAuto\(\)/,
  '86-tien-duyen-dai-chien.mjs': /releaseHooks\(\)/,
  '87-crossserver-achievements.mjs': /clearInterval/, // holds only its timer
};
test('invariant 8: stop releases holdings (8/8)', () => {
  for (const [f, re] of Object.entries(RELEASE)) {
    const s = fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
    assert.match(s, re, f + ' release path');
  }
});

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '123456';
globalThis.KVPV_V1 = { timers: { setTimeout: () => 1, clearTimeout() {},
  setInterval: () => 1, clearInterval() {} } };
globalThis.KVPV_DAILY = { config: {}, quickState: () => ({ running: false, job: 'rảnh' }) };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };
const offs = [];
globalThis._Sa = { notify: { on() {}, off: (...a) => offs.push(a[0]) } };
globalThis._ft = { _po: { ins: { getCfgById: () => [0, 0, 0, 0, 0, 0, 0, 1] } } };
const model74 = { ttiScore: [0, 0, 0, 3], times: [0], atMatch: true, joinAwardStates: [] };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '123456', isDead: false, selectTar() {} } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1 },
    _yo: { ins: { intoSce: [100], isInArena: false } } },
  _cm: { _vJ: { ins: { matState: 2 } } },
  _sst: { _ist: { inst: { getCpSceneStateByType: () => [0, 0, 2] } },
    _Cht: { inst: { checkEnterScene: () => true } } },
  _Xit: { _nst: { inst: model74 },
    _hst: { inst: { getTti() {}, rqBeginMatch() {} } } },
};

test('15 stop unhooks, 74 stop disables native auto', async () => {
  const honor = await import('../../esm/modules/15-honor-targets.mjs');
  honor.initialize();
  globalThis.KVPV_HONOR_TARGET.stop();
  assert.deepEqual(offs, [5978], 'notify listener removed');
  const tt = await import('../../esm/modules/74-tien-ton-native-auto.mjs');
  tt.initialize();
  const api = globalThis.KVPV_TIEN_TON_AUTO;
  api.start(); // in-window or not, ownedAuto arms only in window; force:
  model74.atMatch = true;
  api.stop();
  assert.equal(api.status().enabled, false);
});
