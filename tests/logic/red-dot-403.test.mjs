/* Offline: 403-triage free-claim handlers + catalog-only ids (2026-12-14).
 * Client-verified no-arg claims send one narrow opcode only while their rp
 * is lit and ACK when it clears; triaged KNB/uncertain ids are catalog-only
 * and never dispatched. See RED_DOT_403_TRIAGE.md.
 *   node --test tests/logic/red-dot-403.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const ACTOR = '12345';
let now = Date.UTC(2026, 11, 14, 3, 0, 0); // 10:00 VN
Date.now = () => now;
const advance = ms => { now += ms; };
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = ACTOR;
globalThis.__KVPV_UNIVERSAL_HALTED = false;
let timers = [], seq = 0;
globalThis.setInterval = (fn, ms) => { timers.push({ fn, ms }); return timers.length; };
globalThis.clearInterval = () => {};
globalThis.setTimeout = (fn, ms) => { timers.push({ fn, ms, timeout: true }); return timers.length; };
globalThis.clearTimeout = () => {};
globalThis.KVPV = { core: { scene: { status: () => ({ owner: null }) } } };
globalThis.KVPV_CONFIRM_POPUPS = { beforeTask: () => false };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
globalThis.KVPV_DAILY = {
  config: {},
  quickState: () => ({ running: true, job: 'rảnh' }),
  redDotTick: () => ({}),
  tuVuotCanRun: () => true, tuVuotProgressTick: () => {}, tuVuotIdle: () => true,
};
const baseBa = () => ({
  _rJ: { _O$: { ins: { actorId: ACTOR, isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1 }, _yo: { ins: { isInMission: false } } },
  _Co: { _Mo: { ins: { auto: false } } },
});

test('403 triage: verified free claims send once, catalog-only never dispatch', async () => {
  // 250 camp award + 853 merge reward are implemented; 134 shares the
  // canGetAward flag with 133 (catalog-only), 184 is KNB direct-buy,
  // 251 needs a cfgId arg (catalog-only this round).
  const reds = new Set([250, 853, 134, 184, 251]);
  const rp = { _Uu: new Map([...reds].map(id => [id, 1])), getRpKeyState: id => reds.has(id) };
  const sent = [];
  globalThis._Ba = { ...baseBa(), _Xo: { _Ko: { instance: rp } } };
  globalThis._v = { ins: { send: (opcode, args) => { sent.push([opcode, args]); } } };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/01-red-dot-module.mjs')).href + '?v=' + (++seq));
  timers = [];
  mod.initialize();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();

  assert.deepEqual(sent.sort(), [['T0Jm', null], ['Tnfk', null]],
    'only the two verified no-arg claims sent, no args, nothing for catalog-only ids');

  const catalog = globalThis.KVPV_RED_DOT.catalog();
  const byId = new Map(catalog.map(entry => [entry.id, entry]));
  for (const id of [134, 184, 251]) {
    assert.ok(byId.has(id), `catalog explains leftover red ${id}`);
    assert.equal(byId.get(id).automatic, false, `${id} never auto-dispatched`);
    assert.match(byId.get(id).route, /catalog-only/);
  }
  assert.equal(byId.get(250).automatic, true);
  assert.equal(byId.get(853).automatic, true);

  // No resend while pending; rp clearing is the ACK.
  advance(10000); api.sync();
  assert.equal(sent.length, 2, 'pending claims are not resent');
  reds.delete(250); reds.delete(853);
  rp._Uu = new Map([...reds].map(id => [id, 1]));
  advance(10000); api.sync();
  assert.equal(sent.length, 2, 'ACKed claims stay done');
  assert.ok(api.status().confirmed >= 2, 'rp-clear ACK confirmed both claims');
  api.stop();
});
