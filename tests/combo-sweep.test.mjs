import assert from 'node:assert/strict';
import test from 'node:test';
import { initialize } from '../esm/modules/08-range-evidence.mjs';
import {SKILL_CATALOG_ACTIVE_ORDER,SKILL_CATALOG_BASIC_IDS,SKILL_CATALOG_DEFAULT_BASIC_ORDER} from '../esm/data/skill-catalog.generated.mjs';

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
  assert.equal(status.source, 'native');
  assert.ok(status.nativeBase, 'native runtime order telemetry must be exposed');
  assert.equal(status.cadence, 12);
  assert.deepEqual(status.basicOrder, SKILL_CATALOG_DEFAULT_BASIC_ORDER, 'custom fallback must start from the catalog default roster');
  assert.deepEqual(status.jumpSkillIds, [8006], 'jump 8006 must be advertised by combo policy');
  assert.deepEqual(status.thOrder, SKILL_CATALOG_ACTIVE_ORDER, 'TH fallback must follow the full catalog order');
  assert.equal(status.catalog.basicCount, SKILL_CATALOG_BASIC_IDS.length);
  assert.ok(SKILL_CATALOG_BASIC_IDS.includes(8006), 'catalog basic roster must keep the client jump skill');
  assert.equal(status.useReadyRowsOnly, true);
  assert.equal(status.nativeCooldownPreserved, true);
  assert.deepEqual(policy.fallbackOrder('basic', [8006, 8003, 8005]), [8003, 8005, 8006], 'native fallback keeps runtime order but pushes jump last');
  assert.deepEqual(policy.fallbackOrder('th', [1005, 1008, 1002]), [1005, 1008, 1002], 'native TH fallback keeps runtime order');

  let threw = false;
  try { policy.configure({ source: 'hybrid' }); } catch { threw = true; }
  assert.equal(threw, true, 'unknown combo source must be rejected');

  threw = false;
  try { policy.configure({ cadence: 0 }); } catch { threw = true; }
  assert.equal(threw, true, 'cadence below 1 must be rejected');

  threw = false;
  try { policy.configure({ basicOrder: [8001, 8002, 8003, 8004, 8004, 8006] }); } catch { threw = true; }
  assert.equal(threw, true, 'duplicate basic order must be rejected');

  threw = false;
  try { policy.configure({ thOrder: [1001, 1002, 1003, 1004, 1005, 1006, 1007, 1007] }); } catch { threw = true; }
  assert.equal(threw, true, 'duplicate Tuyet Hoc order must be rejected');

  const changed = policy.configure({ source: 'custom', cadence: 4, basicOrder: [8001, 8003, 8005, 8002, 8004, 8006], thOrder: [1001, 1002, 1003, 1004, 1005, 1006, 1008, 1007] });
  assert.equal(changed.cadence, 4);
  assert.deepEqual(changed.basicOrder, [8001, 8003, 8005, 8002, 8004, 8006]);
  assert.deepEqual(changed.thOrder, [1001, 1002, 1003, 1004, 1005, 1006, 1008, 1007]);
  assert.deepEqual(policy.fallbackOrder('basic', [8003, 8005]), changed.basicOrder, 'custom source restores configured order');
});

test('Tuyet Hoc sweep follows verified client damage order, not ascending id', () => {
  const { w } = installGlobals();
  initialize();
  w.KVPV_COMBO_POLICY.configure({ source: 'custom' });
  const now = Date.now();
  const selector = {
    _rtt: [1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008].map(id => [id, now - 1]),
    _wet: [], _Tet: -1, _Net: 1
  };
  w._vX = { ins: { skills: selector._rtt } };
  const pick = (rows) => Number(rows[0][0]);
  const pace = { cursor: 0, basicCursor: 0, weave: true, basicStreak: 0, lastAt: -Infinity, pending: null };
  w.KVPV_PLAYER_ASK_AT = -Infinity;

  assert.equal(w.KVPV_MAP_SKILL_SWEEP(selector, pace, pick), 1008);
  pace.pending = null;
  w.KVPV_PLAYER_ASK_AT = -Infinity;
  assert.equal(w.KVPV_MAP_SKILL_SWEEP(selector, pace, pick), 1007);
});

test('controller-supplied ranking reorders only ready native rows', () => {
  const { w } = installGlobals();
  initialize();
  const now = Date.now();
  const readyAt = now - 10;
  const selector = {
    _rtt: [[8001, readyAt], [8002, readyAt], [8003, readyAt], [8004, readyAt], [8005, readyAt]],
    _wet: [], _Tet: -1, _Net: 1
  };
  const pick = (rows) => Number(rows[0][0]);
  const pace = { cursor: 0, basicCursor: 0, weave: false, basicStreak: 0, lastAt: -Infinity, pending: null };
  const options = { rankBasic: (ids) => ids.slice().sort((a, b) => b - a) };
  w.KVPV_PLAYER_ASK_AT = -Infinity;

  assert.equal(w.KVPV_MAP_SKILL_SWEEP(selector, pace, pick, options), 8005);
  pace.pending = null;
  pace.basicCursor = 0;
  w.KVPV_PLAYER_ASK_AT = -Infinity;
  assert.equal(w.KVPV_MAP_SKILL_SWEEP(selector, pace, pick, { rankBasic: (ids) => ids.slice() }), 8001);
});

test('skill sweep offers strongest ready basic first and passes the real ready row', () => {
  const { w } = installGlobals();
  initialize();
  w.KVPV_COMBO_POLICY.configure({ source: 'custom', cadence: 3, basicOrder: [8005, 8004, 8002, 8003, 8001] });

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

test('jump 8006 joins the combo when opted in and arms the 310-ring recovery gate', () => {
  const { w } = installGlobals();
  initialize();
  w.KVPV_COMBO_POLICY.configure({ source: 'custom', basicOrder: [8005, 8004, 8002, 8003, 8001, 8006], jumpInBasic: true });
  const now = Date.now(), readyAt = now - 10;
  const selector = {
    _rtt: [[8001, readyAt], [8002, readyAt], [8003, readyAt], [8004, readyAt], [8005, readyAt], [8006, readyAt]],
    _wet: [], _Tet: -1, _Net: 1
  };
  const pick = (rows, common, mode) => Number(rows[0][0]);
  const pace = { cursor: 0, basicCursor: 0, weave: false, basicStreak: 0, lastAt: -Infinity, pending: null };
  const seen = [];
  for (let i = 0; i < 6; i++) {
    w.KVPV_PLAYER_ASK_AT = -Infinity;
    pace.pending = null;
    seen.push(w.KVPV_MAP_SKILL_SWEEP(selector, pace, pick));
  }
  assert.deepEqual(seen, [8005, 8004, 8002, 8003, 8001, 8006], 'jump must appear after the five basics');

  assert.equal(w.KVPV_GAP_SKILL_RETREAT(null, { id: 'boss' }, 8006), true, '8006 must arm gap retreat');
  w.KVPV_PLAYER_ASK_AT = -Infinity;
  pace.pending = null;
  assert.equal(w.KVPV_MAP_SKILL_SWEEP(selector, pace, pick), -1, 'no new skill until back on the 310 ring');
});

test('jump 8006 stays out of the automatic basic pool by default', () => {
  const { w } = installGlobals();
  initialize();
  w.KVPV_COMBO_POLICY.configure({ source: 'custom', basicOrder: [8005, 8004, 8002, 8003, 8001, 8006] });
  const now = Date.now(), readyAt = now - 10;
  const selector = {
    _rtt: [[8001, readyAt], [8002, readyAt], [8003, readyAt], [8004, readyAt], [8005, readyAt], [8006, readyAt]],
    _wet: [], _Tet: -1, _Net: 1
  };
  const pick = (rows) => Number(rows[0][0]);
  const pace = { cursor: 0, basicCursor: 0, weave: false, basicStreak: 0, lastAt: -Infinity, pending: null };
  const seen = [];
  for (let i = 0; i < 6; i++) {
    w.KVPV_PLAYER_ASK_AT = -Infinity;
    pace.pending = null;
    seen.push(w.KVPV_MAP_SKILL_SWEEP(selector, pace, pick));
  }
  assert.deepEqual(seen, [8005, 8004, 8002, 8003, 8001, 8005], 'jump must not break the basic cycle');
  const jump = w.KVPV_COMBO_POLICY.status().jump;
  assert.equal(jump.inBasic, false);
  assert.ok(jump.jumpSkips > 0, 'the filtered jump must be visible in status');
});

test('native source uses runtime row order as fallback and excludes jump by default', () => {
  const { w } = installGlobals();
  initialize();
  w.KVPV_COMBO_POLICY.configure({ source: 'native', cadence: 8 });
  const now = Date.now(), readyAt = now - 10;
  const selector = {
    _rtt: [[8003, readyAt], [8005, readyAt], [8006, readyAt], [8004, readyAt]],
    _wet: [], _Tet: -1, _Net: 1
  };
  const pick = (rows) => Number(rows[0][0]);
  const pace = { cursor: 0, basicCursor: 0, weave: false, basicStreak: 0, lastAt: -Infinity, pending: null };
  const seen = [];
  for (let i = 0; i < 4; i++) {
    w.KVPV_PLAYER_ASK_AT = -Infinity;
    pace.pending = null;
    seen.push(w.KVPV_MAP_SKILL_SWEEP(selector, pace, pick));
  }
  assert.deepEqual(seen, [8003, 8005, 8004, 8003], 'runtime row order is the fallback; 8006 is filtered out');
  const status = w.KVPV_COMBO_POLICY.status();
  assert.deepEqual(status.nativeBase.basic, [8003, 8005, 8006, 8004]);
  assert.equal(status.nativeBase.fallback, false);
});

test('native Tuyet Hoc order follows runtime rows instead of configured thOrder', () => {
  const { w } = installGlobals();
  initialize();
  const now = Date.now(), readyAt = now - 10;
  const selector = {
    _rtt: [[1005, readyAt], [1008, readyAt], [1002, readyAt]],
    _wet: [], _Tet: -1, _Net: 1
  };
  w._vX = { ins: { skills: selector._rtt } };
  const pick = (rows) => Number(rows[0][0]);
  const pace = { cursor: 0, basicCursor: 0, weave: true, basicStreak: 0, lastAt: -Infinity, pending: null };
  w.KVPV_PLAYER_ASK_AT = -Infinity;
  assert.equal(w.KVPV_MAP_SKILL_SWEEP(selector, pace, pick), 1005, 'native row order wins over custom thOrder');
  assert.deepEqual(w.KVPV_COMBO_POLICY.status().nativeBase.th, [1005, 1008, 1002]);
});

test('an empty native capture keeps the last known order and only flags fallback', () => {
  const { w } = installGlobals();
  initialize();
  w.KVPV_COMBO_POLICY.configure({ source: 'native', cadence: 8 });
  const now = Date.now(), readyAt = now - 10;
  const selector = {
    _rtt: [[8003, readyAt], [8005, readyAt], [8006, readyAt]],
    _wet: [], _Tet: -1, _Net: 1
  };
  assert.equal(w.KVPV_COMBO_POLICY.captureRows(selector), true);
  assert.deepEqual(w.KVPV_COMBO_POLICY.status().nativeBase.basic, [8003, 8005, 8006]);

  assert.equal(w.KVPV_COMBO_POLICY.captureRows({ _rtt: [], _wet: [] }), false);
  const status = w.KVPV_COMBO_POLICY.status();
  assert.equal(status.nativeBase.fallback, true, 'empty selector must be visible as fallback');
  assert.deepEqual(status.nativeBase.basic, [8003, 8005, 8006], 'one empty capture must not wipe the last native order');
});

test('native capture observes Holy Relic proc rows without adding them to the combo', () => {
  const { w } = installGlobals();
  initialize();
  w.KVPV_COMBO_POLICY.configure({ source: 'native', cadence: 8 });
  const now = Date.now();
  const selector = {
    _rtt: [[3021, now - 1], [3022, now - 1], [3032, now - 1]],
    _wet: [], _Tet: -1, _Net: 1
  };

  w.KVPV_COMBO_POLICY.captureRows(selector);
  let status = w.KVPV_COMBO_POLICY.status();
  assert.deepEqual(status.nativeHoly.children, [3022, 3032]);
  assert.deepEqual(status.nativeHoly.parents, [3021]);
  assert.equal(status.nativeHoly.seen['3022'].count, 1);
  assert.equal(status.nativeHoly.seen['3032'].count, 1);
  assert.equal(status.nativeBase.basic.includes(3022) || status.nativeBase.basic.includes(3032), false,
    'proc rows must not become combo basics');
  assert.equal(status.nativeBase.th.includes(3022) || status.nativeBase.th.includes(3032), false,
    'proc rows must not become Tuyet Hoc');

  w.KVPV_COMBO_POLICY.captureRows(selector);
  status = w.KVPV_COMBO_POLICY.status();
  assert.equal(status.nativeHoly.seen['3022'].count, 1, 'one visible window must count once');

  w.KVPV_COMBO_POLICY.captureRows({ _rtt: [], _wet: [] });
  status = w.KVPV_COMBO_POLICY.status();
  assert.deepEqual(status.nativeHoly.children, []);
  assert.equal(status.nativeHoly.seen['3022'].count, 1, 'history survives after the proc row disappears');

  assert.deepEqual(w.KVPV_COMBO_POLICY.resetNativeHoly().seen, {}, 'observer must be resettable for a fresh watch');
});

test('Holy Relic telemetry also captures while Ma Than transform owns the sweep', () => {
  const { w } = installGlobals();
  initialize();
  w.KVPV_COMBO_POLICY.configure({ source: 'native', cadence: 8 });
  const now = Date.now(), readyAt = now - 10;
  const selector = {
    _rtt: [[3021, readyAt], [3022, readyAt], [3032, readyAt]],
    _wet: [], _Tet: -1, _Net: 1
  };
  w._Ba._s3._ZJ.ins.curShowId = 1;
  w._Ba._s3._ZJ.ins.getTransformingSkills = () => ({ skills: [], comSkills: [] });
  w.KVPV_TRANSFORM10 = { isEnabled: () => true, transformed: () => true, has: () => false };
  const pace = { cursor: 0, basicCursor: 0, weave: false, basicStreak: 0, lastAt: -Infinity, pending: null };

  assert.equal(w.KVPV_MAP_SKILL_SWEEP(selector, pace, () => 3022), -1,
    'transform mode with no form skills must not synthesize a cast');
  const status = w.KVPV_COMBO_POLICY.status();
  assert.deepEqual(status.nativeHoly.children, [3022, 3032],
    'proc rows must still be observed before the transform early return');
  assert.equal(status.nativeHoly.transform, true, 'dashboard must know transform mode was active');
  assert.equal(status.nativeHoly.seen['3022'].count, 1);
});

test('Holy Relic proc tag is opt-in, bounded and cleared by one real cast', () => {
  const { w } = installGlobals();
  initialize();
  const policy = w.KVPV_COMBO_POLICY;

  let tag = policy.status().holyProcTag;
  assert.equal(tag.enabled, false, 'standoff must remain the default');
  assert.equal(policy.requestHolyProcTag().reason, 'disabled', 'request must be explicit');

  const configured = policy.configureHolyProcTag({ enabled: true, cooldownMs: 1000, timeoutMs: 5000, minGoal: 90, step: 40 });
  assert.equal(configured.enabled, true);
  assert.equal(configured.active, false, 'enable alone must not approach');

  tag = policy.requestHolyProcTag();
  assert.equal(tag.active, true);
  assert.equal(tag.attempts, 1);
  assert.equal(tag.goal, null, 'goal is fixed from the first live distance sample');
  assert.match(tag.reason, /^waiting_/, 'an active tag must name the missing sample source');
  assert.equal(policy.holyProcTagGoal(310), 270);
  assert.equal(policy.holyProcTagGoal(270), 270, 'one tag keeps a single bounded goal');
  tag = policy.status().holyProcTag;
  assert.equal(tag.samples, 2, 'status must report the acquired distance samples');
  assert.equal(tag.lastDistance, 270);
  assert.ok(tag.lastSampleAt > 0);
  assert.equal(policy.holyProcTagCast(), true);
  tag = policy.status().holyProcTag;
  assert.equal(tag.active, false);
  assert.equal(tag.casts, 1);
  assert.equal(tag.reason, 'tagged');
  assert.equal(policy.requestHolyProcTag().reason, 'cooldown', 'one tag must not loop');

  tag = policy.configureHolyProcTag({ enabled: false });
  assert.equal(tag.reason, 'disabled');
  assert.equal(policy.holyProcTagGoal(310), null, 'disabled tag must never override the 310 ring');
});

test('Holy proc tag status samples live actor/target distance without combat or keeper', () => {
  const { w } = installGlobals();
  const target = { property: { get: key => key === 'position' ? { x: 310, y: 0 } : null } };
  const combat = { target };
  const actor = {
    property: { get: key => key === 'position' ? { x: 0, y: 0 } : null },
    getComponent: key => key === 'combat' ? combat : null
  };
  w._C._Ba.instance.getRole = () => actor;
  initialize();
  const policy = w.KVPV_COMBO_POLICY;
  const realNow = Date.now;
  // Module state is shared across imports; move past the previous test's cooldown.
  Date.now = () => realNow() + 5000;
  try {
    policy.configureHolyProcTag({ enabled: true, cooldownMs: 1000, timeoutMs: 5000, minGoal: 90, step: 40 });

    const tag = policy.requestHolyProcTag();
    assert.equal(tag.active, true);
    assert.equal(tag.reason, 'approach', 'status heartbeat must acquire the first live distance sample');
    assert.equal(tag.lastDistance, 310);
    assert.equal(tag.goal, 270);
    assert.equal(tag.samples, 1);
    assert.equal(policy.status().holyProcTag.samples, 2,
      'every status poll must remain a safe distance heartbeat while the tag is active');
  } finally {
    Date.now = realNow;
  }
});

test('one ask walks a fallback chain instead of wasting the slot on a native rejection', () => {
  const { w } = installGlobals();
  initialize();
  w.KVPV_COMBO_POLICY.configure({ source: 'custom', cadence: 3, basicOrder: [8005, 8004, 8002, 8003, 8001] });
  const now = Date.now(), readyAt = now - 10;
  const selector = {
    _rtt: [[8001, readyAt], [8002, readyAt], [8003, readyAt], [8004, readyAt], [8005, readyAt]],
    _wet: [], _Tet: -1, _Net: 1
  };
  // Native selector rejects the top pick but accepts the next ready row.
  const pick = rows => Number(rows[0][0]) === 8005 ? -1 : Number(rows[0][0]);
  const pace = { cursor: 0, basicCursor: 0, weave: false, basicStreak: 0, lastAt: -Infinity, pending: null };
  const realNow = Date.now;
  // A previous test may have armed the 310-ring gap retreat; let it expire so
  // this test measures the ask chain, not the retreat gate.
  Date.now = () => realNow() + 60000;
  let chosen;
  try {
    w.KVPV_PLAYER_ASK_AT = -Infinity;
    chosen = w.KVPV_MAP_SKILL_SWEEP(selector, pace, pick);
  } finally { Date.now = realNow; }
  assert.equal(chosen, 8004, 'a rejected top pick must fall through to the next ready skill');
  assert.equal(pace.pending.id, 8004);
  assert.equal(pace.basicCursor, 2, 'cursor advances past every candidate that was tried');

  const chain = w.KVPV_COMBO_POLICY.status().askChain;
  assert.ok(chain.tries >= 2, 'fallback attempts are counted');
  assert.ok(chain.fallbacks >= 1);
  assert.equal(chain.misses, 0);
});

test('damage_first selection keeps offering the strongest ready skill', () => {
  const { w } = installGlobals();
  initialize();
  w.KVPV_COMBO_POLICY.configure({ source: 'custom', cadence: 3, basicOrder: [8005, 8004, 8002, 8003, 8001], selection: 'damage_first' });
  const now = Date.now(), readyAt = now - 10;
  const selector = {
    _rtt: [[8001, readyAt], [8002, readyAt], [8003, readyAt], [8004, readyAt], [8005, readyAt]],
    _wet: [], _Tet: -1, _Net: 1
  };
  const pick = rows => Number(rows[0][0]);
  const pace = { cursor: 0, basicCursor: 0, weave: false, basicStreak: 0, lastAt: -Infinity, pending: null };
  const seen = [];
  for (let i = 0; i < 3; i++) {
    w.KVPV_PLAYER_ASK_AT = -Infinity;
    pace.pending = null;
    seen.push(w.KVPV_MAP_SKILL_SWEEP(selector, pace, pick));
  }
  assert.deepEqual(seen, [8005, 8005, 8005], 'damage_first never rotates away from the top damage skill');
  assert.equal(w.KVPV_COMBO_POLICY.status().selection, 'damage_first');

  w.KVPV_COMBO_POLICY.configure({ selection: 'round_robin' });
  w.KVPV_PLAYER_ASK_AT = -Infinity;
  pace.pending = null;
  assert.equal(w.KVPV_COMBO_POLICY.status().selection, 'round_robin');
  let threw = false;
  try { w.KVPV_COMBO_POLICY.configure({ selection: 'strongest' }); } catch { threw = true; }
  assert.equal(threw, true, 'unknown selection mode must be rejected');
});
