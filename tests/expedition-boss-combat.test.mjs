import assert from 'node:assert/strict';
import test from 'node:test';
import { initialize as initializeFarScope, pvpCoordinateDistance } from '../esm/modules/00-far-scope.mjs';
import { initialize as initializeBossUnified } from '../esm/modules/09-boss-unified.mjs';
import { initialize as initializeCombatEngine } from '../esm/modules/09-combat-engine.mjs';

function installGlobals(values) {
  const previous = new Map(Object.keys(values).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(values)) {
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  }
  return () => {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  };
}

function expeditionWindow() {
  const actor = {
    property: { get: key => key === 'position' ? { x: 0, y: 0 } : null }
  };
  const boss = {
    isValid: true,
    property: {
      get: key => key === 'type' ? 1 : key === 'hp' ? [100, 100] :
        key === 'position' ? { x: 30, y: 40 } : null
    }
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '123456',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } },
      _$a: {
        SceneUtil: { curScene: 74, isCommonScene: false },
        _yo: { ins: { intoSce: [74001], isInMission: true } }
      }
    },
    _C: {
      _Mn: { _Cn: { currentID: 74001 } },
      _Ba: { instance: { getRole: () => actor } }
    },
    _ft: { _po: { ins: { getCfgById: () => [74001, 0, 0, 0, 0, 0, 0, 74] } } },
    setInterval(callback, ms) { return { callback, ms }; },
    clearInterval() {},
    setTimeout
  };
  return { window, actor, boss };
}

test('Expedition scope requires the live scene type, map, and owned actor to agree', () => {
  assert.equal(pvpCoordinateDistance({ x: 0, y: 0 }, { x: 30, y: 40 }), 50);
  assert.equal(pvpCoordinateDistance({ x: 0, y: NaN }, { x: 30, y: 40 }), null);
  const { window, actor, boss } = expeditionWindow();
  const restore = installGlobals({ window });
  try {
    initializeFarScope();
    const scope = window.KVPV_FAR_SCOPE;
    assert.deepEqual(
      { inside: scope.status().inside, kind: scope.status().kind, current: scope.status().current },
      { inside: true, kind: 'EXPEDITION', current: 74001 }
    );
    assert.equal(scope.eligible(boss), true);
    window._ft._tY = { ins: { isBoss: () => true, getCfgById: () => [0, 1, 0, 480] } };
    assert.equal(scope.expeditionFinalBoss(boss), false);
    const enemy = {
      id: 77,
      isValid: true,
      property: {
        get: key => key === 'id' ? 77 : key === 'type' ? 4 : key === 'hp' ? [100, 100] :
          key === 'position' ? { x: 30, y: 40 } : null
      }
    };
    window._Ba._n1 = { _k7: { _eet: { ins: {
      stage: 2,
      checkIsB: id => id === 77
    } } } };
    assert.equal(scope.expeditionFinalBoss(enemy), false);
    window._Ba._n1._k7._eet.ins.stage = 3;
    assert.equal(scope.expeditionFinalBoss(enemy), true);
    assert.equal(scope.expeditionCastDistance(enemy), 250);
    window._Ba._n1._k7._eet.ins.enemyInfo = [[77]];
    window._C._Ba.instance.getRole = id => Number(id) === 77 ? enemy : actor;
    assert.equal(scope.expeditionFinalTarget(), enemy);
    const monster = {
      id: 77,
      isValid: true,
      property: {
        get: key => key === 'id' ? 77 : key === 'type' ? 1 : key === 'occ' ? 9 : key === 'hp' ? [100, 100] :
          key === 'position' ? { x: 30, y: 40 } : null
      }
    };
    assert.equal(scope.expeditionCastDistance(monster), 480);
    assert.equal(scope.eligible({
      property: { get: key => key === 'type' ? 4 : key === 'hp' ? [100, 100] : key === 'position' ? { x: 1, y: 1 } : null }
    }), false);

    window._Ba._$a._yo.ins.isInMission = false;
    assert.equal(scope.status().inside, true);
    window._Ba._$a._yo.ins.intoSce[0] = 74002;
    assert.equal(scope.status().inside, false);
    window._Ba._$a._yo.ins.intoSce[0] = 74001;
    window._ft._po.ins.getCfgById = () => [74001, 0, 0, 0, 0, 0, 0, 73];
    assert.equal(scope.status().inside, false);
    window._ft._po.ins.getCfgById = () => [74001, 0, 0, 0, 0, 0, 0, 74];
    window._Ba._$a.SceneUtil.isCommonScene = true;
    assert.equal(scope.status().inside, false);
    window._Ba._$a.SceneUtil.isCommonScene = false;
    window._Ba._$a.SceneUtil.curScene = 73;
    assert.equal(scope.status().inside, false);
    window._Ba._$a.SceneUtil.curScene = 74;
    window._Ba._rJ._O$.ins.actorId = '654321';
    assert.equal(scope.status().inside, false);
  } finally {
    restore();
  }
});

test('Expedition mode activation delegates once to unified BOSS and yields to a PvP owner', () => {
  const { window } = expeditionWindow();
  const modeCalls = [];
  let verified = true;
  const farScope = {
    status: () => ({ inside: verified, kind: verified ? 'EXPEDITION' : 'OUTSIDE' }),
    eligible: () => true
  };
  window.KVPV_MODE = { status: () => ({ mode: 'OFF' }), start: mode => modeCalls.push(mode) };
  const restore = installGlobals({
    window,
    KVPV_MODE: window.KVPV_MODE,
    KVPV_FAR_SCOPE: farScope,
    KVPV_TRANH_BA_TU_PHUONG: undefined,
    KVPV_V1: { timers: { setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window) } }
  });
  try {
    initializeBossUnified();
    const boss = window.KVPV_BOSS_UNIFIED;
    boss.start('BOSS');
    assert.deepEqual(modeCalls, ['BOSS']);
    boss.stop();

    verified = false;
    assert.throws(() => boss.start('BOSS'), /not authoritatively verified/);
    verified = true;
    window.KVPV_TRANH_BA_TU_PHUONG = { status: () => ({ running: true }) };
    globalThis.KVPV_TRANH_BA_TU_PHUONG = window.KVPV_TRANH_BA_TU_PHUONG;
    assert.throws(() => boss.start('BOSS'), /yielded to active PvP owner/);
    assert.deepEqual(modeCalls, ['BOSS']);
  } finally {
    restore();
  }
});

test('Expedition final boss waits at the native PvP cast radius before a skill cast', async () => {
  const { window, actor, boss } = expeditionWindow();
  boss.id = 77;
  boss.property.get = key => key === 'id' ? 77 : key === 'type' ? 4 : key === 'hp' ? [100, 100] :
    key === 'position' ? { x: 1000, y: 0 } : null;
  actor.getComponent = key => key === '_Het' ? { target: boss, combat() {} } : key === '_Eet' ? { _rtt: [], _wet: [] } : null;
  window._d = { _Yct: { _Het: '_Het', _Eet: '_Eet', _zet: '_zet' } };
  window._Ba._n1 = { _k7: { _eet: { ins: { stage: 3, checkIsB: id => id === 77 } } } };
  const restore = installGlobals({
    window,
    KVPV_V1: { timers: { setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window) } },
    KVPV_ENTRY_POLICY: { manual: false },
    KVPV_EVENT_PRIORITY: { hold: () => false },
    KVPV_BOSS_TEAM: { priority: () => false }
  });
  try {
    initializeFarScope();
    globalThis.KVPV_FAR_SCOPE = window.KVPV_FAR_SCOPE;
    initializeCombatEngine();
    const engine = window.KVPV_COMBAT_ENGINE;
    await engine.tick();
    assert.equal(engine.status().reason, 'waiting_expedition_cast_distance');
    assert.equal(engine.status().ringReady, false);
    assert.equal(engine.status().ringGoal, 250);
    engine.stop();
  } finally {
    restore();
  }
});

test('Expedition stage 3 selects the live enemyInfo role without native selectTar', async () => {
  const { window, actor, boss } = expeditionWindow();
  boss.id = 77;
  boss.property.get = key => key === 'id' ? 77 : key === 'type' ? 4 : key === 'hp' ? [100, 100] :
    key === 'position' ? { x: 1000, y: 0 } : null;
  const combat = { target: null, setTarget(role) { this.target = role; }, combat() {} };
  actor.getComponent = key => key === '_Het' ? combat : key === '_Eet' ? { _rtt: [], _wet: [] } : null;
  window._d = { _Yct: { _Het: '_Het', _Eet: '_Eet', _zet: '_zet' } };
  window._Ba._n1 = { _k7: { _eet: { ins: { stage: 3, enemyInfo: [[77]], checkIsB: id => id === 77 } } } };
  window._C._Ba.instance.getRole = id => Number(id) === 77 ? boss : actor;
  let selected = 0;
  window._Ba._rJ._O$.ins.selectTar = () => { selected++; };
  const restore = installGlobals({
    window,
    KVPV_V1: { timers: { setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window) } },
    KVPV_ENTRY_POLICY: { manual: false },
    KVPV_EVENT_PRIORITY: { hold: () => false },
    KVPV_BOSS_TEAM: { priority: () => false }
  });
  try {
    initializeFarScope();
    globalThis.KVPV_FAR_SCOPE = window.KVPV_FAR_SCOPE;
    initializeCombatEngine();
    await window.KVPV_COMBAT_ENGINE.tick();
    assert.equal(combat.target, boss);
    assert.equal(selected, 0);
    assert.equal(window.KVPV_COMBAT_ENGINE.status().reason, 'waiting_expedition_cast_distance');
    window.KVPV_COMBAT_ENGINE.stop();
  } finally {
    restore();
  }
});

test('the general combat-engine sender stays passive in Expedition', async () => {
  const { window } = expeditionWindow();
  const restore = installGlobals({
    window,
    KVPV_V1: { timers: { setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window) } },
    KVPV_FAR_SCOPE: {
      inside: () => true,
      status: () => ({ inside: true, kind: 'EXPEDITION' })
    },
    KVPV_ENTRY_POLICY: { manual: false },
    KVPV_EVENT_PRIORITY: { hold: () => false },
    KVPV_BOSS_TEAM: { priority: () => false }
  });
  try {
    initializeCombatEngine();
    const engine = window.KVPV_COMBAT_ENGINE;
    assert.equal(engine.status().reason, 'expedition_waiting_final_boss');
    await engine.tick();
    assert.equal(engine.status().reason, 'expedition_waiting_final_boss');
    engine.stop();
  } finally {
    restore();
  }
});
