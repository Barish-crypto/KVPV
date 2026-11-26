import assert from 'node:assert/strict';
import test from 'node:test';
import { initialize as initializeCombatEngine } from '../esm/modules/09-combat-engine.mjs';
import { initialize as initializeMaThan } from '../esm/modules/09-tq-ma-than.mjs';
import { initialize as initializeTransform } from '../esm/modules/13-transform-skills.mjs';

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

test('transformed native skills run in the three towers without bypassing native checks', async () => {
  const keys = [
    'window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_ENTRY_POLICY',
    'KVPV_EVENT_PRIORITY', 'KVPV_BOSS_TEAM', 'KVPV_TRANSFORM10'
  ];
  const intervals = [];
  const allowedSkillId = 91001;
  const unsupportedSkillId = 91002;
  let scopeKind = 'LINH_LUNG';
  let rowSkillId = allowedSkillId;
  let selectedSkillId = allowedSkillId;
  let cooldown = true;
  let selected = 0;
  const casts = [];
  const actor = {
    property: { get: key => key === 'position' ? { x: 0, y: 0 } : null }
  };
  const target = {
    property: {
      get: key => key === 'type' ? 1 : key === 'hp' ? [100, 100] :
        key === 'position' ? { x: 307, y: 0 } : null
    }
  };
  const skill = {
    _Net: 0,
    _rtt: [],
    _wet: [],
    _Tet: -1,
    property: { get: () => 0 },
    selectSkill() { selected++; return selectedSkillId; }
  };
  const combat = {
    target,
    isValidRange: () => true,
    isCooldown: () => cooldown,
    combat(id) { casts.push(id); }
  };
  const role = { property: actor.property, getComponent: type => type === 'skill' ? skill : type === 'combat' ? combat : null };
  const transformManager = {
    curShowId: 7,
    getTransformingSkills: () => ({ skills: [[rowSkillId, Date.now() - 1]], comSkills: [] })
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '123456',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } },
      _$a: { SceneUtil: { curScene: 1 } },
      _s3: { _ZJ: { ins: transformManager } }
    },
    _C: { _Mn: { _Cn: { currentID: 42 } }, _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat', _zet: 'mover' } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV: { core: { scene: { combat: { claim: () => true } } } },
    KVPV_MAP_SKILL_SWEEP: () => selectedSkillId,
    KVPV_MAP_SKILL_SWEEP_COMMIT: () => true,
    KVPV_GAP_SKILL_RETREAT: () => {},
    KVPV_PLAYER_ASK_AT: -Infinity,
    KVPV_ASK_GAP_MS: 100,
    setInterval(callback, ms) { const timer = { callback, ms }; intervals.push(timer); return timer; },
    clearInterval() {},
    setTimeout
  };
  const restore = installGlobals({
    window,
    KVPV_V1: { timers: {
      setInterval: window.setInterval.bind(window),
      clearInterval: window.clearInterval.bind(window)
    } },
    KVPV_FAR_SCOPE: {
      inside: () => true,
      status: () => ({ inside: true, kind: scopeKind })
    },
    KVPV_ENTRY_POLICY: { manual: false },
    KVPV_EVENT_PRIORITY: { hold: () => false },
    KVPV_BOSS_TEAM: { priority: () => false },
    KVPV_TRANSFORM10: {
      isEnabled: () => true,
      transformed: () => true,
      skills: () => [{ id: allowedSkillId, name: 'current native form skill' }],
      has: id => Number(id) === allowedSkillId
    }
  });

  const realNow = Date.now;
  let clock = realNow();

  try {
    Date.now = () => clock;
    const advance = (ms) => { clock += ms; };
    initializeCombatEngine();
    const engine = window.KVPV_COMBAT_ENGINE;
    assert.equal(engine.status().reason, 'native_cooldown');
    assert.equal(selected, 0);
    assert.deepEqual(casts, []);

    cooldown = false;
    for (scopeKind of ['LINH_LUNG', 'PHU_VAN', 'THIEN_QUAN']) {
      selectedSkillId = allowedSkillId;
      rowSkillId = allowedSkillId;
      advance(200); // past ask_gap_100
      await engine.tick();
      assert.equal(engine.status().reason, 'native_cast_requested');
    }
    assert.equal(selected, 3);
    assert.deepEqual(casts, [allowedSkillId, allowedSkillId, allowedSkillId]);

    rowSkillId = unsupportedSkillId;
    selectedSkillId = unsupportedSkillId;
    advance(200);
    await engine.tick();
    assert.equal(engine.status().reason, 'native_skill_not_enabled');
    assert.equal(selected, 3);
    assert.equal(casts.length, 3);

    target.property.get = key => key === 'type' ? 1 : key === 'hp' ? [100, 100] :
      key === 'position' ? { x: 300, y: 0 } : null;
    rowSkillId = allowedSkillId;
    selectedSkillId = allowedSkillId;
    advance(200);
    await engine.tick();
    assert.equal(engine.status().reason, 'waiting_distance_310');
    assert.equal(selected, 3);
    assert.equal(casts.length, 3);
    engine.stop();
  } finally {
    Date.now = realNow;
    restore();
  }
});

test('Ma Than transformation works outside tower scopes and avoids duplicate requests', () => {
  const keys = [
    'window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_TH300',
    'KVPV_ENTRY_POLICY', 'KVPV_EVENT_PRIORITY', 'KVPV_TQ_MA_THAN',
    'KVPV_TRANSFORM10'
  ];
  const intervals = [];
  let manual = false;
  let transformRequests = 0;
  const actorId = '123456';
  let targetType = 1;
  const combat = {
    target: { property: { get: key => key === 'type' ? targetType : null } },
    isValidTarget: () => true,
    isValidRange: () => true,
    isCooldown: () => false
  };
  const role = { getComponent: type => type === 'combat' ? combat : null };
  const nativeTransform = {
    curStrength: 0,
    curFightShowId: 1,
    curShowId: 0,
    sendTrans: false,
    isTransforming: () => false,
    huanhuaList: () => ({ 1: true })
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: actorId,
    _Ba: {
      _rJ: { _O$: { ins: { actorId, isDead: false } } },
      _s3: {
        _ZJ: { ins: nativeTransform },
        _Kyt: { ins: { Transforming() { transformRequests++; nativeTransform.sendTrans = true; } } }
      },
      _Do: { _Ho: { inst: { getFcIsOpen: () => true } } }
    },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Het: 'combat' } },
    _ft: { _gY: { ins: { getCfgById: () => [0, 0, [100]] } } },
    setInterval(callback, ms) { const timer = { callback, ms }; intervals.push(timer); return timer; },
    clearInterval() {},
    setTimeout
  };
  const restore = installGlobals({
    window,
    KVPV_V1: { timers: {
      setInterval: window.setInterval.bind(window),
      clearInterval: window.clearInterval.bind(window)
    } },
    KVPV_FAR_SCOPE: undefined,
    KVPV_TH300: undefined,
    KVPV_ENTRY_POLICY: { get manual() { return manual; } },
    KVPV_EVENT_PRIORITY: { hold: () => false },
    KVPV_TQ_MA_THAN: undefined,
    KVPV_TRANSFORM10: undefined
  });

  try {
    initializeMaThan();
    const maThan = window.KVPV_TQ_MA_THAN;
    assert.equal(maThan.status().scope, true);
    nativeTransform.curStrength = 100;
    manual = true;
    maThan.tick();
    assert.equal(maThan.status().reason, 'manual_combat');
    assert.equal(transformRequests, 0);

    manual = false;
    maThan.tick();
    assert.equal(transformRequests, 1);
    assert.equal(maThan.status().reason, 'native_transform_requested');

    maThan.stop();

    let maThanScope = true;
    globalThis.KVPV_TQ_MA_THAN = { status: () => ({ enabled: true, scope: maThanScope }) };
    const timerCountBeforeTransform = intervals.length;
    initializeTransform();
    const transformTimer = intervals.slice(timerCountBeforeTransform).find(timer => timer.ms === 100);
    assert.ok(transformTimer);
    transformTimer.callback();
    assert.equal(window.KVPV_TRANSFORM10.status().activationReason, 'delegated_ma_than_transform');
    assert.equal(transformRequests, 1);

    // After delegation, Ma Than is no longer in scope — the transform module
    // should proceed to its own native transform request instead of re-delegating.
    maThanScope = false;
    targetType = 0;
    nativeTransform.sendTrans = false;
    transformTimer.callback();
    assert.equal(window.KVPV_TRANSFORM10.status().activationReason, 'native_transform_requested');
    assert.equal(transformRequests, 2);
    window.KVPV_TRANSFORM10.stop();
  } finally {
    restore();
  }
});
