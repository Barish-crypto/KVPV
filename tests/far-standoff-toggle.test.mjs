import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { initialize as initializeFarScope } from '../esm/modules/00-far-scope.mjs';
import { initialize as initializePacing } from '../esm/modules/00-skill-pacing.mjs';
import { initialize as initializeRange } from '../esm/modules/08-range-evidence.mjs';
import { initialize as initializeAutoTianQuan } from '../esm/modules/11-auto-tianquan.mjs';

function read(relative) {
  return readFileSync(new URL(`../${relative}`, import.meta.url), 'utf8');
}

function setWindow(w) {
  Object.defineProperty(globalThis, 'window', { configurable: true, writable: true, value: w });
}

function minimalWindow() {
  return {
    __KVPV_OWN_ACTOR_ID: '123456',
    setInterval() { return {}; },
    clearInterval() {},
    setTimeout,
    clearTimeout,
    console: { info() {}, warn() {}, error() {} },
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '123456', level: 100, isDead: false } } },
      _$a: { SceneUtil: { curScene: 1 }, _yo: { ins: { intoSce: null } } },
      _s3: { _ZJ: { ins: { curShowId: 0 } } },
      _Co: { _Mo: { ins: { curLv: 1 } } },
      _Ic: { _aQ: { ins: { getItemCountById: () => 0 } } },
      _ke: { _Le: { instance: { curSvipLv: 0 } } }
    },
    _vX: { ins: { skills: [] } },
    _ft: {
      _nY: { ins: { getSkillVariety: () => 0, getCfgBySkillIdAndLv: () => [] } },
      _po: { ins: { getCfgById: () => [] } },
      _gY: { ins: { getCfgById: () => [] } }
    },
    _et: { getSvipLimit: () => 0 },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat', _zet: 'mover' } },
    _C: { _Mn: { _Cn: { currentID: 1 } }, _Ba: { instance: { getRole: () => null } } },
    KVPV: { core: { scene: { combat: { claim: () => true, withdraw() {} } } } },
    KVPV_PLAYER_ASK_AT: -Infinity,
    KVPV_ENTRY_POLICY: { manual: false },
    KVPV_EVENT_PRIORITY: { hold: () => false },
    KVPV_COMBAT_METRICS: { create() { return { report: () => ({ current: null, completed: [] }) }; } }
  };
}

function addBossFixture(w, distance = 200) {
  const moves = [];
  const mover = { moveTo(x, y) { moves.push({ x, y }); } };
  const target = {
    property: { get: key => key === 'type' ? 1 : key === 'hp' ? [1000, 1000] : key === 'position' ? { x: distance, y: 0 } : undefined }
  };
  const role = {
    property: { get: key => key === 'position' ? { x: 0, y: 0 } : undefined },
    getComponent: key => key === 'combat' ? { target } : key === 'mover' ? mover : null
  };
  w._Ba._rJ._O$.ins.actorId = '123456';
  w._C._Ba.instance.getRole = () => role;
  return { moves, mover, target, role };
}

test('far standoff ships on at 310 and melee is an explicit console opt-in', () => {
  const w = minimalWindow();
  setWindow(w);
  initializeFarScope();
  const toggle = w.KVPV_FAR_STANDOFF;
  assert.deepEqual(toggle.status(), { enabled: true, off: false, goal: 310, min: 300, max: 310 });
  assert.equal(toggle.enabled, true);
  assert.equal(toggle.goal, 310);
  // All three far-ring maps share the fixed outer 310 edge.
  assert.equal(toggle.goalFor('THIEN'+'_QUAN'), 310);
  assert.equal(toggle.goalFor('LINH'+'_LUNG'), 310);
  assert.equal(toggle.goalFor('PHU'+'_VAN'), 310);
  assert.deepEqual(toggle.status('THIEN'+'_QUAN'), { enabled: true, off: false, goal: 310, min: 300, max: 310 });
  assert.deepEqual(toggle.status('LINH'+'_LUNG'), { enabled: true, off: false, goal: 310, min: 300, max: 310 });
  // Opt into the temporary melee band, then restore the default far ring.
  assert.deepEqual(toggle.configure({ enabled: false }), { enabled: false, off: true, goal: 240, min: 220, max: 260 });
  assert.equal(toggle.goalFor('THIEN'+'_QUAN'), 240, 'melee opt-in overrides the TQ goal');
  assert.deepEqual(toggle.configure({ enabled: true }), { enabled: true, off: false, goal: 310, min: 300, max: 310 });
  assert.equal(toggle.goalFor('THIEN'+'_QUAN'), 310, 'TQ goal returns after restore');
  assert.equal(toggle.goalFor('LINH'+'_LUNG'), 310, 'LL goal returns after restore');
  assert.throws(() => toggle.configure({ enabled: 'yes' }), /boolean/);
});

test('move attack uses the melee band when standoff is off and restores the ring when on', () => {
  const w = minimalWindow();
  const f = addBossFixture(w, 200);
  w.KVPV_FAR_SCOPE = { status: () => ({ kind: 'LINH_LUNG' }) };
  w.__KVPV_FAR_STANDOFF_OFF = true;
  setWindow(w);
  initializePacing();
  const policy = w.KVPV_MOVE_ATTACK;
  policy.stop();
  policy.start();
  policy.configure({ stillScopes: [], resetSpots: true });
  policy.owner(true, 100);
  assert.equal(policy.status().goal, 240, 'far scope leases the melee goal, not 310');
  assert.equal(policy.status().farScope, 'LINH_LUNG');
  assert.equal(policy.status().farStandoffEnabled, false);
  assert.equal(policy.status().farRingMin, 220);
  assert.equal(policy.status().standStillScope, false, 'standing still is suspended for the melee trial');
  assert.equal(policy.allow(240), true);
  assert.equal(policy.allow(305), false);
  policy.sync();
  const point = policy.status().lastPoint;
  assert.ok(point && Math.abs(Math.hypot(point.x - 200, point.y) - 240) < 0.01, 'back-off guide targets the melee band');
  assert.ok(f.moves.length >= 1);

  w.__KVPV_FAR_STANDOFF_OFF = false;
  policy.owner(true, 100);
  assert.equal(policy.status().goal, 310);
  assert.equal(policy.status().farRingMin, 300);
  assert.equal(policy.status().farStandoffEnabled, true);
});

test('range evidence switches the far-ring cast band with the same toggle', () => {
  const w = minimalWindow();
  w.KVPV_FAR_SCOPE = { status: () => ({ kind: 'LINH_LUNG', inside: true }) };
  w.__KVPV_FAR_STANDOFF_OFF = true;
  setWindow(w);
  Object.defineProperty(globalThis, 'KVPV_FAR_SCOPE', {
    configurable: true, writable: true, value: w.KVPV_FAR_SCOPE
  });
  Object.defineProperty(globalThis, 'KVPV_COMBAT_METRICS', {
    configurable: true, writable: true, value: w.KVPV_COMBAT_METRICS
  });
  initializeRange();
  const far = w.KVPV_COMBO_POLICY.status().farRing;
  assert.equal(far.active, true);
  assert.equal(far.standoffEnabled, false);
  assert.deepEqual({ goal: far.goal, min: far.min, max: far.max }, { goal: 240, min: 220, max: 260 });
  w.__KVPV_FAR_STANDOFF_OFF = false;
  const restored = w.KVPV_COMBO_POLICY.status().farRing;
  assert.deepEqual(
    { goal: restored.goal, min: restored.min, max: restored.max },
    { goal: 310, min: 300, max: 310 }
  );
});

test('the 310 waypoint is exact: 309 and 311 are rejected', () => {
  const w = minimalWindow();
  w.KVPV_FAR_SCOPE = { status: () => ({ kind: 'THIEN_QUAN', inside: true }) };
  setWindow(w);
  Object.defineProperty(globalThis, 'KVPV_FAR_SCOPE', {
    configurable: true, writable: true, value: w.KVPV_FAR_SCOPE
  });
  Object.defineProperty(globalThis, 'KVPV_COMBAT_METRICS', {
    configurable: true, writable: true, value: w.KVPV_COMBAT_METRICS
  });
  initializeRange();
  const far = w.KVPV_COMBO_POLICY.status().farRing;
  assert.equal(far.goal, 310);
  assert.equal(far.tqGoalExact, true);
  assert.equal(far.tqGoalEpsilon, 0.001, 'epsilon absorbs float noise only');
  assert.equal(w.KVPV_TH300.atTqGoal(310), true);
  assert.equal(w.KVPV_TH300.atTqGoal(310.0005), true, 'sub-millimetre noise still means 310');
  assert.equal(w.KVPV_TH300.atTqGoal(309), false);
  assert.equal(w.KVPV_TH300.atTqGoal(311), false);
  assert.equal(w.KVPV_TH300.atTqGoal(NaN), false);
  assert.doesNotMatch(read('esm/modules/08-range-evidence.mjs'), /TQ_STAND_TOLERANCE/);
  assert.doesNotMatch(read('esm/modules/00-skill-pacing.mjs'), /TQ_STAND_TOLERANCE/);
});

test('the cast gate uses a fixed band so exact 310 does not freeze skills', () => {
  const w = minimalWindow();
  w.KVPV_FAR_SCOPE = { status: () => ({ kind: 'THIEN_QUAN', inside: true }) };
  setWindow(w);
  Object.defineProperty(globalThis, 'KVPV_FAR_SCOPE', {
    configurable: true, writable: true, value: w.KVPV_FAR_SCOPE
  });
  Object.defineProperty(globalThis, 'KVPV_COMBAT_METRICS', {
    configurable: true, writable: true, value: w.KVPV_COMBAT_METRICS
  });
  initializeRange();
  const far = w.KVPV_COMBO_POLICY.status().farRing;
  assert.equal(far.goal, 310, 'the waypoint is fixed at 310');
  assert.equal(far.tqGoalExact, true);
  assert.equal(far.tqCastBand, 5, 'cast gate is separate from the waypoint');
  assert.equal(w.KVPV_TH300.atTqGoal(309), false, 'exact-goal API still rejects 309');
  assert.equal(w.KVPV_TH300.atTqCast(305), true, 'cast can still fire inside the band');
  assert.equal(w.KVPV_TH300.atTqCast(310.0005), true);
  assert.equal(w.KVPV_TH300.atTqCast(306), true);
  assert.equal(w.KVPV_TH300.atTqCast(310), true);
  assert.equal(w.KVPV_TH300.atTqCast(300), false, 'outside the 300..310 ring');
  assert.equal(w.KVPV_TH300.atTqCast(311), false);
  assert.equal(w.KVPV_TH300.atTqCast(NaN), false);
  const range = read('esm/modules/08-range-evidence.mjs');
  assert.match(range, /if\(tqStandStill\(\)\)\{[\s\S]{0,300}return goal!==null&&tqCastBand\(d,goal\);/);
  assert.match(range, /const castBand=goal!==null&&tqCastBand\(d,goal\);/);
  assert.doesNotMatch(range, /TQ_STAND_TOLERANCE/);
});

test('Linh Lung / Phù Văn 310 is exact for waypoints, with a separate cast band', () => {
  for (const kind of ['LINH'+'_LUNG', 'PHU'+'_VAN']) {
    const w = minimalWindow();
    w.KVPV_FAR_SCOPE = { status: () => ({ kind, inside: true }) };
    setWindow(w);
    Object.defineProperty(globalThis, 'KVPV_FAR_SCOPE', {
      configurable: true, writable: true, value: w.KVPV_FAR_SCOPE
    });
    Object.defineProperty(globalThis, 'KVPV_COMBAT_METRICS', {
      configurable: true, writable: true, value: w.KVPV_COMBAT_METRICS
    });
    initializeRange();
    const far = w.KVPV_COMBO_POLICY.status().farRing;
    assert.equal(far.goal, 310, kind + ' stands off at 310');
    assert.equal(far.tqGoalExact, true);
    assert.equal(w.KVPV_TH300.atTqGoal(310, 310), true, kind + ' waypoint is exactly 310');
    assert.equal(w.KVPV_TH300.atTqGoal(309, 310), false, 'the neighbouring integer is still rejected');
    assert.equal(w.KVPV_TH300.atTqGoal(311, 310), false);
    assert.equal(w.KVPV_TH300.atTqCast(305, 310), true);
    assert.equal(w.KVPV_TH300.atTqCast(310, 310), true);
    assert.equal(w.KVPV_TH300.atTqCast(300, 310), false);
    assert.equal(w.KVPV_TH300.atTqCast(311, 310), false);
  }
  const range = read('esm/modules/08-range-evidence.mjs');
  assert.match(range, /FAR_RING_SCOPES\.includes\(__getKVPV4\(\)\?\.status\?\.\(\)\?\.kind\)&&W\.KVPV_MOVE_ATTACK\?\.standStill\?\.\(\)===true/);
});

test('legacy local visual fallback declares its far-scope flags on all three maps', () => {
  const source = read('esm/modules/08-range-evidence.mjs');
  const start = source.indexOf('function animationCall(');
  const end = source.indexOf('__esmLocal122=animationCall', start);
  assert.ok(start >= 0 && end > start, 'animationCall must exist');
  const body = source.slice(start, end);
  assert.match(body, /scope=String\(__getKVPV4\(\)\?\.status\?\.\(\)\?\.kind\?\?''\)/);
  assert.match(body, /inTower=FAR_RING_SCOPES\.includes\(scope\)/, 'all three towers keep the legacy visual fallback');
  assert.match(body, /inTQ=scope===STAGE_KIND&&tqFive\?\.active\(\)===true&&ST\.running===true/);
  assert.match(body, /inTQ&&tqFive\.allowsTuyetHoc\(\)/, 'tqFive is dereferenced only after inTQ passes');
});

test('auto Thiên Quan configures 310 / 240 (melee) standoff goal', () => {
  const w = minimalWindow();
  const applied = [];
  w.__KVPV_FAR_STANDOFF_OFF = true;
  w.KVPV_MODE = { armTianQuan() {} };
  w.KVPV_TH300 = {};
  w.KVPV_SKILL_PACKAGE = { applyToScope(...args) { applied.push(args); return { applied: true }; } };
  Object.defineProperty(globalThis, 'KVPV_MODE', { configurable: true, writable: true, value: w.KVPV_MODE });
  Object.defineProperty(globalThis, 'KVPV_TH300', { configurable: true, writable: true, value: w.KVPV_TH300 });
  Object.defineProperty(globalThis, 'KVPV_SKILL_PACKAGE', { configurable: true, writable: true, value: w.KVPV_SKILL_PACKAGE });
  setWindow(w);
  initializeAutoTianQuan();
  assert.equal(w.KVPV_TQ_POSITION_ONLY.distance, 240);
  w.KVPV_TQ_AUTO_CONTROL.start();
  assert.equal(w.KVPV_TQ_POSITION_ONLY.distance, 240);
  assert.ok(applied.some(args => Number(args[1]) === 240));

  w.__KVPV_FAR_STANDOFF_OFF = false;
  w.KVPV_TQ_AUTO_CONTROL.start();
  assert.equal(w.KVPV_TQ_POSITION_ONLY.distance, 310, 'Thiên Quan stands off at 310');
  assert.ok(applied.some(args => Number(args[1]) === 310));
});

test('every far-ring controller reads the temporary toggle', () => {
  const files = [
    '00-far-scope.mjs', '00-skill-pacing.mjs', '08-range-evidence.mjs',
    '09-range-keeper310.mjs', '11-auto-tianquan.mjs', '16-phu-van-th.mjs',
    '17-linh-lung-th.mjs'
  ];
  for (const file of files) {
    assert.match(read('esm/modules/' + file), /__KVPV_FAR_STANDOFF_OFF/, file + ' must honor the toggle');
  }
  const keeper = read('esm/modules/09-range-keeper310.mjs');
  assert.match(keeper, /W\.KVPV_FAR_STANDOFF\?\.goalFor\?\.\(\)/);
  assert.match(keeper, /W\.__KVPV_FAR_STANDOFF_OFF===true\?240:310/);
  assert.match(read('esm/modules/08-range-evidence.mjs'), /const FAR_MELEE_GOAL=240,FAR_MELEE_MIN=220,FAR_MELEE_MAX=260/);
  const pacing = read('esm/modules/00-skill-pacing.mjs');
  assert.match(pacing, /KVPV_FAR_STANDOFF\?\.off/);
  assert.match(pacing, /KVPV_FAR_STANDOFF\?\.min/);
  const range = read('esm/modules/08-range-evidence.mjs');
  assert.match(range, /KVPV_FAR_STANDOFF\?\.off/);
  assert.match(range, /KVPV_FAR_STANDOFF\?\.min/);
});
