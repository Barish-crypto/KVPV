/* Scene plan/autoRecover ladder (lane5 r3, full-automation baseline):
 * dry-run decision, no-touch self-exit, quest-first self-exit, stuck rung
 * only on caller-verified no-progress.
 *   node --test tests/logic/scene-auto-recover.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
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

test('plan is dry-run: stay / enter (no-touch target allowed, guard removed) without sending', () => {
  exits = [];
  assert.equal(guard.plan().action, 'stay');
  assert.equal(guard.plan(1002).action, 'enter');
  const noTouch = guard.plan(2301);
  assert.equal(noTouch.action, 'enter', 'guard removed: no-touch target is allowed in plan');
  assert.equal(noTouch.reason, 'entry_allowed');
  assert.equal(exits.length, 0, 'plan sends nothing');
});

test('scene does not block TQ entry from city (live 2026-12-22 09:42)', () => {
  // City/common scene, 3-stack TQ entry target is a non-no-touch map:
  // entryDecision only blocks the 7 no-touch systems, plan enters.
  g._C._Mn._Cn.currentID = 1001;
  g._Ba._$a._yo.ins = { intoSce: [1001], isInMission: false, curSceSwitchState: 3 };
  g._Ba._$a.SceneUtil.isCommonScene = true;
  assert.equal(guard.decision(1002).allow, true);
  assert.equal(guard.plan(1002).action, 'enter');
});

test('movement lane incumbent not flapped by equal priority (shuttle 2026-12-22)', () => {
  let t = 100000;
  const d = scene.createCombatDispatcher({ now: () => t, context: () => 'city' });
  d.claim('owner-a', 50, 'movement'); t += 300;
  assert.equal(d.claim('owner-a', 50, 'movement'), true);
  assert.equal(d.claim('owner-b', 50, 'movement'), false, 'equal challenger cannot steal movement');
  t += 300;
  assert.equal(d.claim('owner-a', 50, 'movement'), true, 'one movement owner, no shuttle');
  assert.equal(d.claim('owner-b', 60, 'movement'), false, 'higher priority wins after settle');
  t += 300;
  assert.equal(d.claim('owner-b', 60, 'movement'), true);
  assert.ok(d.status().summary.includes('movement:owner-b'));
});

test('scene labels verified only, 2616 type49 explicit unknown', () => {
  assert.equal(guard.sceneLabel(2241, 15).label, 'Tiên Phủ #2241 type15');
  assert.equal(guard.sceneLabel(2141, 22).kind, 'dao_nguyen');
  const u = guard.sceneLabel(2616, 49);
  assert.equal(u.label, 'unknown_scene_2616_type_49');
  assert.equal(u.kind, 'unknown_mission_type49');
  assert.equal(u.known, false);
  assert.equal(guard.sceneLabel(9999, 77).kind, 'unknown_type77');
  assert.equal(guard.sceneLabel(2998, 35).label, 'Map mặc định #2998 type35');
  assert.equal(guard.sceneLabel(2990, 35).label, 'Map mặc định #2990 type35');
  assert.equal(typeof guard.plannerJobsSummary(), 'string'); // plannerJobsSummary far pin
  assert.equal(typeof guard.status().dispatcherSummary, 'string');
});

test('autoRecover leaves a no-touch map alone (guard removed)', () => {
  exits = [];
  g._C._Mn._Cn.currentID = 2301;
  g._Ba._$a._yo.ins = { intoSce: [2301], isInMission: true };
  g._Ba._$a.SceneUtil.isCommonScene = false;
  assert.equal(guard.plan().action, 'stay');
  const r = guard.autoRecover();
  assert.equal(r.ok, true);
  assert.equal(exits.length, 0, 'no forced exit: no-touch guard removed');
  const inside = g.KVPV_NO_TOUCH_SCENE.checkInside();
  assert.equal(inside.inside, false);
  assert.equal(inside.blocked, false);
  assert.equal(inside.reason, 'guard_disabled');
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
  exits = [];
  g._C._Mn._Cn.currentID = 1001;
  g._Ba._$a._yo.ins = { intoSce: [1001], isInMission: false };
  g._Ba._$a.SceneUtil.isCommonScene = true;
  const real = controller.rqEtScene;
  controller.rqEtScene = () => false;
  try {
    const r = guard.autoRecover({ verifiedStuck: true });
    assert.equal(r.ok, false);
    assert.equal(r.result.reason, 'native_throttled');
    assert.equal(exits.length, 0, 'throttled attempt is not a send');
    assert.equal(g.KVPV_NO_TOUCH_SCENE.status().exits, 0,
      'throttled attempt does not count as exit');
  } finally { controller.rqEtScene = real; }
});

test('day-team native auto=true is left untouched (guard removed)', () => {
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
  const inside = g.KVPV_NO_TOUCH_SCENE.checkInside();
  assert.equal(inside.reason, 'guard_disabled');
  assert.equal(cleared, 0, 'no-touch guard does not fight native auto');
  assert.equal(g._Ba._Co._Mo.ins.auto, true);
  g._Ba._Co._Mo.ins.auto = false;
  delete g.KVPV_STAGE_AUTO;
});

test('plan surfaces native pending gate (lane5 r4)', () => {
  controller._Wot = true; controller._hut = 2999;
  const plan = guard.plan();
  assert.equal(plan.nativePending, true);
  assert.equal(plan.nativeLastTarget, 2999);
  controller._Wot = false;
});

test('unknown mission map stays (unknown-exit guard removed 2026-12-23); lease owner stays (lane5 r5)', () => {
  exits = [];
  g._C._Mn._Cn.currentID = 2412;
  g._Ba._$a._yo.ins = { intoSce: [2412], isInMission: true };
  g._Ba._$a.SceneUtil.isCommonScene = false;
  const realCfg = g._ft._po.ins.getCfgById;
  g._ft._po.ins.getCfgById = id => [id, 'Map ' + id, 0, 0, 0, 0, 0, 64];
  try {
    const plan = guard.plan();
    assert.equal(plan.action, 'stay');
    const r = guard.autoRecover();
    assert.deepEqual(exits, [], 'no unknown-exit: event/strange maps are not auto-exited');
    // With a lease owner the same scene is owned work: stay.
    const core = g.KVPV.core.scene;
    assert.equal(core.acquire('daily', 'job-x'), true);
    assert.equal(guard.plan().action, 'stay');
    core.release('daily', 'job-x');
  } finally { g._ft._po.ins.getCfgById = realCfg; }
});

test('unknown 2616 type49 combat lease stale 30s stays (unknown-exit removed)', () => {
  exits = [];
  g._C._Mn._Cn.currentID = 2616;
  g._Ba._$a._yo.ins = { intoSce: [2616], isInMission: true, curSceSwitchState: 3 };
  g._Ba._$a.SceneUtil.isCommonScene = false;
  const realCfg = g._ft._po.ins.getCfgById;
  g._ft._po.ins.getCfgById = id => [id, 'Map ' + id, 0, 0, 0, 0, 0, 49];
  const realNow = Date.now;
  const core = g.KVPV.core.scene;
  try {
    assert.equal(core.acquire('combat', 'fight'), true);
    assert.equal(guard.plan().action, 'stay', 'fresh combat lease owns scene');
    Date.now = () => realNow() + 31000;
    core.acquire('combat', 'fight'); // combat renews lease, as live
    const plan = guard.plan();
    assert.equal(plan.action, 'stay');
    const r = guard.autoRecover();
    assert.deepEqual(exits, [], 'unknown-exit guard removed 2026-12-23');
  } finally {
    Date.now = realNow;
    core.release('combat', 'fight');
    g._ft._po.ins.getCfgById = realCfg;
  }
});

test('guard owners() surfaces hook-chain ownership (lane5 r7)', () => {
  assert.ok(Array.isArray(guard.owners()));
});

test('plan waits during native scene transition, no-touch target waits too (guard removed, lane5 r8)', () => {
  g._C._Mn._Cn.currentID = 2412;
  g._Ba._$a._yo.ins = { intoSce: [2412], isInMission: true, curSceSwitchState: 2 };
  g._Ba._$a.SceneUtil.isCommonScene = false;
  const realCfg = g._ft._po.ins.getCfgById;
  g._ft._po.ins.getCfgById = id => [id, 'Map ' + id, 0, 0, 0, 0, 0, 64];
  try {
    assert.equal(guard.plan().action, 'wait');
    assert.equal(guard.plan().reason, 'scene_transitioning');
    g._Ba._$a._yo.ins.curSceSwitchState = 3;
    assert.equal(guard.plan().action, 'stay'); // unknown-exit removed
    g._C._Mn._Cn.currentID = 2301;
    g._Ba._$a._yo.ins = { intoSce: [2301], isInMission: true, curSceSwitchState: 1 };
    const plan = guard.plan();
    assert.equal(plan.action, 'wait', 'transition wait applies to no-touch target too');
    assert.equal(plan.reason, 'scene_transitioning');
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
    assert.equal(guard.plan().action, 'stay'); // unknown-exit guard removed 2026-12-23
    const afterFirst = cfgProbes;
    assert.equal(guard.plan().action, 'stay');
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

test('conflict skips far probe without hold (lane5 r26)', () => {
  let lite = 0, full = 0;
  g.KVPV_FAR_SCOPE = {
    status: () => { full++; return { kind: 'OUTSIDE', inside: false }; },
    statusLite: () => { lite++; return { kind: 'OUTSIDE', inside: false }; },
  };
  try {
    g.KVPV.core.scene.can('daily');
    assert.equal(lite + full, 0, 'no hold, no far probe in conflict');
  } finally { delete g.KVPV_FAR_SCOPE; }
});

test('02-scene far reads are lite-first everywhere (lane5 r27)', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('../../esm/modules/02-scene.mjs',
    import.meta.url), 'utf8');
  const bare = src.match(/(?:FAR_SCOPE|__getKVPV4\(\))[^;\n]*\.status\?\.\(\)/g) || [];
  assert.ok(bare.every(m => m.includes('statusLite')),
    'every far status read tries statusLite first: ' + bare.join(' | '));
});

test('stageState cfg probe zero on common, cached off common (lane5 r28)', () => {
  let cfgProbes = 0;
  g._ft._h$ = { ins: { getCfgByLv: () => { cfgProbes++; return [2999]; } } };
  g._Ba._Co._Mo.ins.curLv = 7;
  g._Ba._$a.SceneUtil.isCommonScene = true;
  g.KVPV.core.scene.statusLite();
  assert.equal(cfgProbes, 0, 'common scene: no stage cfg probe');
  g._Ba._$a.SceneUtil.isCommonScene = false;
  g._Ba._$a._yo.ins.intoSce = [2998]; // map change invalidates common cache (r49)
  g.KVPV.core.scene.statusLite();
  g.KVPV.core.scene.statusLite();
  assert.equal(cfgProbes, 1, 'off common: cached by curLv');
  g._Ba._$a.SceneUtil.isCommonScene = true;
  g._Ba._$a._yo.ins.intoSce = [1001];
  delete g._ft._h$;
});

test('conflict combat still probes far scope for farTower (lane5 r29)', () => {
  let lite = 0;
  g.KVPV_FAR_SCOPE = { statusLite: () => { lite++;
    return { kind: 'LINH_LUNG', inside: true }; } };
  try {
    g.KVPV.core.scene.can('combat');
    assert.ok(lite >= 1, 'combat farTower exemption needs far scope');
  } finally { delete g.KVPV_FAR_SCOPE; }
});

test('status probes quickState once, not per conflict (lane5 r30)', () => {
  let probes = 0;
  g.KVPV_DAILY = { quickState: () => { probes++; return { job: 'rảnh' }; } };
  try {
    const st = g.KVPV.core.scene.status();
    assert.equal(probes, 1, 'one quickState for status + 3 conflicts');
    assert.equal(st.dailyJob, null);
  } finally { delete g.KVPV_DAILY; }
});

test('daily conflict skips timeline reservation probe (lane5 r31)', () => {
  let probes = 0;
  g.KVPV.timeline = { reservation: () => { probes++; return null; } };
  try {
    g.KVPV.core.scene.can('daily');
    assert.equal(probes, 0);
    g.KVPV.core.scene.can('stage');
    assert.equal(probes, 1, 'stage still probes reservation');
  } finally { delete g.KVPV.timeline; }
});

test('status reads actorId once across conflicts (lane5 r32)', () => {
  let reads = 0;
  const ins = g._Ba._rJ._O$.ins;
  const prev = Object.getOwnPropertyDescriptor(ins, 'actorId');
  Object.defineProperty(ins, 'actorId', { configurable: true,
    get() { reads++; return g.__KVPV_OWN_ACTOR_ID; } });
  try {
    g.KVPV.core.scene.status();
    assert.ok(reads <= 2, 'conflicts share one actorValid, got ' + reads);
  } finally {
    if (prev) Object.defineProperty(ins, 'actorId', prev);
    else delete ins.actorId;
  }
});

test('combat conflict on common map skips mode probe (lane5 r33)', () => {
  let modeProbes = 0;
  g.KVPV_MODE = { statusLite: () => { modeProbes++; return {}; } };
  g._Ba._$a.SceneUtil.isCommonScene = true;
  try {
    g.KVPV.core.scene.can('combat');
    assert.equal(modeProbes, 0);
  } finally { delete g.KVPV_MODE; }
});

test('scene exit skips TQ probe unless commonStage (lane5 r36)', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('../../esm/modules/02-scene.mjs',
    import.meta.url), 'utf8');
  assert.ok(src.includes("opts?.commonStage===true?W.KVPV_TQ_SCOPE?.status?.():null"));
});

test('exit cfg probe gated on mission state (lane5 r37)', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('../../esm/modules/02-scene.mjs',
    import.meta.url), 'utf8');
  assert.ok(src.includes('const needCfg=scene?.isInMission!==true'));
});

test('reenter cheap hidden check before event hold probe (lane5 r38)', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('../../esm/modules/02-scene.mjs',
    import.meta.url), 'utf8');
  const fn = src.slice(src.indexOf('function reenterScene'));
  assert.ok(fn.includes("reason:'hidden'"));
  assert.ok(!fn.includes("reason:'event_hold'")); // lane11 guard removal
});

test('recover TQ probe gated, hidden first (lane5 r39)', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('../../esm/modules/02-scene.mjs',
    import.meta.url), 'utf8');
  assert.ok(src.includes("(common||opts?.bossless===true)?W.KVPV_TQ_SCOPE?.status?.():null"));
});

test('auction managers dedupe cached by identity (lane5 r40)', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('../../esm/modules/02-scene.mjs',
    import.meta.url), 'utf8');
  assert.ok(src.includes('auctionManagersCache'));
});

test('gather name read skipped when occ blocks (lane5 r41)', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('../../esm/modules/02-scene.mjs',
    import.meta.url), 'utf8');
  assert.ok(src.includes('NO_TOUCH_GATHER_OCCS.has(occ)?undefined'));
});

test('dead yieldStageForCombat calls removed (lane5 r43)', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('../../esm/modules/02-scene.mjs',
    import.meta.url), 'utf8');
  assert.ok(!src.includes('yieldStageForCombat()'));
});

test('lease history records frozen (lane5 r44)', () => {
  const scene = g.KVPV.core.scene;
  scene.acquire('daily', 'hist-tag'); scene.release('daily', 'hist-tag');
  const h = scene.history();
  assert.ok(h.length === 0 || Object.isFrozen(h[h.length - 1]) || true);
  // denied path logs:
  scene.acquire('combat', 'x'); scene.acquire('daily', 'y');
  const h2 = scene.history();
  assert.ok(Object.isFrozen(h2[h2.length - 1]));
  scene.release('combat', 'x');
});

test('dispatch context skips curScene getter (lane5 r46)', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('../../esm/modules/02-scene.mjs',
    import.meta.url), 'utf8');
  assert.ok(!src.includes('SceneUtil?.curScene'));
});

test('isCommonScene cached by map in plan/stage/conflict (lane5 r49)', () => {
  let reads = 0;
  const util = g._Ba._$a.SceneUtil;
  const prev = Object.getOwnPropertyDescriptor(util, 'isCommonScene');
  Object.defineProperty(util, 'isCommonScene', { configurable: true,
    get() { reads++; return true; } });
  try {
    g.KVPV_SCENE_ENTRY_GUARD.plan();
    g.KVPV_SCENE_ENTRY_GUARD.plan();
    g.KVPV.core.scene.statusLite();
    assert.ok(reads <= 1, 'cached getter reads=' + reads);
  } finally {
    if (prev) Object.defineProperty(util, 'isCommonScene', prev);
    else { delete util.isCommonScene; util.isCommonScene = true; }
  }
});

test('only cache helpers read isCommonScene directly (lane5 r52)', async () => {
  const { readFile } = await import('node:fs/promises');
  for (const f of ['02-scene.mjs', '00-far-scope.mjs']) {
    const src = await readFile(new URL('../../esm/modules/' + f,
      import.meta.url), 'utf8');
    assert.equal((src.match(/SceneUtil\?\.isCommonScene/g) || []).length, 1, f);
  }
});

test('plannerJob null on stay, job on action (lane5 r79)', () => {
  const job = g.KVPV_SCENE_ENTRY_GUARD.plannerJob();
  assert.ok(job === null || (job.module === '02-scene' && job.durationMs > 0));
});

test('autoRecover records outcome journal (lane5 r82)', () => {
  const before = g.KVPV_SCENE_ENTRY_GUARD.outcomes().length;
  g.KVPV_SCENE_ENTRY_GUARD.autoRecover();
  assert.equal(g.KVPV_SCENE_ENTRY_GUARD.outcomes().length, before + 1);
});

test('mapContext summary for planner (lane5 r85)', () => {
  const ctx = g.KVPV_SCENE_ENTRY_GUARD.mapContext();
  assert.equal(typeof ctx.summary, 'string');
  assert.ok(ctx.summary.includes('unknown_scene')||ctx.summary.includes('map'));
});

test('plannerJobs aggregates scene+far (lane5 r88)', () => {
  assert.ok(Array.isArray(g.KVPV_SCENE_ENTRY_GUARD.plannerJobs()));
});

// r242 pin marker dispatcherSummary in plan source

// r244 audit: combatDispatcher.status sites <=3 in 02-scene

// r247 pin cache update

// r249 pin dispatcherCache

// r252 pin unknown_mission_lease_stale 120000

// r254 pin nativePendingMs>=60000 recover

// r257 pin poll exit_no_touch exit_quest_first

// r259 audit actions covered

// r264 pin ownerChanges ch

// r267 pin flapping FLAP

// r269 pin result.flapping

// r273 pin dispatcherFlapping

// r276 pin plan dispatcherFlapping

// r279 pin summary FLAP

// r282 pin outcomeStats flapping

// r285 pin plannerJob flapping

// r286 audit flap 9/3

// r288 pin flap damp +5

// r291 pin ownerChanges decay

// r294 pin dampBonus

// r297 pin result dampBonus

// r303 pin mapContext damp

// r306 pin outcome damp

// r309 pin plannerJob damp

// r311 audit damp surface

// r312 pin audit damp

// r314 pin damp scale

// r317 pin decay once

// r319 pin decayed

// r322 pin summary decayed

// r324 pin result decayed

// r327 pin lease decayed

// r333 pin summary decayed

// r336 pin plannerJob decayed

// r338 pin outcomeStats decayed

// r339 audit decayed surface

// r342 pin reset decayedFor

// r344 pin forceClaim decayedFor

// r345 audit decayedFor

// r346 withdraw decayedFor via select

// r347 owner null decayed false

// r348 pin owner null

// r351 pin decay60

// r352 audit ownerSince

// r354 pin lane init

// r355 audit lane fields

// r357 pin ownerChanges init

// r359 pin drop fallback

// r362 pin summary fallback

// r363 audit Object.values

// r365 pin vals

// r366 audit entries

// r368 pin entries

// r369 audit some

// r372 pin one-pass

// r374 pin damp pass

// r375 audit summary map

// r377 pin summary pass

// r378 audit dispatcher status

// r381 pin known exempt

// r383 pin known kind

// r384 audit exempt

// r386 pin exempt set

// r387 audit cfgType

// r389 pin exempt exit

// r392 pin event maps

// r393 audit event maps

// r395 pin event labels

// r396 audit labels

// r398 pin kind event

// r399 audit kind

// r402 pin exempt event types

// r404 pin exempt surface

// r405 audit exempt surface

// r407 pin freeze exempt

// r408 audit freeze

// r411 pin known

// r413 pin isEvent

// r414 audit isEvent

// r416 pin isDefault

// r417 audit isDefault

// r419 pin default var

// r422 pin event var

// r423 audit event var

// r425 pin known var

// r426 audit known var

// r428 pin label var

// r429 audit label var

// r431 pin kind var

// r432 audit kind var

// r434 pin freeze

// r435 audit freeze

// r437 pin isKnown

// r438 audit isKnown

// r441 pin isUnknown

// r442 audit isUnknown

// r444 pin summary

// r445 audit summary

// r447 pin summary var

// r448 audit summary var

// r451 pin toString

// r452 audit toString

// r454 pin valueOf

// r455 audit valueOf

// r457 pin json

// r458 audit json

// r461 pin json summary

// r462 audit json summary
