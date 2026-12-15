'use strict';
// Controlled runtime console for the generated KVPV bundle.
// Boots KVPV_V1_FULL.js with minimal game globals, captures console output,
// window.KVPV_INIT_ERRORS and timer-callback exceptions, then drives fake
// timers so recurring module work is exercised without a live game session.

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const DEFAULT_BUNDLE = 'KVPV_V1_FULL.js';

function makeHarness(options = {}) {
  const bundlePath = path.resolve(ROOT, options.bundle || DEFAULT_BUNDLE);
  const source = fs.readFileSync(bundlePath, 'utf8');
  const actor = String(options.actor || '10228867268946');

  const consoleRecords = [];
  const uncaught = [];
  let now = Number(options.startMs || 1_700_000_000_000);
  let nextHandle = 1;
  const jobs = new Map();
  let booted = false;

  const capture = level => (...args) => {
    const message = args.map(a => {
      try { return typeof a === 'string' ? a : JSON.stringify(a); }
      catch (_) { return String(a); }
    }).join(' ');
    const record = { level, message };
    if (level === 'error' && typeof sandbox !== 'undefined') {
      record.deps = {
        actor: sandbox.__KVPV_OWN_ACTOR_ID,
        daily: typeof sandbox.KVPV_DAILY?.quickState,
        v8: typeof sandbox.KVPV_V8?.toggle,
        events13: typeof sandbox.KVPV_EVENTS13?.status,
        events24: typeof sandbox.KVPV_EVENTS24?.status,
        events25: typeof sandbox.KVPV_EVENTS25?.status
      };
    }
    consoleRecords.push(record);
  };
  const consoleStub = {
    log: capture('log'), info: capture('info'), warn: capture('warn'),
    error: capture('error'), debug: capture('debug'), table: capture('table'),
    trace: capture('trace'), dir: capture('dir'), group: capture('group'),
    groupEnd: capture('groupEnd'), clear: capture('clear'), assert: capture('assert'),
    count: capture('count'), time: capture('time'), timeEnd: capture('timeEnd')
  };

  const scenario = String(options.scenario || '').toUpperCase();
  const linhLong = scenario === 'LINH_LUNG';
  const thienQuan = scenario === 'THIEN_QUAN';
  const phuVan = scenario === 'PHU_VAN';
  const mission = options.inMission === true || linhLong || thienQuan || phuVan;
  const farScene = linhLong ? 7301 : thienQuan ? 2995 : phuVan ? 2201 : 1;
  const farFloor = 139;
  const storageData = new Map();
  const localStorageStub = {
    getItem: k => (storageData.has(String(k)) ? storageData.get(String(k)) : null),
    setItem: (k, v) => { storageData.set(String(k), String(v)); },
    removeItem: k => { storageData.delete(String(k)); },
    clear: () => { storageData.clear(); },
    key: i => Array.from(storageData.keys())[Number(i)] ?? null,
    get length() { return storageData.size; }
  };

  const documentStub = {
    hidden: false,
    visibilityState: 'visible',
    hasFocus: () => true,
    addEventListener() {}, removeEventListener() {},
    querySelector: () => null, querySelectorAll: () => [],
    getElementById: () => null,
    createElement: () => ({ style: {}, setAttribute() {}, appendChild() {} }),
    body: { appendChild() {}, removeChild() {} },
    documentElement: { style: {} }
  };

  const sandbox = {
    console: consoleStub,
    localStorage: localStorageStub,
    document: documentStub,
    addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true,
    postMessage() {},
    navigator: { userAgent: 'kvpv-runtime-harness', language: 'vi-VN' },
    location: { href: 'about:blank', hostname: 'localhost' },
    performance: { now: () => now },
    WebAssembly,
    atob: input => Buffer.from(String(input), 'base64').toString('binary'),
    btoa: input => Buffer.from(String(input), 'binary').toString('base64'),
    TextEncoder, TextDecoder, Uint8Array, ArrayBuffer, DataView,
    URL, URLSearchParams, AbortController, AbortSignal, Event, CustomEvent,
    MutationObserver: class MutationObserver { observe() {} disconnect() {} takeRecords() { return []; } },
    ResizeObserver: class ResizeObserver { observe() {} unobserve() {} disconnect() {} },
    fetch: () => Promise.reject(new Error('network disabled in runtime harness')),
    queueMicrotask: fn => { try { fn(); } catch (e) { uncaught.push({ source: 'microtask', message: String(e?.stack || e) }); } },
    setInterval: (fn, delay, ...args) => {
      const handle = nextHandle++;
      const delayMs = Math.max(0, Number(delay) || 0);
      jobs.set(handle, { handle, kind: 'interval', fn, delay: delayMs, args, next: now + delayMs });
      return handle;
    },
    setTimeout: (fn, delay, ...args) => {
      const handle = nextHandle++;
      const delayMs = Math.max(0, Number(delay) || 0);
      jobs.set(handle, { handle, kind: 'timeout', fn, delay: delayMs, args, next: now + delayMs });
      return handle;
    },
    clearInterval: handle => { jobs.delete(handle); },
    clearTimeout: handle => { jobs.delete(handle); },
    Date: class extends Date {
      constructor(...args) { super(...(args.length ? args : [now])); }
      static now() { return now; }
    },
    _Ba: {
      ...(options.sceneRpc ? { _sst: { _Cht: { inst: {
        rqEtScene(...args) { sandbox.__KVPV_HARNESS_SCENE_CALLS.push(args); return true; },
        checkEnterScene() { return true; }
      } } } } : {}),
      _rJ: { _O$: { ins: {
        actorId: actor, isDead: false, hp: 100, maxHp: 100, level: 100,
        selectTar(type, mode) {
          sandbox.__KVPV_HARNESS_SELECTS.push({ type, mode, at: Date.now() });
          return true;
        }
      } } },
      _$a: {
        _yo: {
          ins: {
            intoSce: [mission ? farScene : 1],
            isInMission: mission
          }
        },
        SceneUtil: {
          isCommonScene: !mission,
          curScene: mission ? farScene : 1
        }
      },
      _tQ: { _$Y: { ins: { finishLevel: farFloor - 1 } } },
      ...(phuVan ? { _IH: { _ZY: { inst: { currLv: farFloor, finishLv: farFloor - 1 } } } } : {}),
      _Co: { _Mo: { ins: { curLv: farFloor, curScene: mission ? farScene : 1, scene: 1 } } }
    },
    _C: {
      _Ba: {
        instance: {
          getRole: id => (sandbox.__KVPV_HARNESS_ROLE ||= {
            id: String(id ?? actor), actorId: actor,
            on() {}, off() {},
            property: { get: key => ({
              position: { x: 0, y: 0 },
              hp: [100, 100]
            }[key] ?? null) },
            getComponent(key) {
              if (key === sandbox._d?._Yct?._Het) return sandbox.__KVPV_HARNESS_COMBAT;
              if (key === sandbox._d?._Yct?._zet) return sandbox.__KVPV_HARNESS_MOVER;
              if (key === sandbox._d?._Yct?._Eet) return sandbox.__KVPV_HARNESS_SKILL;
              return null;
            }
          })
        }
      }
    },
    _d: {
      _Yct: {
        _Het: class CombatComponent {
          isValidRange() { return true; }
          cast() {}
          getAction() { return null; }
        },
        _Eet: class SkillComponent {},
        _zet: class MoveComponent {
          stop() {}
          moveTo() {}
          getMovePoint() { return null; }
        },
        _uft: { isFlying: () => false }
      }
    },
    _ot: { ins: { tick: () => 0, actorId: actor } },
    _et: { ins: { tick: () => 0, getList: () => [] } },
    _ft: {
      _u$: {
        ins: {
          getCfgByLv: n => [scenario === 'LINH_LUNG' ? farScene : n],
          maxLv: 500,
          getMapId: () => 1,
          getSceneId: () => 1
        }
      },
      _tY: { ins: { isBoss: () => true } },
      _wZ: { ins: { getCfgByLv: n => [n] } },
      // Thiên Quan combat maps are type 35; Linh Lung uses the tower config.
      _po: { ins: { getCfgById: () => [0, 0, 0, 0, 0, 0, 0, thienQuan ? 35 : 1] } },
      _h$: { ins: { getCfgByLv: () => [1], occ: () => 99 } },
      getRole: () => ({}),
      getMapInfo: () => ({ id: 1 })
    },
    _Sa: { svrTime: () => now, svrTimeMs: () => now, time: () => now },
    __KVPV_HARNESS: true
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.top = sandbox;
  sandbox.parent = sandbox;

  const bossTarget = {
    isValid: true,
    id: '9900001',
    name: 'Boss ' + (scenario === 'LINH_LUNG' ? 'Linh Lung' : 'Thien Quan'),
    property: { get: key => ({
      type: 1,
      occ: 99,
      hp: [1000, 1000],
      id: '9900001',
      name: 'Boss',
      position: { x: scenario ? 307 : 10, y: 0 }
    }[key] ?? null) }
  };
  sandbox.__KVPV_HARNESS_COMBAT = {
    target: scenario ? bossTarget : null,
    property: { get: () => null },
    isValidTarget: () => scenario ? true : false,
    combat(skill) { sandbox.__KVPV_HARNESS_CASTS.push(skill); },
    _fut: 0
  };
  sandbox.__KVPV_HARNESS_CASTS = [];
  sandbox.__KVPV_HARNESS_MOVES = [];
  sandbox.__KVPV_HARNESS_SELECTS = [];
  sandbox.__KVPV_HARNESS_SCENE_CALLS = [];
  sandbox.__KVPV_HARNESS_MOVER = {
    stop() {}, moveTo(x, y) { sandbox.__KVPV_HARNESS_MOVES.push({ x, y }); },
    getMovePoint: () => null, running: () => false, _fut: 0
  };
  sandbox.__KVPV_HARNESS_SKILL = {
    addSkill() {}, useSkill() {},
    _rtt: options.stallSkill ? [] : [[8005, 0, 0]],
    _wet: options.stallSkill ? [] : [[8005, 0, 0]],
    _f7t(active, common, mode) {
      if (options.stallSkill && !sandbox.__KVPV_HARNESS_SKILL_READY) return -1;
      return Number((Array.isArray(active) && active[0]?.[0]) || -1);
    }
  };

  const context = vm.createContext(sandbox, {
    name: 'kvpv-runtime-console',
    codeGeneration: { strings: false, wasm: true }
  });

  function boot() {
    if (booted) return report();
    booted = true;
    try {
      vm.runInContext(source, context, { filename: bundlePath, timeout: 30_000 });
    } catch (error) {
      uncaught.push({ source: 'boot', message: String(error?.stack || error) });
    }
    return report();
  }

  function invoke(label, fn) {
    try {
      const value = fn();
      return { label, ok: true, value: value && typeof value === 'object' ? JSON.parse(JSON.stringify(value)) : value };
    } catch (error) {
      const message = String(error?.stack || error);
      uncaught.push({ source: 'invoke:' + label, message });
      return { label, ok: false, error: message };
    }
  }

  function driveFarRing() {
    const calls = [];
    calls.push(invoke('farScope.status', () => sandbox.KVPV_FAR_SCOPE?.status?.()));
    calls.push(invoke('mode.start', () => sandbox.KVPV_MODE?.start?.('BOSS_SKILL_SCAN')));
    if (thienQuan) calls.push(invoke('tq.arm', () => sandbox.KVPV_TQ_AUTO_CONTROL?.start?.()));
    calls.push(invoke('linhLung.arm', () => sandbox.KVPV_LINHLUNG_TH?.request?.() ?? sandbox.KVPV_LINHLUNG_TH?.start?.()));
    calls.push(invoke('skillPackage.status', () => sandbox.KVPV_SKILL_PACKAGE_PLAYER?.status?.(false)));
    calls.push(invoke('hitrun.status', () => sandbox.KVPV_HITRUN_AUTO?.status?.()));
    calls.push(invoke('mode.status', () => sandbox.KVPV_MODE?.status?.()));
    return calls;
  }

  function advance(stepMs = 100, maxSteps = 100) {
    let fired = 0;
    for (let step = 0; step < maxSteps; step++) {
      now += stepMs;
      const due = Array.from(jobs.values()).filter(job => job.next <= now);
      for (const job of due) {
        if (job.kind === 'interval') {
          job.next = now + job.delay;
        } else {
          jobs.delete(job.handle);
        }
        try {
          job.fn(...job.args);
        } catch (error) {
          uncaught.push({ source: String(job.fn?.name || 'timer'), message: String(error?.stack || error) });
        }
        fired++;
        if (fired > 20_000) return { fired, truncated: true };
      }
    }
    return { fired, truncated: false };
  }

  // timers registered with setTimeout are stored without their handle on the
  // job when created; patch through a cleanup pass so they can be removed.
  function report() {
    const initErrors = sandbox.KVPV_INIT_ERRORS || {};
    return {
      build: sandbox.__KVPV_LIVE_BUILD?.id || null,
      runtimeReady: sandbox.KVPV_V1?.version || null,
      moduleSet: Array.isArray(sandbox.__KVPV_RUNTIME_MODULE_SET) ? sandbox.__KVPV_RUNTIME_MODULE_SET.length : 0,
      initErrors: { ...initErrors },
      uncaught: uncaught.slice(),
      console: consoleRecords.slice(),
      activeJobs: jobs.size,
      casts: Array.isArray(sandbox.__KVPV_HARNESS_CASTS) ? sandbox.__KVPV_HARNESS_CASTS.slice() : [],
      moves: Array.isArray(sandbox.__KVPV_HARNESS_MOVES) ? sandbox.__KVPV_HARNESS_MOVES.slice() : [],
      selects: Array.isArray(sandbox.__KVPV_HARNESS_SELECTS) ? sandbox.__KVPV_HARNESS_SELECTS.slice() : [],
      sceneCalls: Array.isArray(sandbox.__KVPV_HARNESS_SCENE_CALLS) ? sandbox.__KVPV_HARNESS_SCENE_CALLS.slice() : [],
      errors: [
        ...Object.entries(initErrors).map(([module, message]) => ({ source: 'init:' + module, message })),
        ...uncaught.map(item => ({ source: item.source, message: item.message })),
        ...consoleRecords.filter(r => r.level === 'error').map(r => ({ source: 'console.error', message: r.message }))
      ]
    };
  }

  function applyBossProps() {
    bossTarget.property.get = key => ({
      type: 1,
      occ: bossTarget.__harnessOcc ?? 99,
      hp: bossTarget.__harnessHp ?? [1000, 1000],
      id: bossTarget.__harnessId ?? '9900001',
      name: 'Boss',
      position: { x: bossTarget.__harnessX ?? (scenario ? 307 : 10), y: 0 }
    }[key] ?? null);
  }

  function setBossDistance(distance) {
    bossTarget.__harnessX = Number(distance);
    bossTarget.__harnessHp = [1000, 1000];
    applyBossProps();
  }

  function setBossHp(current, max) {
    bossTarget.__harnessHp = [current, max];
    applyBossProps();
  }

  function setBossGeneration(id, occ = 99) {
    bossTarget.__harnessId = String(id);
    bossTarget.__harnessOcc = Number(occ);
    applyBossProps();
  }

  function injectSkills() {
    sandbox.__KVPV_HARNESS_SKILL_READY = true;
    sandbox.__KVPV_HARNESS_SKILL._rtt = [[8005, 0, 0]];
    sandbox.__KVPV_HARNESS_SKILL._wet = [[8005, 0, 0]];
  }

  return { sandbox, context, boot, advance, invoke, driveFarRing, injectSkills,
    setBossHp, setBossDistance, setBossGeneration, report };
}

function run(options = {}) {
  const harness = makeHarness(options);
  const bootReport = harness.boot();
  const calls = options.scenario ? harness.driveFarRing() : [];
  const drive = harness.advance(options.stepMs ?? 100, options.steps ?? 100);
  const report = harness.report();
  return { ...report, calls, drive, bootBuild: bootReport.build, bootErrors: bootReport.errors.length };
}

module.exports = { makeHarness, run };

if (require.main === module) {
  const result = run({ steps: Number(process.argv[2] || 100), stepMs: Number(process.argv[3] || 100) });
  console.log(JSON.stringify({
    build: result.build, runtimeReady: result.runtimeReady, moduleSet: result.moduleSet,
    calls: result.calls, drive: result.drive, initErrors: result.initErrors,
    uncaught: result.uncaught, errorCount: result.errors.length,
    errors: result.errors.slice(0, 40),
    consoleTail: result.console.slice(-20)
  }, null, 2));
  process.exitCode = result.errors.length ? 1 : 0;
}
