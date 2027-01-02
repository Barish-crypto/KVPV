/* 20-daily-trial start(): when the red-dot module already owned
 * progression it cleared its timer and relied on sync(), but no module
 * calls KVPV_DAILY_TRIAL.sync() — a restart while red-dot was on killed
 * the trial loop for the session.
 *   node --test tests/logic/red-dot-satellite-trial.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor-1';
let intervals = 0;
globalThis._Ba = {_rJ: {_O$: {ins: {actorId: 'actor-1', isDead: false}}}};
globalThis._Sa = {notify: {on: () => {}, off: () => {}}, svrTime: 1000};
globalThis.KVPV_ENTRY_POLICY = {manual: true};
globalThis.KVPV_RED_DOT_MODULE = {ownsProgression: () => true};
globalThis.KVPV_V1 = {timers: {setInterval: () => { intervals++; return intervals; },
  clearInterval: () => {}, setTimeout: () => 1, clearTimeout: () => {}}};
delete globalThis.KVPV_DAILY_TRIAL;

const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/20-daily-trial.mjs')).href + '?sat20');
mod.initialize();

test('daily trial keeps its timer when red-dot owns progression', () => {
  assert.ok(intervals >= 1, 'timer registered despite centrallyManaged()');
  globalThis.KVPV_DAILY_TRIAL.stop();
});
