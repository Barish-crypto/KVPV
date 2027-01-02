/* Satellite red-dot sweep: KVPV_V8/KVPV_UPGRADES have no provider module
 * (05-event-manager documents this), so parallel-actions sat in
 * waiting_core forever and every captured definition was dead. Also
 * context()/idle() required daily timer running + owner!=='red-dot',
 * which is never true in red-dot-only mode (03 quickState: running=!!timer,
 * owner='red-dot' while the red-dot module owns progression).
 *   node --test tests/logic/red-dot-satellite-parallel.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor-1';
let challengeSent = 0;
globalThis._Ba = {
  _rJ: {_O$: {ins: {actorId: 'actor-1', isDead: false}}},
  _$a: {SceneUtil: {isCommonScene: true}, _yo: {ins: {isInMission: false}}},
  _Do: {_Ho: {inst: {getFcIsOpen: () => true}}},
  _qo: {_Ro: {ins: {fight: 1000}}},
  _tjt: {
    _ljt: {ins: {times: [0, 10, 3, 0, 0, true],
      objs: [[11, 0, 0, 100, 5], [12, 0, 0, 90, 6], [13, 0, 0, 80, 7], [0, 0, 0, 0, 4]]}},
    _vjt: {ins: {challengeArena: () => { challengeSent++; }, getArena: () => {}, flushArena: () => {}}},
  },
};
globalThis._C = {_Mn: {_Cn: {currentID: 100}}};
globalThis._Sa = {svrTime: 1000};
globalThis._ft = {_Y4n: {ins: {isOpened: () => false, openByActionId: () => {}}}};
globalThis.KVPV = {core: {scene: {acquire: () => true, release: () => {}, renew: () => {},
  status: () => ({owner: null}), statusLite: () => ({owner: null})}}};
// Red-dot-only mode exactly as 03-daily-core quickState reports it.
globalThis.KVPV_DAILY = {quickState: () => ({running: false, owner: 'red-dot', job: 'rảnh', step: 'idle'})};
globalThis.KVPV_EVENT_PRIORITY = {hold: () => null};
globalThis.KVPV_RED_DOT = {activeIds: () => []};
globalThis.KVPV_RED_DOT_MODULE = {status: () => ({redDots: []}), blocksProgression: () => false, ownsProgression: () => true};
globalThis.KVPV_CONFIRM_POPUPS = {beforeTask: () => false};
globalThis.KVPV_ENTRY_POLICY = {manual: false};
globalThis.KVPV_BOSS_TEAM = {priority: () => false};
globalThis.KVPV_V1 = {timers: {setInterval: () => 1, clearInterval: () => {}}};
delete globalThis.KVPV_V8;
delete globalThis.KVPV_UPGRADES;
delete globalThis.KVPV_PARALLEL_ACTIONS;
delete globalThis.KVPV_REBORN_EXECUTORS;

const parallel = await import(pathToFileURL(path.join(ROOT, 'esm/modules/01-parallel-actions.mjs')).href + '?sat=1');
parallel.initialize();
const pa = globalThis.KVPV_PARALLEL_ACTIONS;

test('parallel publishes fallback queue, dispatches in red-dot-only mode, no-touch stays inert', async () => {
  assert.equal(typeof globalThis.KVPV_V8?.register, 'function', 'fallback KVPV_V8 registry published');
  assert.equal(globalThis.KVPV_UPGRADES, undefined, 'no UPGRADES fallback (would revive 05 legacy IIFEs)');
  let claimSent = 0, appearanceSent = 0;
  globalThis.KVPV_V8.register({id: 'free_claim', kind: 'claim', spend: 'none', verified: true, enabled: true,
    background: false, directDuringPve: false,
    probe: () => ({ready: true, signature: 's1'}), run: () => { claimSent++; }});
  globalThis.KVPV_V8.register({id: 'appearance_auto_weapon_illusion', kind: 'work', spend: 'materials',
    verified: true, enabled: true, background: true, directDuringPve: true,
    probe: () => ({ready: true, signature: 's2'}), run: () => { appearanceSent++; }});
  assert.equal(pa.start(), true);
  assert.equal(pa.status().reason, 'independent_functions');
  assert.equal(claimSent, 1, 'captured claim dispatches while red-dot owns progression');
  assert.equal(appearanceSent, 0, 'seven no-touch systems never dispatch via parallel');
  assert.equal(globalThis.KVPV_V8.provide('work'), null, 'legacy provide stays inert (no second sender)');

  // 38-reborn-executors arena: idle() must accept red-dot ownership.
  const reborn = await import(pathToFileURL(path.join(ROOT, 'esm/modules/38-reborn-executors.mjs')).href + '?sat=1');
  reborn.initialize();
  assert.equal(challengeSent, 1, 'free arena attempt fires in red-dot-only mode');
  pa.sync();
  assert.equal(challengeSent, 1, 'pending latch prevents a duplicate arena send');
  globalThis.KVPV_REBORN_EXECUTORS.stop();
  pa.stop();
});
