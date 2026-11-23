import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { initialize } from '../esm/modules/08-range-evidence.mjs';
import { combatBurstWindow } from '../esm/modules/00-combat-metrics.mjs';
import { bossBurstActiveOrder } from '../esm/modules/08-range-evidence.mjs';
import { SKILL_CATALOG_ACTIVE_ORDER } from '../esm/data/skill-catalog.generated.mjs';
import { SKILL_CATALOG_API } from '../esm/data/skill-catalog-api.mjs';

function installGlobals() {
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
    KVPV_PLAYER_ASK_AT: -Infinity
  };
  Object.defineProperty(globalThis, 'window', { configurable: true, writable: true, value: w });
  return w;
}

test('burst active order ranks ready Tuyet Hoc by client damage multiplier', () => {
  const order = bossBurstActiveOrder([1001, 1004, 1008, 1008], SKILL_CATALOG_ACTIVE_ORDER, SKILL_CATALOG_API.damageOf);
  assert.deepEqual(order, [1008, 1004, 1001]);
  assert.equal(order.length, 3, 'duplicate skill rows must not be cast twice');
});

test('combo policy exposes opt-in 30s burst and validates its configuration', () => {
  const w = installGlobals();
  initialize();
  const policy = w.KVPV_COMBO_POLICY;
  const initial = policy.status();
  assert.equal(initial.burst30s.enabled, false, 'burst must remain opt-in outside Linh Lung');
  assert.equal(initial.burst30s.windowMs, 30000);
  assert.deepEqual(initial.burst30s.activeOrderTop, SKILL_CATALOG_ACTIVE_ORDER.slice(0, 16));

  const enabled = policy.configure({ burst: { enabled: true } });
  assert.equal(enabled.burst30s.enabled, true);
  assert.equal(enabled.burst30s.active, false, 'a fresh policy has no encounter window yet');

  for (const bad of [
    { burst: { enabled: 'yes' } },
    { burst: { windowMs: 1000 } },
    { burst: { activeOrder: [1008, 1008] } },
    { burst: { activeOrder: [3022] } }
  ]) {
    let threw = false;
    try { policy.configure(bad); } catch { threw = true; }
    assert.equal(threw, true, 'invalid burst configuration must be rejected');
  }
});

test('native source picks the highest-damage ready active inside the burst window', () => {
  const w = installGlobals();
  initialize();
  w.KVPV_COMBO_POLICY.configure({ source: 'native', cadence: 8, burst: { enabled: true, windowMs: 30000 } });
  const now = Date.now(), readyAt = now - 1;
  const selector = {
    _rtt: [1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008].map(id => [id, readyAt]),
    _wet: [], _Tet: -1, _Net: 1
  };
  w._vX = { ins: { skills: selector._rtt } };
  const pace = { cursor: 0, basicCursor: 0, weave: true, basicStreak: 0, lastAt: -Infinity, pending: null };
  const pick = rows => Number(rows[0][0]);

  w.KVPV_PLAYER_ASK_AT = -Infinity;
  const chosen = w.KVPV_MAP_SKILL_SWEEP(selector, pace, pick);
  assert.equal(chosen, 1008, 'runtime ascending order must yield to catalog damage order in burst');
  assert.equal(w.KVPV_MAP_SKILL_SWEEP_COMMIT(pace, chosen), true);
  assert.equal(w.KVPV_COMBO_POLICY.status().burst30s.casts, 1);
});

test('combat metrics reports direct damage only inside the first 30s', () => {
  const report = {
    startedAt: 1000,
    endedAt: 40000,
    castEvents: [{ id: 1008, at: 1005 }, { id: 1001, at: 31000 }],
    damageEvents: [{ id: 1008, damage: 300, at: 1010 }, { id: 1008, damage: 200, at: 31000 }]
  };
  const burst = combatBurstWindow(report, 30000);
  assert.equal(burst.windowMs, 30000);
  assert.equal(burst.elapsedMs, 30000);
  assert.equal(burst.complete, true);
  assert.equal(burst.casts, 1, 'a cast after the window must not count');
  assert.equal(burst.matchedDamage, 300, 'damage after the window must not count');
  assert.equal(burst.bySkill.length, 1);
  assert.deepEqual(burst.bySkill[0], { id: 1008, casts: 1, hits: 1, matchedDamage: 300 });
});

test('Linh Lung wrapper no longer arms burst — it only forces it off', () => {
  const source = readFileSync(new URL('../esm/modules/17-linh-lung-th.mjs', import.meta.url), 'utf8');
  assert.match(source, /burst:\{enabled:false\}/);
  assert.doesNotMatch(source, /burst:\{enabled:true/, 'the tower must never enable burst on start()');
  assert.match(source, /burst30s:W\.KVPV_COMBO_POLICY/, 'status still reports the burst block (off)');
});

test('no automatic path turns burst back on', () => {
  const tianquan = readFileSync(new URL('../esm/modules/11-auto-tianquan.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(tianquan, /setBurst\?\.\(true\)/, 'the Thiên Quan profile must not enable the batch burst');
  assert.match(tianquan, /setBurst\?\.\(false\)/, 'it should actively force the batch burst off');

  const sweep = readFileSync(new URL('../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
  // With burst disabled the per-ask window bookkeeping must be skipped entirely:
  // scene()/stageOcc()/identity() plus a template string on every ask is real work
  // for a feature that is now off everywhere.
  assert.match(sweep, /const burstOn=comboPolicy\.burstEnabled===true;/);
  assert.match(sweep, /if\(burstOn\)\{\n      bKey=/);
  assert.match(sweep, /const comboPolicy=\{[\s\S]*?burstEnabled:false,/, 'burst must stay off by default');
});
