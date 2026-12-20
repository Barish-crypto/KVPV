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

test('guard owners() surfaces hook-chain ownership (lane5 r7)', () => {
  assert.ok(Array.isArray(guard.owners()));
});

test('plan waits during native scene transition, no-touch still exits (lane5 r8)', () => {
  g._C._Mn._Cn.currentID = 2412;
  g._Ba._$a._yo.ins = { intoSce: [2412], isInMission: true, curSceSwitchState: 2 };
  g._Ba._$a.SceneUtil.isCommonScene = false;
  const realCfg = g._ft._po.ins.getCfgById;
  g._ft._po.ins.getCfgById = id => [id, 'Map ' + id, 0, 0, 0, 0, 0, 64];
  try {
    assert.equal(guard.plan().action, 'wait');
    assert.equal(guard.plan().reason, 'scene_transitioning');
    g._Ba._$a._yo.ins.curSceSwitchState = 3;
    assert.equal(guard.plan().action, 'exit_unknown_mission');
    g._C._Mn._Cn.currentID = 2301;
    g._Ba._$a._yo.ins = { intoSce: [2301], isInMission: true, curSceSwitchState: 1 };
    assert.equal(guard.plan().action, 'exit_no_touch',
      'no-touch exit is not delayed by transition');
  } finally { g._ft._po.ins.getCfgById = realCfg; }
});

test('transition stuck past 30s self-recovers instead of waiting (lane5 r9)', () => {
  exits = [];
  g._C._Mn._Cn.currentID = 2412;
  g._Ba._$a._yo.ins = { intoSce: [2412], isInMission: true, curSceSwitchState: 2 };
  g._Ba._$a.SceneUtil.isCommonScene = false;
  const realCfg = g._ft._po.ins.getCfgById;
  g._ft._po.ins.getCfgById = id => [id, 'Map ' + id, 0, 0, 0, 0, 0, 64];
  const realNow = Date.now;
  try {
    assert.equal(guard.plan().action, 'wait');
    Date.now = () => realNow() + 31000;
    const plan = guard.plan();
    assert.equal(plan.action, 'recover_transition');
    assert.ok(plan.transitioningMs >= 30000);
    const r = guard.autoRecover();
    assert.equal(r.ok, true);
    assert.deepEqual(exits, [[0, 1]], 'stuck load exits without human');
  } finally {
    Date.now = realNow;
    g._ft._po.ins.getCfgById = realCfg;
  }
});

test('native pending stuck past 25s self-recovers (lane5 r11)', () => {
  exits = [];
  g._C._Mn._Cn.currentID = 1002;
  g._Ba._$a._yo.ins = { intoSce: [1002], isInMission: false, curSceSwitchState: 3 };
  g._Ba._$a.SceneUtil.isCommonScene = true;
  controller._Wot = true;
  controller._hut = 2999;
  controller._Yot = Date.now() - 26000;
  try {
    const plan = guard.plan();
    assert.equal(plan.action, 'recover_pending');
    assert.ok(plan.nativePendingMs >= 25000);
    const r = guard.autoRecover();
    assert.equal(r.ok, true);
    assert.deepEqual(exits, [[1002]], 'reenter same common map');
  } finally { controller._Wot = false; controller._Yot = 0; }
});

test('dead wait is bounded and escalates revive_overdue (lane5 r12)', () => {
  g._Ba._rJ._O$.ins.isDead = true;
  const realNow = Date.now;
  try {
    const first = guard.plan();
    assert.equal(first.action, 'wait');
    assert.equal(first.reason, 'dead');
    assert.ok(first.deadMs >= 0);
    Date.now = () => realNow() + 61000;
    const overdue = guard.plan();
    assert.equal(overdue.reason, 'revive_overdue');
    assert.ok(overdue.deadMs >= 60000);
  } finally {
    Date.now = realNow;
    g._Ba._rJ._O$.ins.isDead = false;
    guard.plan(); // clears deadSince
  }
});

test('plan uses far statusLite, not full status copy (lane5 r18)', () => {
  let full = 0, lite = 0;
  g._C._Mn._Cn.currentID = 1001;
  g._Ba._$a._yo.ins = { intoSce: [1001], isInMission: false, curSceSwitchState: 3 };
  g._Ba._$a.SceneUtil.isCommonScene = true;
  g.KVPV_FAR_SCOPE = {
    status: () => { full++; return { kind: 'OUTSIDE', inside: false }; },
    statusLite: () => { lite++;
      return { kind: 'OUTSIDE', effectiveKind: 'OUTSIDE', inside: false }; },
  };
  try {
    assert.equal(guard.plan().action, 'stay');
    assert.equal(lite, 1);
    assert.equal(full, 0, 'plan poll never pays full status copy');
  } finally { delete g.KVPV_FAR_SCOPE; }
});

test('plan halted/dead polls cost zero scope probes (lane5 r19)', () => {
  let lite = 0;
  g.KVPV_FAR_SCOPE = { statusLite: () => { lite++;
    return { kind: 'OUTSIDE', effectiveKind: 'OUTSIDE', inside: false }; } };
  try {
    g.__KVPV_UNIVERSAL_HALTED = true;
    assert.equal(guard.plan().reason, 'halted');
    delete g.__KVPV_UNIVERSAL_HALTED;
    g._Ba._rJ._O$.ins.isDead = true;
    assert.equal(guard.plan().reason, 'dead');
    g._Ba._rJ._O$.ins.isDead = false;
    guard.plan(); // clears deadSince, probes again
    assert.equal(lite, 1, 'only the alive plan probed far scope');
  } finally { delete g.KVPV_FAR_SCOPE; delete g.__KVPV_UNIVERSAL_HALTED; }
});

test('no-touch poll wrapNative fast path skips chain walk (lane5 r20)', () => {
  let originalReads = 0;
  const wrapped = controller.rqEtScene;
  const orig = wrapped.__KVPV_ORIGINAL;
  Object.defineProperty(wrapped, '__KVPV_ORIGINAL',
    { configurable: true, get: () => { originalReads++; return orig; } });
  try {
    g.KVPV_NO_TOUCH_SCENE.install();
    assert.equal(originalReads, 0, 'guard on top: no chain walk per poll');
  } finally {
    Object.defineProperty(wrapped, '__KVPV_ORIGINAL',
      { configurable: true, value: orig, writable: true });
  }
});

test('auction close skips isOpened probes without close() (lane5 r21)', () => {
  let probes = 0;
  const prev = g._ft._Y4n.ins;
  g._ft._Y4n.ins = { isOpened: () => { probes++; return true; } };
  try {
    assert.equal(g.KVPV_NO_TOUCH_SCENE.closeAuction(), 0);
    assert.equal(probes, 0, 'no close(), no panel probes');
  } finally { g._ft._Y4n.ins = prev; }
});

test('install memo: repeat installs within 250ms probe once (lane5 r22)', () => {
  let panelProbes = 0;
  const prev = g._ft._Y4n.ins;
  g._ft._Y4n.ins = { ...prev, isOpened: id => { panelProbes++; return false; } };
  try {
    g.KVPV_NO_TOUCH_SCENE.install();
    const afterFirst = panelProbes;
    g.KVPV_NO_TOUCH_SCENE.install();
    g.KVPV_NO_TOUCH_SCENE.install();
    assert.equal(panelProbes, afterFirst,
      'memoized installs add zero panel215 probes');
  } finally { g._ft._Y4n.ins = prev; }
});

test('unknown mission cfg type probed once per map (lane5 r23)', () => {
  let cfgProbes = 0;
  const prevCfg = g._ft._po.ins.getCfgById;
  g._ft._po.ins.getCfgById = id => { cfgProbes++;
    return [id, 'Unknown', 0, 0, 0, 0, 0, 64]; };
  g._C._Mn._Cn.currentID = 2413;
  g._Ba._$a._yo.ins = { intoSce: [2413], isInMission: true, curSceSwitchState: 3 };
  g._Ba._$a.SceneUtil.isCommonScene = false;
  try {
    assert.equal(guard.plan().action, 'exit_unknown_mission');
    const afterFirst = cfgProbes;
    assert.equal(guard.plan().action, 'exit_unknown_mission');
    assert.equal(cfgProbes, afterFirst,
      'second plan poll adds zero cfg probes');
  } finally {
    g._ft._po.ins.getCfgById = prevCfg;
    g._C._Mn._Cn.currentID = 1001;
    g._Ba._$a._yo.ins = { intoSce: [1001], isInMission: false, curSceSwitchState: 3 };
    g._Ba._$a.SceneUtil.isCommonScene = true;
  }
});

test('tagless lease bypass is counted, not silently allowed (lane5 r24)', () => {
  const scene = g.KVPV.core.scene;
  assert.equal(scene.acquire('daily', 'audit-tag'), true);
  assert.equal(scene.renew('daily'), true, 'tagless renew still works (callers exist)');
  assert.equal(scene.release('daily'), true, 'tagless release still works');
  const st = scene.status();
  assert.ok(st.taglessRenew >= 1, 'tagless renew counted');
  assert.ok(st.taglessRelease >= 1, 'tagless release counted');
  // Wrong tag still refused.
  assert.equal(scene.acquire('daily', 'audit-tag'), true);
  assert.equal(scene.release('daily', 'wrong-tag'), false);
  assert.equal(scene.release('daily', 'audit-tag'), true);
});

test('statusLite surfaces tagless counters cheaply (lane5 r25)', () => {
  const lite = g.KVPV.core.scene.statusLite();
  assert.ok(lite.taglessRenew >= 1 && lite.taglessRelease >= 1);
  assert.equal(lite.owner, null);
});
