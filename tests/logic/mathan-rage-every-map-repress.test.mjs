/* Offline: ma thần nộ press (13 Transforming) + summon (79) every map.
 * Regression: form ends with rage still full -> chargedConsumed latch must
 * release; client without callEndTimer -> 79 summon must still fire.
 *   node --test tests/logic/mathan-rage-every-map-repress.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const RealDate = Date;
let nowMs = RealDate.UTC(2026, 11, 14, 8, 0, 0), seq = 0;
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [nowMs])); }
  static now() { return nowMs; }
}
globalThis.window = globalThis;
globalThis.__KVPV_UNIVERSAL_HALTED = false;
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};
const load = async f => {
  const mod = await import(pathToFileURL(path.join(ROOT, f)).href + '?v=' + (++seq));
  mod.initialize();
};

test('13: rage still full after form ends -> presses again (no latch)', async () => {
  globalThis.Date = FakeDate;
  globalThis.__KVPV_OWN_ACTOR_ID = '11111';
  globalThis.KVPV_TRANSFORM10 = undefined;
  globalThis.KVPV_ENTRY_POLICY = { manual: false };
  let presses = 0;
  const m = { curShowId: 0, curStrength: 100, curFightShowId: 5,
    sendTrans: false, isTransforming: () => false,
    huanhuaList: () => ({ 5: {} }), getTransformingSkills: () => ({ skills: [], comSkills: [] }) };
  globalThis._Ba = { _rJ: { _O$: { ins: { actorId: '11111', isDead: false } } },
    _s3: { _ZJ: { ins: m }, _Kyt: { ins: { Transforming: () => { presses++; m.sendTrans = true; } } } } };
  globalThis._ft = { _gY: { ins: { getCfgById: () => [0, 0, [100]] } } };
  let cb = null;
  globalThis.setInterval = fn => { cb = fn; return 1; };
  await load('esm/modules/13-transform-skills.mjs');
  assert.equal(typeof cb, 'function');
  cb(); assert.equal(presses, 1, 'first press at full rage');
  m.curShowId = 5; nowMs += 1000; cb(); // form active, confirmed
  assert.equal(presses, 1);
  m.curShowId = 0; m.sendTrans = false; // form ends, rage refilled to full
  nowMs += 4000; cb();
  assert.equal(presses, 2, 're-press after form end with full rage');
  globalThis.KVPV_TRANSFORM10.stop();
  globalThis.Date = RealDate;
});

test('79: summon fires when client does not expose callEndTimer', async () => {
  globalThis.Date = RealDate;
  globalThis.__KVPV_OWN_ACTOR_ID = '11111';
  globalThis.KVPV_MATHAN_RAGE = undefined;
  globalThis.KVPV_MATHAN_SUMMON = undefined;
  globalThis.KVPV_ENTRY_POLICY = { manual: false };
  let summons = 0, warcraft = 0, ackFn = null;
  globalThis._Ba = { _rJ: { _O$: { ins: { actorId: '11111', isDead: false } } },
    _u3: { _YQ: { ins: { endTimer: Date.now() - 1000, msShowid: 7 } },
           _ern: { ins: { CallBackSpiritEquipShow: () => { summons++; warcraft = 9; ackFn?.(); } } } } };
  globalThis._C = { _Ba: { instance: { getRole: () => ({ property: { get: () => [warcraft] } }) } } };
  globalThis._Sa = { svrTime: Date.now(),
    notify: { on: (e, t, fn) => { ackFn = fn; }, off: () => {} } };
  let cb = null;
  globalThis.setInterval = fn => { cb = fn; return 1; };
  await load('esm/modules/79-mathan-rage.mjs');
  const api = globalThis.KVPV_MATHAN_RAGE;
  assert.ok(api, 'api published');
  await api.sync(); // consecutiveReady confirmation poll
  await api.sync();
  assert.equal(summons, 1, 'summon sent without callEndTimer');
  api.stop();
});
