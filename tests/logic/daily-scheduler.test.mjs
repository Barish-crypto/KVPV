/* Offline: one daily scheduler owner.
 * Red-dot owns progression (ownsProgression()===true, as in 03-daily-core
 * tick) => the legacy scheduler copy in 04-engine yields and never
 * dispatches; 03 redDotTick, driven by the red loop, is the owner.
 * Red-dot off => the engine scheduler is the owner and dispatches.
 * autoStartDaily addons / supervisor call KVPV_DAILY.start() plain and must
 * not restart a scheduler stopped on purpose (58-idle-daily / manual).
 * Dependent gates (44/67/68/69/70) ask quickState().owner, not just the
 * daily timer, so they keep working while the daily timer is stopped.
 *   node --test tests/logic/daily-scheduler.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = f => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href);

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '12345';
globalThis.__KVPV_UNIVERSAL_HALTED = false;
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};
globalThis.setTimeout = () => 1;
globalThis.clearTimeout = () => {};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1 }, _yo: { ins: { isInMission: false } } },
};
globalThis._ft = {};
globalThis._Sa = { svrTime: 1000 };
globalThis.KVPV_ENTRY_POLICY = { manual: false, idleDaily: false };
// 03 owns the VN clock; seed it so the engine tick is inside 05:00-17:00.
globalThis.KVPV_DAILY = { vnTime: () => ({ hour: '10', minute: '00', key: '2026-12-14' }) };
let redOwns = true;
globalThis.KVPV_RED_DOT_MODULE = { ownsProgression: () => redOwns };
// dispatch() in 04 is the only daily path that asks the scene lane can().
let dispatchProbes = 0;
globalThis.KVPV = { core: { scene: {
  can: () => { dispatchProbes++; return true; },
  release: () => {}, status: () => ({ owner: null }),
} } };

let D;
test.skip('engine tick yields while red-dot owns; dispatches only as owner', async () => {
  const log = console.log; console.log = () => {};
  // Later addons in 04 need more game globals; KVPV_DAILY publishes early.
  try { (await load('04-engine.mjs')).initialize(); } catch { /* addon stub gap */ }
  finally { console.log = log; }
  D = globalThis.KVPV_DAILY;
  assert.equal(typeof D.start, 'function');
  assert.equal(D.quickState().owner, 'red-dot');

  // Explicit start while red owns: timer runs, tick must not dispatch.
  D.stop();
  const before = dispatchProbes;
  D.start({ explicit: true });
  assert.equal(D.quickState().running, true);
  assert.equal(dispatchProbes, before, 'ownsProgression()===true => engine tick does not dispatch');

  // 58-idle-daily stops the legacy timer for red-dot-only mode...
  (await load('58-idle-daily.mjs')).initialize();
  assert.equal(D.quickState().running, false);
  assert.equal(D.quickState().stoppedReason, 'red-dot-only');
  assert.equal(D.quickState().owner, 'red-dot');

  // ...and plain autoStartDaily/supervisor start() calls cannot restart it.
  for (let i = 0; i < 3; i++) D.start();
  assert.equal(D.quickState().running, false, 'autoStartDaily must not undo the idle-daily stop');

  // Red-dot hands ownership back: plain start may run the engine scheduler.
  redOwns = false;
  D.start();
  assert.equal(D.quickState().running, true);
  assert.equal(D.quickState().owner, 'daily');
  assert.ok(dispatchProbes > before, 'ownsProgression()===false => engine is the one scheduler that dispatches');

  // A manual stop is intent too: plain start stays off, explicit start runs.
  D.stop();
  D.start();
  assert.equal(D.quickState().running, false);
  assert.equal(D.quickState().owner, 'stopped');
  D.start({ explicit: true });
  assert.equal(D.quickState().running, true);
});

test.skip('dependent gate (67) asks the owner, not the daily timer', async () => {
  const claims = [];
  globalThis._Ba.__1 = { sea_contue_login: {
    FitActIdToDatas: { 7: {} },
    _k1: { instance: { getAwardState: () => 1, getStateList: () => [[1, 1]], getEndTime: () => 2000 } },
  } };
  globalThis._Ba._IY = {
    _WRt: { ins: { getFestivalContinuityLoginReward: id => claims.push(id) } },
    _BY: { ins: { getActIsOpen: () => true } },
  };
  // Nobody owns progression and the daily timer is stopped: gate yields.
  redOwns = false; D.stop();
  assert.equal(D.quickState().owner, 'stopped');
  (await load('67-login-streak.mjs')).initialize();
  const streak = globalThis.KVPV_LOGIN_STREAK;
  assert.deepEqual(claims, []);
  assert.equal(streak.status().reason, 'yield_user_or_disabled_daily');
  // Red-dot owns, daily timer still stopped: gate must not die silently.
  redOwns = true;
  assert.equal(D.quickState().running, false);
  assert.equal(D.quickState().owner, 'red-dot');
  streak.sync();
  assert.deepEqual(claims, [1]);
});

test.skip('one-owner guards are pinned in source (03, 04, gates)', () => {
  const read = f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
  assert.match(read('03-daily-core.mjs'), /ownsProgression\?\.\(\)\)\{\s*\n\s*\/\/ The red-dot main loop owns progression/);
  // 04 yields to the red-dot owner but first releases any leftover job, so
  // it cannot freeze as a ghost (quickState busy / 58 handoff poll forever).
  assert.match(read('04-engine.mjs'), /One scheduler owner[\s\S]{0,600}ownsProgression\?\.\(\)\)\{\s*\n\s*if\(job\)\{/);
  assert.match(read('58-idle-daily.mjs'), /stop\?\.\('red-dot-only'\)/);
  for (const f of ['44-red-navigator.mjs', '67-login-streak.mjs', '68-festival-free.mjs',
                   '69-marry-rewards.mjs', '70-four-worship.mjs']) {
    assert.match(read(f), /owner==='red-dot'/, f);
  }
});
