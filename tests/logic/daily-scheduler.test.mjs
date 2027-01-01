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
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval: () => {}, setTimeout: () => 1, clearTimeout: () => {} } };

let D;
test('03 là scheduler duy nhất: red-dot sở hữu thì owner=red-dot, timer 03 không tự chạy', async () => {
  const log = console.log; console.log = () => {};
  try { (await load('03-daily-core.mjs')).initialize(); }
  finally { console.log = log; }
  D = globalThis.KVPV_DAILY;
  assert.equal(typeof D.start, 'function');
  assert.equal(typeof D.quickState, 'function');
  assert.equal(D.quickState().owner, 'red-dot');
  assert.equal(D.quickState().running, false, '03 không tự mở timer; vòng chấm đỏ gọi redDotTick');

  D.stop();
  assert.equal(D.quickState().owner, 'red-dot');
  assert.equal(D.quickState().running, false);

  // 58-idle-daily dừng timer legacy (đã null) và giữ owner red-dot.
  (await load('58-idle-daily.mjs')).initialize();
  assert.equal(D.quickState().running, false);
  assert.equal(D.quickState().owner, 'red-dot');

  // Red-dot tắt: không còn ai lái -> owner stopped, vẫn không có timer riêng.
  redOwns = false;
  assert.equal(D.quickState().owner, 'stopped');
  assert.equal(D.quickState().running, false);
  assert.equal(dispatchProbes, 0, '03 không tự dispatch khi không có vòng chấm đỏ');
});

test('dependent gate (67) asks the owner, not the daily timer', async () => {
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

test('one-owner guards are pinned in source (03, 04, gates)', () => {
  const read = f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
  assert.match(read('03-daily-core.mjs'), /ownsProgression\?\.\(\)\)\{\s*\n\s*\/\/ The red-dot main loop owns progression/);
  // 04-engine (legacy scheduler copy) removed entirely.
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/04-engine.mjs')), false, '04-engine removed');
  assert.ok(!fs.readFileSync(path.join(ROOT, 'esm/manifest.json'), 'utf8').includes('04-engine'),
    '04-engine not in manifest');
  assert.match(read('58-idle-daily.mjs'), /stop\?\.\('red-dot-only'\)/);
  for (const f of ['44-red-navigator.mjs', '67-login-streak.mjs', '68-festival-free.mjs',
                   '69-marry-rewards.mjs', '70-four-worship.mjs']) {
    assert.match(read(f), /owner==='red-dot'/, f);
  }
});
