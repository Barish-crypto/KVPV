import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { initialize as initializeFarScope } from '../esm/modules/00-far-scope.mjs';
import { initialize as initializeAutoTianQuan } from '../esm/modules/11-auto-tianquan.mjs';
import { initialize as initializePhuVan } from '../esm/modules/16-phu-van-th.mjs';
import { initialize as initializeLinLung } from '../esm/modules/17-linh-lung-th.mjs';

function read(relative) {
  return readFileSync(new URL(`../${relative}`, import.meta.url), 'utf8');
}

function minimalWindow() {
  const w = {
    __KVPV_OWN_ACTOR_ID: '123456',
    setInterval() { return {}; }, clearInterval() {}, setTimeout, clearTimeout,
    console: { info() {}, warn() {}, error() {} },
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } },
      _$a: { SceneUtil: { curScene: 1, isCommonScene: true }, _yo: { ins: { intoSce: null, isInMission: false } } },
      _s3: { _ZJ: { ins: { curShowId: 0 } } },
      _Co: { _Mo: { ins: { curLv: 3, curWare: 2, auto: false } } },
      _Ic: { _aQ: { ins: { getItemCountById: () => 0 } } },
      _ke: { _Le: { instance: { curSvipLv: 0 } } }
    },
    _vX: { ins: { skills: [] } },
    _ft: {
      _h$: { ins: { getCfgByLv: () => [2201, 0, 12], getCfgByLvRow: () => [] } },
      _nY: { ins: { getSkillVariety: () => 0, getCfgBySkillIdAndLv: () => [] } },
      _po: { ins: { getCfgById: () => [] } },
      _gY: { ins: { getCfgById: () => [] } }
    },
    _et: { getSvipLimit: () => 0 },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat', _zet: 'mover' } },
    _C: { _Mn: { _Cn: { currentID: 1 } }, _Ba: { instance: { getRole: () => null } } },
    KVPV: { core: { scene: { can: () => true, acquire: () => true, renew() {}, release() {}, claim: () => true, withdraw() {} } } },
    KVPV_PLAYER_ASK_AT: -Infinity,
    KVPV_ENTRY_POLICY: { manual: false },
    KVPV_EVENT_PRIORITY: { hold: () => false },
    KVPV_COMBAT_METRICS: { create() { return { report: () => ({ current: null, completed: [] }) }; } }
  };
  Object.defineProperty(globalThis, 'window', { configurable: true, writable: true, value: w });
  return w;
}

function setGlobal(name, value) {
  Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
}

test('focus is off by default so all three far rings can run; opt-in still pauses both towers', () => {
  const w = minimalWindow();
  initializeFarScope();
  const focus = w.KVPV_TQ_FOCUS;
  assert.deepEqual(focus.status(), {
    enabled: false, linhLung: false, phuVan: false,
    blocked: { linhLung: false, phuVan: false }
  });
  assert.equal(focus.blocks('THIEN_QUAN'), false);
  assert.equal(focus.blocks('LINH_LUNG'), false);
  assert.equal(focus.blocks('PHU_VAN'), false);

  assert.deepEqual(focus.configure({ enabled: true, linhLung: false, phuVan: false }), {
    enabled: true, linhLung: false, phuVan: false,
    blocked: { linhLung: true, phuVan: true }
  });
  assert.equal(focus.blocks('THIEN_QUAN'), false);
  assert.equal(focus.blocks('LINH_LUNG'), true);
  assert.equal(focus.blocks('PHU_VAN'), true);

  focus.configure({ enabled: true, linhLung: true });
  assert.equal(focus.blocks('LINH_LUNG'), false);
  assert.equal(focus.blocks('PHU_VAN'), true);
  assert.deepEqual(focus.configure({ enabled: false }), {
    enabled: false, linhLung: true, phuVan: false,
    blocked: { linhLung: false, phuVan: false }
  });
  assert.throws(() => focus.configure({ phuVan: 'yes' }), /boolean/);
});

test('TQ focus pause cannot hide the physical Linh Lung scope from far-ring gates', () => {
  const keys = ['KVPV_LINHLUNG922', 'KVPV_LINHLUNG_TH'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  try {
    const w = minimalWindow();
    w._Ba._$a._yo.ins = { intoSce: [2201, 0, 0, 1], isInMission: true };
    w._Ba._$a.SceneUtil.isCommonScene = false;
    w._C._Mn._Cn.currentID = 2201;
    w._Ba._tQ = { _$Y: { ins: { finishLevel: 0 } } };
    w._ft._u$ = { ins: { getCfgByLv: () => [2201] } };
    w.KVPV_LINHLUNG922 = { status: () => ({ pendingFloor: 1 }) };
    // This is exactly what TQ focus leaves behind: the tower module is paused,
    // but the actor is still standing inside the map.
    w.KVPV_LINHLUNG_TH = { enabled: false };
    setGlobal('KVPV_LINHLUNG922', w.KVPV_LINHLUNG922);
    setGlobal('KVPV_LINHLUNG_TH', w.KVPV_LINHLUNG_TH);

    initializeFarScope();
    const scope = w.KVPV_FAR_SCOPE.status();
    assert.equal(scope.inside, true);
    assert.equal(scope.kind, 'LINH_LUNG', 'map position must win over the paused module');
    assert.doesNotMatch(read('esm/modules/00-far-scope.mjs'), /ll\.inside&&__getKVPV2\(\)\?\.enabled!==false/);
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('Phù Văn focus pause still arms the far-ring profile on an already-loaded Thiên Quan tab', () => {
  const w = minimalWindow();
  initializeFarScope();
  w.KVPV_TQ_FOCUS.configure({ enabled: true, linhLung: false, phuVan: false });
  w.KVPV_FAR_SCOPE = { status: () => ({ kind: 'THIEN_QUAN', inside: true }) };
  let armed = 0;
  const interleaved = [];
  w.KVPV_MODE = { armTianQuan() { armed++; }, syncMap() {}, stop() {} };
  w.KVPV_TH300 = {
    setTianQuanFiveBasics: () => ({ enabled: true, available: true }),
    setTianQuanMpackExtras() {}, setTianQuanTuyetHoc() {},
    setBasicAnimationSpeed() {}, setScanInterval() {},
    setInterleaved(...args) { interleaved.push(args); }, setBurst() {}
  };
  setGlobal('KVPV_MODE', w.KVPV_MODE);
  setGlobal('KVPV_TH300', w.KVPV_TH300);
  setGlobal('KVPV_FAR_SCOPE', w.KVPV_FAR_SCOPE);

  initializePhuVan();
  assert.equal(w.__KVPV_PHUVAN_FOCUS_SKIPPED, true, 'Phù Văn entry remains paused');
  assert.equal(armed, 1, 'Thiên Quan watcher is still armed');
  assert.ok(interleaved.some(args => args[0] === true && args[1] === 306));
});

test('Linh Lung and Phù Văn entry paths honor the temporary focus toggle', () => {
  const w = minimalWindow();
  initializeFarScope();
  w.KVPV_TQ_FOCUS.configure({ enabled: true, linhLung: false, phuVan: false });
  let towerStarts = 0;
  let armed = 0;
  w.KVPV_LINHLUNG922 = { start() { towerStarts++; return { ok: true }; }, stop() {} };
  w.KVPV_MODE = { armTianQuan() { armed++; }, syncMap() {}, stop() {} };
  w.KVPV_TH300 = {
    setTianQuanFiveBasics: () => ({ enabled: true, available: true }),
    setTianQuanMpackExtras() {}, setTianQuanTuyetHoc() {},
    setBasicAnimationSpeed() {}, setScanInterval() {}, setInterleaved() {}, setBurst() {}
  };
  w.KVPV_V1 = { timers: { setInterval() { return {}; }, clearInterval() {} }, diagnostics: { record() {} } };
  setGlobal('KVPV_MODE', w.KVPV_MODE);
  setGlobal('KVPV_TH300', w.KVPV_TH300);
  setGlobal('KVPV_FAR_SCOPE', w.KVPV_FAR_SCOPE);
  setGlobal('KVPV_V1', w.KVPV_V1);

  initializeLinLung();
  const status = w.KVPV_LINHLUNG_TH.status();
  assert.equal(status.focusOff, true);
  assert.equal(status.enabled, false);
  w.KVPV_LINHLUNG_TH.start({ targetFloor: 1 });
  assert.equal(towerStarts, 0, 'no Linh Lung tower start while focus is on');
  assert.equal(armed, 0, 'no far-mode arm for Linh Lung while focus is on');

  w.KVPV_TQ_FOCUS.configure({ enabled: false });
  assert.equal(w.KVPV_LINHLUNG_TH.status().enabled, true, 'restore hook re-arms Linh Lung');

  const rune = read('esm/modules/25-rune-boss.mjs');
  assert.match(rune, /if\(pauseForFocus\(\)\)return;/);
  assert.match(rune, /function start\(\)\{if\(focusOff\(\)\)/);
  assert.match(rune, /S\.reason='tq_focus_off'/);
});

test('Thiên Quan presses tự vượt at 3 waves, never at 2, with native auto as authority', () => {
  const w = minimalWindow();
  const timers = [];
  w.KVPV_V1 = {
    timers: {
      setInterval(fn) { timers.push(fn); return { id: timers.length }; },
      clearInterval() {}
    },
    diagnostics: { record() {} }
  };
  w.KVPV_MODE = { armTianQuan() {}, stop() { return { stopped: true }; } };
  w.KVPV_TH300 = {
    setTianQuanFiveBasics: () => ({ enabled: true, available: true }),
    setTianQuanMpackExtras() {}, setTianQuanTuyetHoc() {},
    setTuyetHocPriority() {}, setTianQuanTuyetHocVisualSpeed() {},
    setTianQuanBasicVisualSpeed() {}, setBasicAnimationSpeed() {},
    setScanInterval() {}, setInterleaved() {}, setBurst() {}
  };
  w._Ba._Co._Mo.ins.curWare = 2;
  initializeFarScope();
  w.KVPV_FAR_SCOPE = { status: () => ({ kind: 'THIEN_QUAN', inside: true, floor: 3 }) };
  setGlobal('KVPV_MODE', w.KVPV_MODE);
  setGlobal('KVPV_TH300', w.KVPV_TH300);
  setGlobal('KVPV_FAR_SCOPE', w.KVPV_FAR_SCOPE);
  setGlobal('KVPV_V1', w.KVPV_V1);

  initializeAutoTianQuan();
  const control = w.KVPV_TQ_AUTO_CONTROL;
  const stage = w._Ba._Co._Mo.ins;
  control.start();
  const tick = () => timers.forEach(fn => fn());

  assert.equal(stage.auto, false, '2 waves must not press tự vượt');
  assert.equal(control.status().waveGate, 3);
  assert.equal(control.status().reason, 'waiting_3_waves');

  stage.curWare = 3;
  tick();
  assert.equal(stage.auto, true, '3 waves press the native tự vượt flag');
  assert.equal(control.status().presses, 1);
  assert.equal(control.status().reason, 'pressed');

  tick();
  assert.equal(control.status().presses, 1, 'native auto is idempotent');

  stage.auto = false;
  stage.curWare = 2;
  tick();
  assert.equal(control.status().presses, 1, 'the next floor still waits for 3');

  stage.curWare = 3;
  tick();
  assert.equal(control.status().presses, 2);

  assert.equal(control.stop().stopped, true);
  assert.equal(control.status().requested, false);
});

test('Thiên Quan enters from the common scene at 3 waves instead of waiting inside the map', () => {
  const w = minimalWindow();
  const timers = [];
  w.KVPV_V1 = {
    timers: {
      setInterval(fn) { timers.push(fn); return { id: timers.length }; },
      clearInterval() {}
    },
    diagnostics: { record() {} }
  };
  w.KVPV_MODE = { armTianQuan() {}, stop() { return { stopped: true }; } };
  w.KVPV_TH300 = {
    setTianQuanFiveBasics: () => ({ enabled: true, available: true }),
    setTianQuanMpackExtras() {}, setTianQuanTuyetHoc() {},
    setTuyetHocPriority() {}, setTianQuanTuyetHocVisualSpeed() {},
    setTianQuanBasicVisualSpeed() {}, setBasicAnimationSpeed() {},
    setScanInterval() {}, setInterleaved() {}, setBurst() {}
  };
  w.KVPV_DAILY = { tuVuotCanRun: () => true };
  w.KVPV_ENTRY_POLICY = { manual: false };
  w.KVPV_FAR_SCOPE = { status: () => ({ kind: 'OUTSIDE', inside: false }) };
  w._Ba._Co._Mo.ins.curWare = 2;
  setGlobal('KVPV_MODE', w.KVPV_MODE);
  setGlobal('KVPV_TH300', w.KVPV_TH300);
  setGlobal('KVPV_FAR_SCOPE', w.KVPV_FAR_SCOPE);
  setGlobal('KVPV_DAILY', w.KVPV_DAILY);
  setGlobal('KVPV_V1', w.KVPV_V1);

  initializeAutoTianQuan();
  const control = w.KVPV_TQ_AUTO_CONTROL;
  const stage = w._Ba._Co._Mo.ins;
  control.start();
  const tick = () => timers.forEach(fn => fn());

  assert.equal(stage.auto, false, '2 waves must not enter');
  assert.equal(control.status().entries, 0);
  assert.equal(control.status().reason, 'waiting_3_waves');

  stage.curWare = 3;
  tick();
  assert.equal(stage.auto, true, '3 waves set the native stage-auto flag from the common scene');
  assert.equal(control.status().entries, 1);
  assert.equal(control.status().presses, 0, 'inside-map auto-press is separate from entry');
  assert.equal(control.status().reason, 'entry_pressed');

  tick();
  assert.equal(control.status().entries, 1, 'native auto is idempotent');

  stage.auto = false;
  w.KVPV_EVENT_PRIORITY.hold = () => ({ key: 'diet_tho_hao' });
  tick();
  assert.equal(stage.auto, false, 'a priority event still blocks entry');
  assert.equal(control.status().reason, 'event_hold');
});
