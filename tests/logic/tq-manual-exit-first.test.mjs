/* Thien Quan manual entry from boss/instance map (Abigail live
 * 2026-12-26 07:07-07:08 VN): overlay 3/3 Tu Vuot, click twice, no scene
 * change on Vua Server boss map; Linh Lung overlay entered its tower
 * from the same map. Root: 11 pressed native challenge() straight from
 * a mission/instance scene, which the client refuses silently
 * ("Trong pho ban khong the doi sang pho ban khac"); 03 tuVuotIdle only
 * presses from common+not-mission and Linh Lung uses rqEtScene.
 * Manual force must exit-first to common, then press, bounded.
 *   node --test tests/logic/tq-manual-exit-first.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
globalThis.window = globalThis;
let seq = 0;
const loadMod = async name => import(pathToFileURL(
  path.join(ROOT, 'esm/modules/' + name)).href + '?tqexit=' + (++seq));

async function loadCtl({ scope, mission, common, exitImpl }) {
  globalThis.__KVPV_TQ_AUTO_VUOT_SETTLE_MS = 0;
  delete globalThis.__KVPV_USER_UI_UNTIL;
  const order = [];
  const model = { curLv: 100, curWare: 3, auto: false };
  const scene = { monsters: [{}], isInMission: mission };
  const util = { isCommonScene: common };
  globalThis._Ba = {
    _Co: { _Mo: { ins: model },
           _Dit: { ins: { challenge() { order.push('challenge'); } } } },
    _rJ: { _O$: { ins: { actorId: '1', isDead: false, target: {} } } },
    _$a: { _yo: { ins: scene }, SceneUtil: util },
  };
  globalThis._C = { _Mn: { _Cn: { currentID: scope.current } } };
  globalThis._ft = { _h$: { ins: { getCfgByLv: () => [2011, 0, 3] } } };
  globalThis.KVPV_FAR_SCOPE = { status: () => scope };
  globalThis.KVPV_TQ_SCOPE = { status: () =>
    ({ stageBossMatches: scope.proof === 'stage_boss' }) };
  globalThis.KVPV_DAILY = { tuVuotCanRun: () => true, tuVuotStart: () => {},
    tuVuotStatus: () => ({ inStage: false }) };
  globalThis.KVPV_DESKTOP_CONTROL = { status: () => ({ stageAuto: null }) };
  globalThis.KVPV_SKILL_PACKAGE = { applyToScope: () => ({ applied: true }) };
  globalThis.KVPV_MODE = { armTianQuan() {}, stop() {},
    status: () => ({ mode: 'ON' }) };
  let tickCb = null;
  globalThis.KVPV_V1 = { timers: { setInterval: cb => { tickCb = cb; return 1; },
    clearInterval: () => {} } };
  globalThis.KVPV_CONTEXT_BRAIN = { farRingGate: () =>
    ({ allow: true, decision: 'clear', reason: 'tu_vuot_stack_ready', blocking: [] }) };
  globalThis.KVPV = { core: { scene: { reason: () => null,
    acquire: () => true, release() {} } } };
  globalThis.KVPV_STAGE_AUTO = { request: (m, owner, on) =>
    { model.auto = on; return { ok: true }; } };
  globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
  globalThis.KVPV_ENTRY_POLICY = { manual: false };
  globalThis.KVPV_SCENE_ENTRY_GUARD = { exit: reason => {
    order.push('exit:' + reason);
    return exitImpl({ scene, util });
  } };
  const mod = await loadMod('11-auto-tianquan.mjs');
  mod.initialize();
  return { ctl: globalThis.KVPV_TQ_AUTO_CONTROL, order,
    tick: () => tickCb && tickCb() };
}

test('manual 3/3 from boss instance: exit-first, then press in same window', async () => {
  const { ctl, order, tick } = await loadCtl({
    scope: { kind: 'THIEN_QUAN', inside: true, current: 2998, proof: null },
    mission: true, common: false,
    exitImpl: ({ scene, util }) => {
      scene.isInMission = false; util.isCommonScene = true;
      return { ok: true, reason: 'requested' };
    },
  });
  ctl.start({ manual: true });
  assert.deepEqual(order, ['exit:tq_manual_force_exit_first'],
    'exit sent, no challenge press from inside the instance');
  assert.match(ctl.status().reason, /manual_tq_exit_first_sent/);
  tick();
  assert.deepEqual(order, ['exit:tq_manual_force_exit_first', 'challenge'],
    'press follows exit in the same manualForce window');
  assert.match(ctl.status().reason, /manual_tq_force_entry_press_sent/);
  assert.equal(ctl.status().manualForce.attempts, 1);
  assert.equal(ctl.status().manualForce.exitFirst.count, 1);
});

test('silent entry reject: retry bounded to 3 presses, then give up loudly', async () => {
  const realNow = Date.now;
  let now = realNow();
  Date.now = () => now;
  try {
    const { ctl, order, tick } = await loadCtl({
      scope: { kind: 'COMMON', inside: false, current: 1001, proof: null },
      mission: false, common: true,
      exitImpl: () => ({ ok: true, reason: 'requested' }),
    });
    ctl.start({ manual: true });
    assert.deepEqual(order, ['challenge'], 'common scene presses directly');
    for (let i = 0; i < 3; i++) { now += 31000; tick(); }
    assert.equal(order.filter(x => x === 'challenge').length, 3,
      'exactly 3 forced presses');
    assert.equal(ctl.status().manualForce.attempts, 3);
    assert.equal(ctl.status().manualForce.active, false, 'window closed');
    assert.match(ctl.status().manualForce.giveUpReason, /entry_rejected_give_up/);
    now += 31000; tick();
    assert.equal(order.filter(x => x === 'challenge').length, 3,
      'no press after give-up');
  } finally { Date.now = realNow; }
});

test('exit denied: bounded 3 exits, no press, give up with reason', async () => {
  const realNow = Date.now;
  let now = realNow();
  Date.now = () => now;
  try {
    const { ctl, order, tick } = await loadCtl({
      scope: { kind: 'THIEN_QUAN', inside: true, current: 2998, proof: null },
      mission: true, common: false,
      exitImpl: () => ({ ok: false, reason: 'native_denied' }),
    });
    ctl.start({ manual: true });
    assert.match(ctl.status().reason, /manual_tq_exit_first_denied:native_denied/);
    for (let i = 0; i < 4; i++) { now += 4000; tick(); }
    assert.equal(order.filter(x => x.startsWith('exit:')).length, 3);
    assert.equal(order.filter(x => x === 'challenge').length, 0,
      'never presses challenge from inside the instance');
    assert.equal(ctl.status().manualForce.active, false);
    assert.match(ctl.status().manualForce.giveUpReason, /manual_tq_exit_first_timeout_give_up/);
  } finally { Date.now = realNow; }
});

test('verified inside real TQ: no exit, no press', async () => {
  const { ctl, order, tick } = await loadCtl({
    scope: { kind: 'THIEN_QUAN', inside: true, current: 2996, proof: 'stage_boss' },
    mission: true, common: false,
    exitImpl: () => ({ ok: true, reason: 'requested' }),
  });
  ctl.start({ manual: true });
  tick();
  assert.deepEqual(order, []);
  assert.equal(ctl.status().manualForce.active, false);
});
