import assert from 'node:assert/strict';
import test from 'node:test';
import { initialize as initializeRouterModule } from '../esm/modules/31-map-task-radar.mjs';

function setWindow(w) {
  Object.defineProperty(globalThis, 'window', { configurable: true, writable: true, value: w });
  // api.mjs reads KVPV_* from globalThis; the browser aliases it to window,
  // but the test runner needs the mirror to keep module imports isolated.
  for (const key of Object.keys(globalThis)) {
    if (key.startsWith('KVPV_') && !Object.hasOwn(w, key)) delete globalThis[key];
  }
  for (const [key, value] of Object.entries(w)) {
    if (key.startsWith('KVPV_')) {
      Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    }
  }
}

function baseWindow() {
  const calls = [];
  const modules = {
    '11-auto-tianquan.js': true,
    '17-linh-lung-th.js': true,
    '25-rune-boss.js': true,
    '29-quest-goals.js': true,
    '31-four-async-scans.js': true
  };
  const w = {
    __KVPV_OWN_ACTOR_ID: '9911',
    __KVPV_USER_UI_UNTIL: 0,
    setInterval() { return { timer: true }; },
    clearInterval() {},
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '9911', isDead: false } } },
      _$a: {
        _yo: { ins: { intoSce: [1] } },
        SceneUtil: { isCommonScene: true, curScene: 1 }
      },
      _zIt: { _FIt: { ins: { taskInfo: null } } }
    },
    _C: { _Mn: { _Cn: { currentID: 1 } } },
    KVPV: { core: { scene: { status: () => ({ tag: null }) } } },
    KVPV_V1: { timers: { setInterval() { return { timer: true }; }, clearInterval() {} } },
    KVPV_ENTRY_POLICY: { manual: false },
    KVPV_EVENT_PRIORITY: { hold: () => null },
    KVPV_BOSS_TEAM: { priority: () => false },
    KVPV_DAILY: { quickState: () => ({ job: 'rảnh', step: null }) },
    KVPV_FOUR_SCANS: {
      status: () => ({ enabled: true, lanes: {} }),
      refreshOpportunities() { calls.push('four-scans'); }
    },
    KVPV_QUEST_GOALS: {
      status: () => ({ reason: 'waiting_task' }),
      sync() { calls.push('quest-goals'); }
    },
    KVPV_FAR_SCOPE: { status: () => ({ inside: false, kind: 'OUTSIDE' }) },
    KVPV_DESKTOP_CONTROL: { status: () => ({ modules }) }
  };
  return { w, calls, modules };
}

function armTowerControllers(w, calls) {
  const state = {
    mode: 'OFF',
    tq: { requested: false },
    ll: { enabled: false, manualStopped: false },
    pv: { enabled: false }
  };
  w.KVPV_MODE = { status: () => ({ mode: state.mode }) };
  w.KVPV_TQ_AUTO_CONTROL = {
    start() { calls.push('tq'); state.tq.requested = true; },
    status: () => ({ ...state.tq })
  };
  w.KVPV_LINHLUNG_TH = {
    start() { calls.push('linh-lung'); state.ll.enabled = true; state.mode = 'BOSS_TH300_SCAN'; },
    stop() { calls.push('linh-lung-stop'); state.ll.enabled = false; state.mode = 'OFF'; },
    status: () => ({ ...state.ll })
  };
  w.KVPV_RUNE_BOSS = {
    start() { calls.push('phu-van'); state.pv.enabled = true; },
    sync() { calls.push('phu-van-sync'); },
    status: () => ({ ...state.pv })
  };
  state.reset = () => {
    state.mode = 'OFF';
    state.tq.requested = false;
    state.ll.enabled = false;
    state.ll.manualStopped = false;
    state.pv.enabled = false;
  };
  return state;
}

test('router auto-arms all three physical tower scopes', () => {
  const cases = [
    ['THIEN' + '_QUAN', 'tq', 'tq_armed'],
    ['LINH' + '_LUNG', 'linh-lung', 'tower_armed'],
    ['PHU' + '_VAN', 'phu-van', 'rune_armed']
  ];
  for (const [kind, expectedCall, reason] of cases) {
    const { w, calls } = baseWindow();
    const state = armTowerControllers(w, calls);
    w.KVPV_FAR_SCOPE.status = () => ({ inside: true, kind, current: 2201, floor: 3 });
    setWindow(w);
    initializeRouterModule();
    state.reset();
    calls.length = 0;
    const status = w.KVPV_MAP_TASK_ROUTER.dispatch({ force: true });
    assert.equal(status.reason, reason, kind);
    assert.equal(status.route.key, 'scope:' + kind);
    assert.deepEqual(calls, [expectedCall], kind);
  }
});

test('generic maps route to registered handlers, then to verified default sync', () => {
  const { w, calls } = baseWindow();
  w._C._Mn._Cn.currentID = 777;
  setWindow(w);
  initializeRouterModule();
  calls.length = 0;

  const seen = [];
  w.KVPV_MAP_TASK_ROUTER.register(777, ctx => seen.push(ctx.map));
  let status = w.KVPV_MAP_TASK_ROUTER.dispatch({ force: true });
  assert.equal(status.reason, 'handled');
  assert.equal(status.route.key, 'map:777');
  assert.deepEqual(seen, [777]);
  assert.deepEqual(calls, []);

  w.KVPV_MAP_TASK_ROUTER.unregister(777);
  status = w.KVPV_MAP_TASK_ROUTER.dispatch({ force: true });
  assert.equal(status.reason, 'controllers_synced');
  assert.deepEqual(calls, ['quest-goals', 'four-scans']);
});

test('router dedupes repeated map ticks and re-dispatches after a map change', () => {
  const { w, calls } = baseWindow();
  setWindow(w);
  initializeRouterModule();
  calls.length = 0;

  w.KVPV_MAP_TASK_ROUTER.dispatch({ force: true });
  assert.deepEqual(calls, ['quest-goals', 'four-scans']);
  w.KVPV_MAP_TASK_ROUTER.dispatch();
  assert.deepEqual(calls, ['quest-goals', 'four-scans'], 'same map must not replay tasks');

  w._C._Mn._Cn.currentID = 888;
  w.KVPV_MAP_TASK_ROUTER.dispatch();
  assert.deepEqual(calls, ['quest-goals', 'four-scans', 'quest-goals', 'four-scans']);
  assert.equal(w.KVPV_MAP_TASK_ROUTER.status().route.map, 888);
});

test('after tower entry, later ticks skip gate checks until forced', () => {
  const { w, calls } = baseWindow();
  const state = armTowerControllers(w, calls);
  w.KVPV_FAR_SCOPE.status = () => ({ inside: true, kind: 'LINH' + '_LUNG' });
  setWindow(w);
  initializeRouterModule();
  state.reset();
  calls.length = 0;

  const realNow = Date.now;
  try {
    Date.now = () => 100000;
    let status = w.KVPV_MAP_TASK_ROUTER.dispatch({ force: true });
    assert.equal(status.reason, 'tower_armed');
    assert.deepEqual(calls, ['linh-lung']);

    w.KVPV_EVENT_PRIORITY.hold = () => ({ key: 'timed_event' });
    calls.length = 0;
    Date.now = () => 104000;
    status = w.KVPV_MAP_TASK_ROUTER.dispatch();
    assert.equal(status.reason, 'already_entered', 'active same map must not re-check gates');
    assert.deepEqual(calls, [], 'no controller call on skipped tick');
    assert.equal(status.blocked, 0, 'skipped tick must not count as blocked');

    status = w.KVPV_MAP_TASK_ROUTER.dispatch({ force: true });
    assert.equal(status.reason, 'event_hold', 'force still re-checks gates');
    assert.equal(status.blocked, 1);
    assert.deepEqual(calls, []);
  } finally {
    Date.now = realNow;
  }
});

test('acknowledged Linh Lung route re-arms a stopped caster without re-checking entry gates', () => {
  const { w, calls } = baseWindow();
  const state = armTowerControllers(w, calls);
  w.KVPV_FAR_SCOPE.status = () => ({ inside: true, kind: 'LINH' + '_LUNG' });
  setWindow(w);
  initializeRouterModule();
  state.reset();
  calls.length = 0;

  const realNow = Date.now;
  try {
    Date.now = () => 100000;
    let status = w.KVPV_MAP_TASK_ROUTER.dispatch({ force: true });
    assert.equal(status.reason, 'tower_armed');
    assert.deepEqual(calls, ['linh-lung']);

    // Simulate HitRun/mode stopping on its own inside the same map. An event
    // hold is active too: the recovery path must not re-run router entry gates.
    state.ll.enabled = false;
    state.mode = 'OFF';
    w.KVPV_EVENT_PRIORITY.hold = () => ({ key: 'timed_event' });
    calls.length = 0;
    Date.now = () => 104000;
    status = w.KVPV_MAP_TASK_ROUTER.dispatch();
    assert.match(status.reason, /^same_key_rearm:/);
    assert.deepEqual(calls, ['linh-lung']);
    assert.equal(status.blocked, 0, 'recovery must not count as a blocked entry');

    state.ll.manualStopped = true;
    calls.length = 0;
    Date.now = () => 108000;
    status = w.KVPV_MAP_TASK_ROUTER.dispatch();
    assert.equal(status.reason, 'already_entered', 'manual stop stays respected');
    assert.deepEqual(calls, []);
  } finally {
    Date.now = realNow;
  }
});

test('router preserves event, manual, profile and suppression gates', () => {
  const eventCase = baseWindow();
  eventCase.w.KVPV_EVENT_PRIORITY.hold = () => ({ key: 'timed_event' });
  setWindow(eventCase.w);
  initializeRouterModule();
  let status = eventCase.w.KVPV_MAP_TASK_ROUTER.dispatch({ force: true });
  assert.equal(status.reason, 'event_hold');
  assert.equal(status.dispatches, 0);
  assert.deepEqual(eventCase.calls, []);

  const manualCase = baseWindow();
  manualCase.w.KVPV_ENTRY_POLICY.manual = true;
  setWindow(manualCase.w);
  initializeRouterModule();
  status = manualCase.w.KVPV_MAP_TASK_ROUTER.dispatch({ force: true });
  assert.equal(status.reason, 'manual_entry_policy');
  assert.equal(status.dispatches, 0);

  const profileCase = baseWindow();
  armTowerControllers(profileCase.w, profileCase.calls);
  profileCase.modules['11-auto-tianquan.js'] = false;
  profileCase.w.KVPV_FAR_SCOPE.status = () => ({ inside: true, kind: 'THIEN' + '_QUAN' });
  setWindow(profileCase.w);
  initializeRouterModule();
  status = profileCase.w.KVPV_MAP_TASK_ROUTER.dispatch({ force: true });
  assert.equal(status.reason, 'module_disabled_in_profile');
  assert.deepEqual(profileCase.calls, []);

  const suppressCase = baseWindow();
  armTowerControllers(suppressCase.w, suppressCase.calls);
  suppressCase.w.KVPV_FAR_SCOPE.status = () => ({ inside: true, kind: 'LINH' + '_LUNG' });
  setWindow(suppressCase.w);
  initializeRouterModule();
  suppressCase.calls.length = 0;
  suppressCase.w.KVPV_MAP_TASK_ROUTER.suppress('LINH' + '_LUNG');
  status = suppressCase.w.KVPV_MAP_TASK_ROUTER.dispatch({ force: true });
  assert.equal(status.reason, 'route_suppressed');
  assert.deepEqual(suppressCase.calls, []);
});
