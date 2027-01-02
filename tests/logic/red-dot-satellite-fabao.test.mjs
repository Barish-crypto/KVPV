/* 34-fabao-treasure: sync() gated panel opening on red dot 261, but 261 is
 * the free daily draw owned by 01-red-dot-module. Once the core claimed it
 * the dot cleared and key draws / warehouse withdrawal could never open
 * their panel again. Free draws must stay core-only; key/withdraw work
 * must not wait for 261.
 *   node --test tests/logic/red-dot-satellite-fabao.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor-1';
let free = false, sent = 0;
const opened = new Set();
const panels = {113: {_Qh: 4, parent: {}, visible: true}};
globalThis._Ba = {
  _rJ: {_O$: {ins: {actorId: 'actor-1', isDead: false}}},
  _$a: {SceneUtil: {isCommonScene: true}, _yo: {ins: {isInMission: false}}},
  _ze: {_Ve: {ins: {isFirst: () => free, isFcOpenByType: () => true, xbRep: null,
    c_sendXunBao: () => { sent++; }}}},
  _Ic: {_aQ: {ins: {getItemCountById: () => 5, getItemsByBagType: () => []}}},
  _Xo: {_Ko: {instance: {getRpKeyState: () => false}}},
};
globalThis._ft = {
  _oZ: {ins: {getItemConditionByGrad: () => [777, 2]}},
  _Y4n: {ins: {isOpened: id => opened.has(id), open: id => opened.add(id),
    close: id => opened.delete(id), getPanelById: id => panels[id] ?? null}},
};
globalThis.KVPV = {core: {scene: {status: () => ({owner: null}), statusLite: () => ({owner: null})}}};
globalThis.KVPV_DAILY = {quickState: () => ({running: false, owner: 'red-dot', job: 'rảnh', step: 'idle'})};
globalThis.KVPV_PROGRESS_PLANNER = {inspect: () => ({goal: {}, remaining: 1, selected: false})};
globalThis.KVPV_RED_DOT = {isActive: () => false};
globalThis.KVPV_CONFIRM_POPUPS = {beforeTask: () => false};
globalThis.KVPV_FREE_TREASURE = {busy: () => false};
globalThis.KVPV_FESTIVAL_FREE = {busy: () => false};
globalThis.KVPV_FABAO_FAST = {inspect: () => []};
globalThis.KVPV_V8 = {register: () => {}, toggle: () => {}};
globalThis.KVPV_V1 = {timers: {setInterval: () => 1, clearInterval: () => {}}};
delete globalThis.KVPV_FABAO_TREASURE;

const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/34-fabao-treasure.mjs')).href + '?sat=1');
mod.initialize();
const api = globalThis.KVPV_FABAO_TREASURE;

test('key draw opens panel without red 261; free draw stays with red-dot core', () => {
  assert.equal(opened.has(113), true, 'panel opens for key draw after free dot cleared');
  const probe = api._probe();
  assert.equal(probe.ready, true);
  assert.equal(probe.kind, 'draw');
  assert.equal(probe.free, false);

  free = true;
  opened.clear();
  assert.equal(api._probe().ready, false, 'free draw is not dispatched by 34 (core owns 261)');
  api.sync();
  assert.equal(opened.has(113), false, 'sync does not open panel for the core-owned free draw');
  assert.equal(sent, 0);
  api.stop();
});
