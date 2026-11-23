import assert from 'node:assert/strict';
import test from 'node:test';
import { initialize } from '../esm/modules/08-range-evidence.mjs';

function installGlobals(report = { current: null, completed: [] }) {
  const w = {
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
    KVPV_COMBAT_METRICS: {
      create() {
        return { report: () => report };
      }
    }
  };
  Object.defineProperty(globalThis, 'window', { configurable: true, writable: true, value: w });
  Object.defineProperty(globalThis, 'KVPV_COMBAT_METRICS', { configurable: true, writable: true, value: w.KVPV_COMBAT_METRICS });
  return w;
}

function fixedNow(value, fn) {
  const original = Date.now;
  Date.now = () => value;
  try { return fn(); } finally { Date.now = original; }
}

test('burst measurement validates mode and only switches the existing burst flag', () => {
  const w = installGlobals();
  initialize();
  const policy = w.KVPV_COMBO_POLICY;
  const before = policy.status();

  const native = policy.measureStart('native-1', { mode: 'native' });
  assert.equal(native.current.mode, 'native');
  assert.equal(policy.status().burst30s.enabled, false);

  const burst = policy.measureStart('burst-1', { mode: 'burst' });
  assert.equal(burst.current.mode, 'burst');
  assert.equal(policy.status().burst30s.enabled, true);

  assert.throws(() => policy.measureStart('x', { mode: 'custom' }), /native or burst/);
  assert.throws(() => policy.measureStart('x', { windowMs: 1000 }), /5000\.\.300000/);

  const after = policy.status();
  assert.equal(after.source, before.source);
  assert.equal(after.cadence, before.cadence);
  assert.deepEqual(after.basicOrder, before.basicOrder);
  assert.deepEqual(after.thOrder, before.thOrder);
  assert.equal(w.KVPV_PLAYER_ASK_AT, -Infinity);
});

test('measureStop records only the first 30s of matched direct damage', () => {
  const report = {
    current: {
      key: 'boss-a',
      startedAt: 1000000,
      endedAt: 1030000,
      castEvents: [{ id: 1008, at: 1000010 }, { id: 1001, at: 1030000 }],
      damageEvents: [
        { id: 1008, damage: 300, at: 1000020 },
        { id: 1008, damage: 200, at: 1030000 }
      ]
    },
    completed: []
  };
  const w = installGlobals(report);
  initialize();
  const policy = w.KVPV_COMBO_POLICY;

  const run = fixedNow(1000000, () => {
    policy.measureStart('burst-a', { mode: 'burst' });
    return policy.measureStop();
  });

  assert.equal(run.matchedDamage, 300, 'the cast at the cutoff must not count');
  assert.equal(run.casts, 1);
  assert.equal(run.complete, true);
  assert.equal(run.comparable, true);
  assert.equal(run.lateStartMs, 0);
  assert.equal(run.burstEnabledAtStop, true);
  assert.deepEqual(run.bySkill, [{ id: 1008, casts: 1, hits: 1, matchedDamage: 300 }]);
  assert.equal(policy.measurements().runs.length, 1);
  assert.equal(policy.measurements().current, null);
});

test('measureCompare reports a burst win only from two comparable 30s runs', () => {
  const report = { current: null, completed: [] };
  const w = installGlobals(report);
  initialize();
  const policy = w.KVPV_COMBO_POLICY;

  fixedNow(2000000, () => {
    report.current = {
      key: 'native-boss',
      startedAt: 2000000,
      endedAt: 2030000,
      castEvents: [{ id: 1008, at: 2000010 }],
      damageEvents: [{ id: 1008, damage: 200, at: 2000020 }]
    };
    policy.measureStart('native-boss', { mode: 'native' });
    policy.measureStop();

    report.current = {
      key: 'burst-boss',
      startedAt: 2000000,
      endedAt: 2030000,
      castEvents: [{ id: 1008, at: 2000010 }],
      damageEvents: [{ id: 1008, damage: 300, at: 2000020 }]
    };
    policy.measureStart('burst-boss', { mode: 'burst' });
    policy.measureStop();
  });

  const compare = policy.measureCompare();
  assert.equal(compare.native.comparable, 1);
  assert.equal(compare.burst.comparable, 1);
  assert.equal(compare.native.bestMatchedDamage, 200);
  assert.equal(compare.burst.bestMatchedDamage, 300);
  assert.equal(compare.comparison.damageDelta, 100);
  assert.equal(compare.comparison.winner, 'burst');
  assert.equal(compare.comparison.damageRatio, 1.5);
});

test('a late or incomplete measurement is stored but excluded from comparison', () => {
  const report = {
    current: {
      key: 'late-boss',
      startedAt: 3000000,
      endedAt: 3010000,
      castEvents: [{ id: 1008, at: 3000010 }],
      damageEvents: [{ id: 1008, damage: 500, at: 3000020 }]
    },
    completed: []
  };
  const w = installGlobals(report);
  initialize();
  const policy = w.KVPV_COMBO_POLICY;

  const run = fixedNow(3000000, () => {
    policy.measureStart('late', { mode: 'burst' });
    return policy.measureStop();
  });

  assert.equal(run.complete, false);
  assert.equal(run.comparable, false);
  assert.equal(policy.measureCompare().comparison, null);
  assert.equal(w.KVPV_PLAYER_ASK_AT, -Infinity);
});
