/* Parallel actions (Abigail, 2026-12-16): start() actually enables the
 * queue, background claims dispatch beside PvE combat, timed-event holds
 * preempt new dispatch, and appearance-auto (seven no-touch systems) is
 * never captured or dispatched.
 *   node --test tests/logic/parallel-actions.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor-1';
globalThis._Ba = {_rJ: {_O$: {ins: {actorId: 'actor-1'}}}, _$a: {SceneUtil: {isCommonScene: false}, _yo: {ins: {isInMission: true}}}};
let eventHold = {mode: 'auto', key: 'tien_ton'};
globalThis.KVPV_EVENT_PRIORITY = {hold: () => eventHold};
globalThis.KVPV_DAILY = {quickState: () => ({running: true, step: 'fighting', job: 'boss'})};
globalThis.KVPV_RED_DOT = {activeIds: () => []};
globalThis.KVPV_CONFIRM_POPUPS = {beforeTask: () => false};
globalThis.KVPV_V1 = {timers: {setInterval: () => 1, clearInterval: () => {}}};
const registered = [];
globalThis.KVPV_V8 = {
  config: {},
  register: d => { registered.push(d.id); },
  toggle: () => {},
  provide: () => null,
  report: () => ({plugins: []}),
};
globalThis.KVPV_UPGRADES = {busy: () => false, config: {}, run: () => {}};
delete globalThis.KVPV_PARALLEL_ACTIONS;
const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/01-parallel-actions.mjs')).href + '?parallel=1');
mod.initialize();
const pa = globalThis.KVPV_PARALLEL_ACTIONS;

test('start enables, event hold preempts dispatch, claim runs beside combat, no-touch never dispatched', () => {
  let claimSent = 0, appearanceSent = 0;
  globalThis.KVPV_V8.register({id: 'free_claim', kind: 'claim', spend: 'none', verified: true, enabled: true,
    background: true, directDuringPve: true,
    probe: () => ({ready: true, signature: 's1'}), run: () => { claimSent++; }});
  globalThis.KVPV_V8.register({id: 'appearance_auto_weapon', kind: 'work', spend: 'materials', verified: true, enabled: true,
    background: true, directDuringPve: true,
    probe: () => ({ready: true, signature: 's2'}), run: () => { appearanceSent++; }});

  assert.equal(pa.start(), true);
  assert.equal(pa.status().enabled, true);
  assert.match(pa.status().reason, /^event_priority_auto_tien_ton$/);
  assert.equal(claimSent, 0, 'timed hold preempts parallel dispatch');

  eventHold = null;
  pa.sync();
  assert.equal(claimSent, 1, 'background claim dispatches beside PvE combat');
  assert.equal(appearanceSent, 0, 'seven no-touch systems never dispatch via parallel');
  assert.equal(pa.status().reason, 'independent_functions');
  pa.stop();
  assert.equal(pa.status().enabled, false);
});
