import assert from 'node:assert/strict';
import test from 'node:test';
import { initialize } from '../esm/modules/09-combat-engine.mjs';

test('combat polling stays on a one-second floor across idle, target-ready, and cast-ready states', async () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_ENTRY_POLICY', 'KVPV_EVENT_PRIORITY', 'KVPV_BOSS_TEAM'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const intervals = [];
  let cooldown = true;
  let selected = 0;
  let selectedSkill = 1001;
  let casts = 0;
  const target = { property: { get: key => key === 'type' ? 1 : key === 'hp' ? [100, 100] : null } };
  const skill = {
    _rtt: [[1001, Date.now() - 1]],
    _wet: [],
    _Tet: -1,
    _Net: 1,
    property: { get: () => 0 },
    selectSkill() { selected++; return selectedSkill; }
  };
  const combat = {
    target,
    isValidRange: () => true,
    isCooldown: () => cooldown,
    combat() { casts++; }
  };
  const role = { getComponent: type => type === 'skill' ? skill : type === 'combat' ? combat : null };

  // Monotonic clock to control the shared ask gap (10ms by default)
  const realNow = Date.now;
  let clock = realNow();

  const window = {
    __KVPV_OWN_ACTOR_ID: '123456',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } },
      _$a: { SceneUtil: { curScene: 1 } },
      _s3: { _ZJ: { ins: { curShowId: 0 } } }
    },
    _C: { _Mn: { _Cn: { currentID: 42 } }, _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat', _zet: 'mover' } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV: { core: { scene: { combat: { claim: () => true } } } },
    KVPV_ASK_GAP_MS: 10,
    KVPV_MAP_SKILL_SWEEP: (skillObj, _sweep) => {
      if (cooldown) return -1;
      // Check if selectedSkill is ready in _rtt (past timestamp)
      const rtt = skillObj?._rtt;
      if (Array.isArray(rtt)) {
        for (const row of rtt) {
          if (Array.isArray(row) && Number(row[0]) === selectedSkill && Number(row[1]) <= clock) {
            return selectedSkill;
          }
        }
        return -1; // selectedSkill not ready in rtt
      }
      return selectedSkill;
    },
    KVPV_MAP_SKILL_SWEEP_COMMIT: (_sweep, _chosen) => true,
    KVPV_GAP_SKILL_RETREAT: () => {},
    setInterval(callback, ms) { const timer = { callback, ms }; intervals.push(timer); return timer; },
    clearInterval() {},
    setTimeout
  };

  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { timers: {
      setInterval: window.setInterval.bind(window),
      clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { inside: () => true, status: () => ({ kind: 'BOSS' }) } },
    KVPV_ENTRY_POLICY: { configurable: true, writable: true, value: { manual: false } },
    KVPV_EVENT_PRIORITY: { configurable: true, writable: true, value: { hold: () => false } },
    KVPV_BOSS_TEAM: { configurable: true, writable: true, value: { priority: () => false } }
  });

  function advance(ms) { clock += ms; }
  function tickWithClock(ms = 200) {
    advance(ms);
    return engine.tick();
  }

  let engine;

  try {
    Date.now = () => clock;
    initialize();
    engine = window.KVPV_COMBAT_ENGINE;

    // Initial state: cooldown=true, sweep returns -1 → waiting
    assert.equal(engine.status().reason, 'waiting_ready_skill_thuong_or_tuyet_hoc');
    assert.equal(engine.status().pollIntervalMs, 1000);
    assert.equal(casts, 0);

    // Tick with cooldown=false: should cast selectedSkill (1001, Tuyet Hoc)
    cooldown = false;
    await tickWithClock();
    assert.equal(engine.status().reason, 'native_cast_requested');
    assert.equal(engine.status().pollIntervalMs, 1000);
    assert.equal(casts, 1);

    // Switch to basic skill 8001 and tick past ask_gap
    selectedSkill = 8001;
    skill._rtt = [[8001, clock - 1]];
    await tickWithClock();
    assert.equal(engine.status().lastSkill, 8001);
    // Basic skills no longer get a millisecond re-arm; every state uses 1000ms.
    assert.equal(engine.status().pollIntervalMs, 1000);

    // Cooldown back on: sweep returns -1, but ask gap not yet met → ask_gap
    cooldown = true;
    await tickWithClock(); // 200ms advance, past ask_gap → sweep returns -1
    assert.equal(engine.status().reason, 'waiting_ready_skill_thuong_or_tuyet_hoc');
    assert.equal(engine.status().pollIntervalMs, 1000);

    // Non-basic Tuyet Hoc skill
    selectedSkill = 1002;
    skill._rtt = [[1001, clock + 10], [1002, clock - 1]];
    cooldown = false;
    await tickWithClock();
    assert.equal(engine.status().lastSkill, 1002);
    assert.equal(engine.status().reason, 'native_cast_requested');
    // 1002 is not in basicSkillIds, but the poll floor is shared.
    assert.equal(engine.status().pollIntervalMs, 1000);

    // Future-only skill → sweep returns -1 (no ready skill)
    skill._rtt = [[1001, clock + 20]];
    await tickWithClock();
    assert.equal(engine.status().reason, 'waiting_ready_skill_thuong_or_tuyet_hoc');
    assert.equal(engine.status().pollIntervalMs, 1000);

    // Scheduler lag detection via interval callback
    cooldown = true;
    intervals[intervals.length - 1].callback();
    advance(1200);
    intervals[intervals.length - 1].callback();
    advance(40);
    intervals[intervals.length - 1].callback();
    assert.ok(engine.status().schedulerLagMs > 0);

    // Leave boss scope
    globalThis.KVPV_FAR_SCOPE.inside = () => false;
    await tickWithClock();
    assert.equal(engine.status().reason, 'outside_boss_scope');
    assert.equal(engine.status().pollIntervalMs, 1000);
    engine.stop();
  } finally {
    Date.now = realNow;
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});
