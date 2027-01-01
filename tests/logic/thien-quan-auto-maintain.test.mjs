/* Thiên Quan tự vượt deadlocks (Abigail, 2026-12-16): both accounts stopped
 * auto-clearing after update. Client truth: native auto setter only
 * challenges when written at curWare === cfg[2]. The live-wave branch never
 * re-armed/re-wrote the flag, other modules cleared it mid-wave, the 62
 * resume stop locked Tự Vượt in sessionStorage, and complete+empty clearing
 * killed the next-stage trigger.
 *   node --test tests/logic/thien-quan-auto-maintain.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

globalThis.window = globalThis;
globalThis.__KVPV_TQ_AUTO_VUOT_SETTLE_MS = 0;

let challenges = 0;
const model = { curLv: 100, curWare: 1, _auto: false,
  get auto() { return this._auto; },
  set auto(v) { this._auto = v; if (v && this.curWare === 3) challenges++; } };
let monsters = [{}];
let dailyLocked = true;
let timerCb = null;

globalThis._Ba = {
  _Co: { _Mo: { ins: model }, _Dit: { ins: { challenge() { challenges++; } } } },
  _rJ: { _O$: { ins: { actorId: '1', isDead: false, target: {} } } },
  _$a: { _yo: { ins: { get monsters() { return monsters; }, isInMission: false } },
         SceneUtil: { isCommonScene: false } },
};
globalThis._ft = { _h$: { ins: { getCfgByLv: () => [2011, 0, 3] } } };
globalThis.KVPV_FAR_SCOPE = { status: () => ({ kind: 'THIEN_QUAN', inside: true, current: 2996 }) };
globalThis.KVPV_TQ_SCOPE = { status: () => ({ stageBossMatches: true }) };
globalThis.KVPV_DAILY = {
  tuVuotCanRun: () => !dailyLocked,
  tuVuotStart: () => { dailyLocked = false; },
  tuVuotStatus: () => ({ inStage: true, locked: true }),
};
globalThis.KVPV_DESKTOP_CONTROL = { status: () => ({ stageAuto: null }) };
globalThis.KVPV_SKILL_PACKAGE = { applyToScope: () => ({ applied: true }) };
globalThis.KVPV_MODE = { armTianQuan() {}, stop() {}, status: () => ({ mode: 'ON' }) };
globalThis.KVPV_V1 = { timers: {
  setInterval: cb => { timerCb = cb; return 1; },
  clearInterval: () => {},
} };
globalThis.KVPV_CONTEXT_BRAIN = { farRingGate: () => ({ allow: true, decision: 'clear', reason: 'quest_first_clear', blocking: [] }) };
globalThis.KVPV = { core: { scene: { reason: () => null, acquire: () => true, release() {} } } };

// Bundle order: 02-scene owns and publishes the single stage.auto gate.
const scene = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?tqmaintain=1');
globalThis.KVPV_STAGE_AUTO = scene.createStageAutoGate();
const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/11-auto-tianquan.mjs')).href + '?tqmaintain=1');
mod.initialize();
const ctl = globalThis.KVPV_TQ_AUTO_CONTROL;

test('live wave: locked Tự Vượt self-heals and auto re-arms below final wave', () => {
  ctl.start(); // tick: wave 1/3, alive, isInMission false, daily locked
  assert.equal(dailyLocked, false, 'module ON heals stale tuVuot lock');
  assert.equal(model.auto, true, 'auto re-armed in live wave');
  assert.equal(challenges, 0, 'no challenge below cfg[2]');
  assert.equal(ctl.status().reason, 'stage_auto_maintained_wave', 'singularity pre-arms native auto, maintain holds it');
});

test('final wave: flag rewritten exactly once so client setter challenges', () => {
  model.curWare = 3; // auto already true from wave 1: setter would not fire
  timerCb();
  assert.equal(challenges, 1, 'rewrite false->true at equality fires _Eit');
  assert.equal(ctl.status().maintain.rewrites, 1);
  timerCb();
  assert.equal(challenges, 1, 'no repeat rewrite for same level|wave');
});

test('complete+empty: auto held through grace for next-stage setter', () => {
  monsters = [];
  timerCb();
  assert.equal(model.auto, true, 'trigger not cleared immediately');
  assert.equal(ctl.status().reason, 'waiting_stage_complete_settle');
});

test('source pins: profile/observe/night gates cannot re-lock Thiên Quan', () => {
  const desktop = read('esm/modules/72-desktop-control.mjs');
  assert.match(desktop, /stageAuto!==false/, 'absent stageAuto means allowed');
  const resume = read('esm/modules/62-resume-stage.mjs');
  assert.doesNotMatch(resume, /tuVuotStop/, '62 stop must not lock Tự Vượt');
  const daily = read('esm/modules/03-daily-core.mjs');
  assert.match(daily, /if\(inFarRing\(\)\)return;/, '03 observe exempts far ring');
  // 04-engine was deleted outright; tvDisable (night pause/Tự Vượt)
  // must stay single-source in 03.
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/04-engine.mjs')), false,
    '04-engine.mjs is absent');
  assert.ok(!read('esm/manifest.json').includes('04-engine'),
    '04-engine is not in esm/manifest.json');
  const tvOwners = fs.readdirSync(path.join(ROOT, 'esm/modules'))
    .filter(n => n.endsWith('.mjs'))
    .filter(f => read('esm/modules/' + f).includes('function tvDisable('));
  assert.deepEqual(tvOwners, ['03-daily-core.mjs'],
    'chỉ 03 giữ night pause/Tự Vượt');
  const modes = read('esm/modules/09-modes.mjs');
  assert.match(modes, /blindAllowExit/, 'blind/no-cast can exit despite auto');
  const scene = read('esm/modules/02-scene.mjs');
  assert.match(scene, /tqInside/, 'stage maintenance not blocked by HitRun/job inside TQ');
});
