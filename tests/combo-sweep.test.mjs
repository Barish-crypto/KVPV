import assert from 'node:assert/strict';
import test from 'node:test';
import { initialize } from '../esm/modules/08-range-evidence.mjs';

// Install a minimal window so module 08 can initialize and expose the sweep.
function installGlobals() {
  const intervals = [];
  const w = {
    __KVPV_OWN_ACTOR_ID: '123456',
    setInterval(cb, ms) { const t = { cb, ms }; intervals.push(t); return t; },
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
  return { w, intervals };
}

test('combo policy exposes strongest default and validates configuration', () => {
  const { w } = installGlobals();
  initialize();
  const policy = w.KVPV_COMBO_POLICY;
  assert.ok(policy, 'combo policy must be installed');

  const status = policy.status();
  assert.equal(status.cadence, 3);
  assert.deepEqual(status.basicOrder, [8005, 8004, 8002, 8003, 8001]);
  assert.equal(status.useReadyRowsOnly, true);
  assert.equal(status.nativeCooldownPreserved, true);

  let threw = false;
  try { policy.configure({ cadence: 0 }); } catch { threw = true; }
  assert.equal(threw, true, 'cadence below 1 must be rejected');

  threw = false;
  try { policy.configure({ basicOrder: [8001, 8002, 8003, 8004, 8004] }); } catch { threw = true; }
  assert.equal(threw, true, 'duplicate basic order must be rejected');

  const changed = policy.configure({ cadence: 4, basicOrder: [8001, 8003, 8005, 8002, 8004] });
  assert.equal(changed.cadence, 4);
  assert.deepEqual(changed.basicOrder, [8001, 8003, 8005, 8002, 8004]);
});

test('skill sweep offers strongest ready basic first and passes the real ready row', () => {
  const { w } = installGlobals();
  initialize();
  w.KVPV_COMBO_POLICY.configure({ cadence: 3, basicOrder: [8005, 8004, 8002, 8003, 8001] });

  const now = Date.now();
  const readyAt = now - 10;
  // All five basics ready; sweep must choose 8005 first (strongest observed).
  const selector = {
    _rtt: [[8001, readyAt], [8002, readyAt], [8003, readyAt], [8004, readyAt], [8005, readyAt]],
    _wet: [], _Tet: -1, _Net: 1
  };
  const rowsSeen = [];
  const pick = (rows, common, mode) => { rowsSeen.push({ rows: rows.map(r => [...r]), mode }); return Number(rows[0][0]); };
  const pace = { cursor: 0, basicCursor: 0, weave: false, basicStreak: 0, lastAt: -Infinity, pending: null };
  w.KVPV_PLAYER_ASK_AT = -Infinity;

  const chosen = w.KVPV_MAP_SKILL_SWEEP(selector, pace, pick);
  assert.equal(chosen, 8005, 'strongest basic must be selected first');
  assert.equal(rowsSeen.length, 1);
  assert.equal(rowsSeen[0].mode, 1);
  assert.equal(rowsSeen[0].rows[0][1], readyAt, 'basic must carry its real ready timestamp');
  assert.notEqual(rowsSeen[0].rows[0][1], 0, 'basic must not be forged to a zero cooldown row');
  assert.equal(pace.basicCursor, 1);

  // Second ask: skip a skill whose row is cooling. Clear the 40ms pending reuse.
  w.KVPV_PLAYER_ASK_AT = -Infinity;
  pace.pending = null;
  selector._rtt = [[8001, readyAt], [8002, readyAt], [8003, readyAt], [8004, readyAt], [8005, now + 5000]];
  const second = w.KVPV_MAP_SKILL_SWEEP(selector, pace, pick);
  assert.equal(second, 8002, 'cooling 8005 must be excluded; strongest ready skill next');
});
