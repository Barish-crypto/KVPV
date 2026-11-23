import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { initialize } from '../esm/modules/08-range-evidence.mjs';

// Burst used to bypass KVPV_TH_POLICY outright: `thAllowed = burstActive || ...`.
// A burst fight therefore cast one heavy Tuyet Hoc every ~120 ms (12 zero-cooldown
// basics at a 10 ms ask floor) — roughly 8 active animations per second, which is
// what made the client stutter. Burst must keep the damage-ordered sweep but
// respect a wall-clock floor between two actives.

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

// Actives 1001-1008 are ready; 8005 is a ready zero-cooldown basic so the sweep
// has somewhere to go while the burst gap is closed.
function readySelector() {
  const readyAt = Date.now() - 1;
  return {
    _rtt: [1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008].map(id => [id, readyAt]),
    _wet: [[8005, readyAt]],
    _Tet: -1,
    _Net: 1
  };
}

const pick = rows => Number(rows[0][0]);

function freshPace() {
  return { cursor: 0, basicCursor: 0, weave: true, basicStreak: 0, lastAt: -Infinity, pending: null };
}

function sweep(w, selector, pace) {
  w.KVPV_PLAYER_ASK_AT = -Infinity;
  pace.pending = null;
  return w.KVPV_MAP_SKILL_SWEEP(selector, pace, pick);
}

test('burst gap is a bounded, configurable wall-clock floor', () => {
  const w = installGlobals();
  initialize();
  const policy = w.KVPV_COMBO_POLICY;

  assert.equal(policy.status().burst30s.thGapMs, 1500, 'burst must ship with a client-safe default gap');

  assert.equal(policy.configure({ burst: { thGapMs: 2500 } }).burst30s.thGapMs, 2500);
  assert.equal(policy.configure({ burst: { enabled: true } }).burst30s.thGapMs, 2500, 'enabling burst must not reset the gap');

  for (const bad of [{ thGapMs: 100 }, { thGapMs: 40000 }, { thGapMs: 1500.5 }, { thGapMs: 'fast' }]) {
    let threw = false;
    try { policy.configure({ burst: bad }); } catch { threw = true; }
    assert.equal(threw, true, `burst.thGapMs must reject ${JSON.stringify(bad)}`);
  }
});

test('a committed burst active closes the gate: the next weave falls back to a basic', () => {
  const w = installGlobals();
  initialize();
  w.KVPV_COMBO_POLICY.configure({ source: 'native', cadence: 1, burst: { enabled: true, windowMs: 30000, thGapMs: 1500 } });
  const selector = readySelector();
  w._vX = { ins: { skills: selector._rtt } };
  const pace = freshPace();

  const first = sweep(w, selector, pace);
  assert.equal(first, 1008, 'the first burst active is still the highest catalog damage row');
  assert.equal(w.KVPV_MAP_SKILL_SWEEP_COMMIT(pace, first), true);

  const afterCast = w.KVPV_COMBO_POLICY.status().burst30s;
  assert.equal(afterCast.thCasts, 1);
  assert.equal(afterCast.thGapLeftMs > 0, true, 'a fresh active must start the gap countdown');

  // cadence 1 means the very next basic re-arms the weave, exactly the shape that
  // used to produce ~8 actives per second.
  pace.weave = true;
  const second = sweep(w, selector, pace);
  assert.equal(w.KVPV_COMBO_POLICY.status().burst30s.thCasts, 1, 'the gap must block a second active');
  assert.equal(second, 8005, 'a closed burst gap must fall back to a basic, not to a wait');
  assert.equal(pace.weave, true, 'the weave must be held so the active fires as soon as the gap opens');
  assert.equal(w.KVPV_COMBO_POLICY.status().burst30s.thSkips, 1);
});

test('a held weave resumes the burst active once the gap is reconfigured open', () => {
  const w = installGlobals();
  initialize();
  w.KVPV_COMBO_POLICY.configure({ source: 'native', cadence: 1, burst: { enabled: true, windowMs: 30000, thGapMs: 1500 } });
  const selector = readySelector();
  w._vX = { ins: { skills: selector._rtt } };
  const pace = freshPace();

  const first = sweep(w, selector, pace);
  w.KVPV_MAP_SKILL_SWEEP_COMMIT(pace, first);
  pace.weave = true;
  assert.equal(sweep(w, selector, pace), 8005, 'gate closed');

  w.KVPV_COMBO_POLICY.configure({ burst: { thGapMs: 200 } });
  pace.weave = true;
  const resumed = sweep(w, selector, pace);
  assert.equal(resumed >= 1001 && resumed <= 1008, true, 'an open gate must return to a Tuyet Hoc row');
});

test('the hold counter does not inflate under a 100 Hz ask loop', () => {
  const w = installGlobals();
  initialize();
  w.KVPV_COMBO_POLICY.configure({ source: 'native', cadence: 1, burst: { enabled: true, thGapMs: 1500 } });
  const selector = readySelector();
  w._vX = { ins: { skills: selector._rtt } };
  const pace = freshPace();

  w.KVPV_MAP_SKILL_SWEEP_COMMIT(pace, sweep(w, selector, pace));
  pace.weave = true;
  for (let i = 0; i < 20; i++) sweep(w, selector, pace);
  assert.equal(w.KVPV_COMBO_POLICY.status().burst30s.thSkips, 1, 'one hold counts once regardless of tick rate');
});

test('outside burst the house rule still owns TH', () => {
  const w = installGlobals();
  initialize();
  w.KVPV_COMBO_POLICY.configure({ source: 'native', cadence: 8, burst: { enabled: false } });
  let skipped = 0;
  w.KVPV_TH_POLICY = Object.freeze({ allow: () => false, record() {}, configure() {}, status: () => ({}), skip() { skipped++; } });
  const selector = readySelector();
  w._vX = { ins: { skills: selector._rtt } };
  const pace = freshPace();

  const chosen = sweep(w, selector, pace);
  assert.equal(chosen, 8005, 'a blocked TH must still cast a basic');
  assert.equal(pace.weave, false, 'the non-burst path keeps the original weave reset');
  assert.equal(skipped, 1);
});

test('the burst order is computed once per window, not once per ask', () => {
  const source = readFileSync(new URL('../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
  const calls = source.match(/bossBurstActiveOrder\(/g) || [];
  assert.equal(calls.length, 2, 'one definition plus one cached call site');
  assert.match(source, /burstOrderCache\.key!==orderKey/);
  assert.match(source, /const burstThReady=!burstActive\|\|now-Number\(burstState\.lastThAt\|\|0\)>=comboPolicy\.burstThGapMs;/);
  assert.doesNotMatch(source, /const thAllowed=burstActive\|\|!thPolicy/, 'burst must no longer bypass the TH gap outright');
});
