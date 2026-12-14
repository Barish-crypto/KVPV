/* Singularity red-dot learner: observe -> outcome -> trust/proposals.
 * Learner never sends RPC; unknown ids only accumulate evidence. */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const ACTOR = '12345';
let now = Date.UTC(2026, 11, 14, 3, 0, 0);
Date.now = () => now;
const advance = ms => { now += ms; };
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = ACTOR;
globalThis.__KVPV_UNIVERSAL_HALTED = false;
let timers = [], seq = 0;
globalThis.setInterval = (fn, ms) => { timers.push({ fn, ms }); return timers.length; };
globalThis.clearInterval = () => {};
globalThis.setTimeout = (fn, ms) => { timers.push({ fn, ms }); return timers.length; };
globalThis.clearTimeout = () => {};
globalThis.KVPV = { core: { scene: { status: () => ({ owner: null }) } } };
globalThis.KVPV_CONFIRM_POPUPS = { beforeTask: () => false };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
globalThis.KVPV_DAILY = { config: {}, quickState: () => ({ running: true, job: 'rảnh' }),
  redDotTick: () => ({}), tuVuotCanRun: () => true, tuVuotProgressTick: () => {}, tuVuotIdle: () => true };
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };

test('learner promotes proven handler, ranks unknown, never sends for unknown', async () => {
  const reds = new Set([250, 9999]); // 250 verified handler, 9999 unknown
  const rp = { _Uu: new Map([...reds].map(id => [id, 1])), getRpKeyState: id => reds.has(id) };
  const sent = [];
  globalThis._Ba = { _rJ: { _O$: { ins: { actorId: ACTOR, isDead: false } } },
    _$a: { SceneUtil: { isCommonScene: true, curScene: 1 }, _yo: { ins: { isInMission: false } } },
    _Co: { _Mo: { ins: { auto: false } } }, _Xo: { _Ko: { instance: rp } } };
  globalThis._v = { ins: { send: (op, args) => sent.push([op, args]) } };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/01-red-dot-module.mjs')).href + '?v=' + (++seq));
  mod.initialize();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  // 6 episodes: handler dot lights then clears; unknown stays lit.
  for (let i = 0; i < 6; i++) {
    reds.add(250); rp._Uu = new Map([...reds].map(id => [id, 1]));
    advance(11000); api.sync();
    reds.delete(250); rp._Uu = new Map([...reds].map(id => [id, 1]));
    advance(11000); api.sync();
  }
  const learner = globalThis.KVPV_RED_DOT_LEARNER;
  const snap = learner.status();
  assert.ok(snap.trusted.some(r => r.id === 250), '250 promoted to trusted');
  assert.ok(snap.proposals.some(p => p.id === 9999 && p.class === 'unknown'), 'unknown ranked in proposals');
  assert.ok(snap.proposals.find(p => p.id === 9999).coLit.some(c => c.id === 250), 'co-lit evidence recorded');
  assert.ok(sent.every(([op]) => op === 'T0Jm'), 'only verified handler RPC sent, learner sent nothing');
  assert.ok(api.status().learner.tracked >= 2, 'learner exposed in status');
  assert.match(learner.exportReport(), /9999/, 'exportable report');
  api.stop();
});

test('learner demotes stuck handler after repeated timeouts', async () => {
  store.clear();
  const reds = new Set([853]);
  const rp = { _Uu: new Map([[853, 1]]), getRpKeyState: id => reds.has(id) };
  globalThis._Ba._Xo = { _Ko: { instance: rp } };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/01-red-dot-module.mjs')).href + '?v=' + (++seq));
  mod.initialize();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();
  for (let i = 0; i < 6; i++) { advance(31 * 60000); api.sync(); }
  const snap = globalThis.KVPV_RED_DOT_LEARNER.status();
  assert.ok(snap.distrusted.some(r => r.id === 853), '853 demoted to distrusted');
  api.stop();
});
