/* Scene plan/autoRecover ladder (lane5 r3, full-automation baseline):
 * dry-run decision, no-touch self-exit, quest-first self-exit, stuck rung
 * only on caller-verified no-progress.
 *   node --test tests/logic/scene-auto-recover.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
globalThis.window = globalThis;
const g = globalThis;
delete g.KVPV_BOT_MANAGER;
delete g.__KVPV_SCENE_STATE_V1;
g.__KVPV_OWN_ACTOR_ID = 'me';
let exits = [];
const controller = {
  rqEtScene(...args) { exits.push(args); },
  swpCpy() {}, checkEnterScene: () => true,
};
g._Ba = { _$a: { _yo: { ins: { intoSce: [1001], isInMission: false } },
    SceneUtil: { isCommonScene: true, curScene: 0 } },
  _sst: { _Cht: { inst: controller } },
  _rJ: { _O$: { ins: { actorId: 'me', selectTar() {} } } },
  _Co: { _Mo: { ins: { curLv: 1, auto: false } } } };
g._C = { _Mn: { _Cn: { currentID: 1001 } } };
g._ft = { _Y4n: { ins: { openByActionId() {}, open() {}, isOpened: () => false } },
  _po: { ins: { getCfgById: id => [id, 'Map ' + id, 0, 0, 0, 0, 0, 0] } } };
g._v = { ins: { send() {} } };
g.sessionStorage = { _m: new Map(),
  getItem(k) { return this._m.get(k) ?? null; },
  setItem(k, v) { this._m.set(k, v); } };
const scene = await import(pathToFileURL(
  path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?autorecover=1');
scene.initialize();
const guard = g.KVPV_SCENE_ENTRY_GUARD;
test.after(() => {
  if (g.__KVPV_NO_TOUCH_TIMER != null) clearInterval(g.__KVPV_NO_TOUCH_TIMER);
  delete g.__KVPV_SCENE_STATE_V1;
});

test('plan is dry-run: stay / enter / blocked without sending', () => {
  exits = [];
  assert.equal(guard.plan().action, 'stay');
  assert.equal(guard.plan(1002).action, 'enter');
  assert.equal(guard.plan(2301).action, 'blocked', 'no-touch target blocked in plan');
  assert.deepEqual(exits, [], 'plan sends nothing');
});

test('autoRecover self-exits a no-touch map', () => {
  exits = [];
  g._C._Mn._Cn.currentID = 2301;
  g._Ba._$a._yo.ins = { intoSce: [2301], isInMission: true };
  g._Ba._$a.SceneUtil.isCommonScene = false;
  assert.equal(guard.plan().action, 'exit_no_touch');
  const r = guard.autoRecover();
  assert.equal(r.ok, true);
  assert.deepEqual(exits, [[0, 1]], 'exit sent without human');
});

test('autoRecover self-exits far ring when quest-first blocks', () => {
  exits = [];
  g._C._Mn._Cn.currentID = 2999;
  g._Ba._$a._yo.ins = { intoSce: [2999], isInMission: true };
  g.KVPV_FAR_SCOPE = { status: () =>
    ({ kind: 'THIEN_QUAN', effectiveKind: 'THIEN_QUAN', inside: true, current: 2999 }) };
  g.KVPV_CONTEXT_BRAIN = { farRingGate: () =>
    ({ allow: false, decision: 'blocked', reason: 'quest_first_unfinished_quest' }) };
  assert.equal(guard.plan().action, 'exit_quest_first');
  const r = guard.autoRecover();
  assert.equal(r.ok, true);
  assert.deepEqual(exits, [[0, 1]]);
  delete g.KVPV_FAR_SCOPE; delete g.KVPV_CONTEXT_BRAIN;
});

test('stuck rung needs caller-verified no-progress', () => {
  exits = [];
  g._C._Mn._Cn.currentID = 1001;
  g._Ba._$a._yo.ins = { intoSce: [1001], isInMission: false };
  g._Ba._$a.SceneUtil.isCommonScene = true;
  assert.equal(guard.autoRecover().ok, true);
  assert.deepEqual(exits, [], 'no verified stuck proof, no reenter');
  const r = guard.autoRecover({ verifiedStuck: true });
  assert.equal(r.plan.action, 'reenter_stuck');
  assert.deepEqual(exits, [[1001]], 'reenter same common map');
});

test('native rqEtScene false (throttle/pending) is not a send (lane5 r4)', () => {
  g._C._Mn._Cn.currentID = 2301;
  g._Ba._$a._yo.ins = { intoSce: [2301], isInMission: true };
  g._Ba._$a.SceneUtil.isCommonScene = false;
  const real = controller.rqEtScene;
  controller.rqEtScene = () => false;
  const realNow = Date.now;
  Date.now = () => realNow() + 6000; // past the bot-side 5s exit throttle
  try {
    const r = guard.autoRecover();
    assert.equal(r.ok, false);
    assert.equal(r.result.reason, 'native_throttled');
    assert.equal(g.KVPV_NO_TOUCH_SCENE.status().exits, 1,
      'throttled attempt does not count as exit (only the earlier real one)');
  } finally { controller.rqEtScene = real; Date.now = realNow; }
});

test('day-team native auto=true resurrect is re-cleared in poll window (lane5 r4)', () => {
  g._C._Mn._Cn.currentID = 2999;
  g._Ba._$a._yo.ins = { intoSce: [2999], isInMission: true };
  g._Ba._$a.SceneUtil.isCommonScene = false;
  g._Ba._Co._Mo.ins.auto = false;
  assert.equal(guard.exit('test_exit').ok, true);
  // Native Laya.timer.once(2000) writes auto=true directly, bypassing gate.
  g._Ba._Co._Mo.ins.auto = true;
  let cleared = 0;
  g.KVPV_STAGE_AUTO = { status: () => ({ holder: '02-scene-exit' }),
    request: (model, owner, value) => { cleared++; model.auto = value; return { ok: true }; } };
  g._C._Mn._Cn.currentID = 1001;
  g._Ba._$a._yo.ins = { intoSce: [1001], isInMission: false };
  g._Ba._$a.SceneUtil.isCommonScene = true;
  g.KVPV_NO_TOUCH_SCENE.checkInside();
  assert.equal(cleared, 1);
  assert.equal(g._Ba._Co._Mo.ins.auto, false);
  delete g.KVPV_STAGE_AUTO;
});

test('plan surfaces native pending gate (lane5 r4)', () => {
  controller._Wot = true; controller._hut = 2999;
  const plan = guard.plan();
  assert.equal(plan.nativePending, true);
  assert.equal(plan.nativeLastTarget, 2999);
  controller._Wot = false;
});

test('unknown mission map without owner self-exits; lease owner stays (lane5 r5)', () => {
  exits = [];
  g._C._Mn._Cn.currentID = 2412;
  g._Ba._$a._yo.ins = { intoSce: [2412], isInMission: true };
  g._Ba._$a.SceneUtil.isCommonScene = false;
  const realCfg = g._ft._po.ins.getCfgById;
  g._ft._po.ins.getCfgById = id => [id, 'Map ' + id, 0, 0, 0, 0, 0, 64];
  try {
    const plan = guard.plan();
    assert.equal(plan.action, 'exit_unknown_mission');
    assert.equal(plan.cfgType, 64);
    const r = guard.autoRecover();
    assert.equal(r.ok, true);
    assert.deepEqual(exits, [[0, 1]], 'self-exit strange map, no human');
    // With a lease owner the same scene is owned work: stay.
    const core = g.KVPV.core.scene;
    assert.equal(core.acquire('daily', 'job-x'), true);
    assert.equal(guard.plan().action, 'stay');
    core.release('daily', 'job-x');
  } finally { g._ft._po.ins.getCfgById = realCfg; }
});
