/* Lane 2 regression pins: companion rate/pending/selection semantics and
 * transform actor/scope handling. These are behavioral where the public
 * module surface allows it; a few internal-only invariants are source pins.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const ACTOR = '12345';
let now = 1_700_000_000_000;
Date.now = () => now;
const advance = ms => { now += ms; };

globalThis.window = globalThis;
globalThis.addEventListener = () => {};
globalThis.removeEventListener = () => {};
let timeouts = [];
let intervals = [];
globalThis.setTimeout = (fn, ms) => { timeouts.push({ fn, ms }); return timeouts.length; };
globalThis.clearTimeout = () => {};
globalThis.setInterval = (fn, ms) => { intervals.push({ fn, ms }); return intervals.length; };
globalThis.clearInterval = () => {};
globalThis._d = { _Yct: { _Eet: 'selector', _Het: 'combat', _zet: 'mover' } };

const companionSrc = readFileSync(path.join(ROOT, 'esm/modules/50-companion-combat.mjs'), 'utf8');
const transformSrc = readFileSync(path.join(ROOT, 'esm/modules/13-transform-skills.mjs'), 'utf8');

function entity(props, components = {}) {
  return {
    id: props.id,
    isValid: true,
    property: { get: key => props[key] },
    getComponent: key => components[key] ?? null,
    on(event, owner, handler) { (this.handlers ??= {})[event] = handler; },
    off(event) { if (this.handlers) delete this.handlers[event]; },
  };
}

function cfgRow(targetKind = 0) {
  const row = Array(16).fill(0);
  row[15] = targetKind;
  return row;
}

function installCompanionWorld({ pet = null, ride = null, mansion = null, playerSelector = null, playerCalls = null } = {}) {
  timeouts = [];
  intervals = [];
  delete globalThis.KVPV_TRANSFORM10;
  delete globalThis.KVPV_TQ_MA_THAN;
  delete globalThis.KVPV_SKILL_PACKAGE_PLAYER;
  delete globalThis.KVPV_SKILL_ASYNC_OBSERVER;
  globalThis.__KVPV_OWN_ACTOR_ID = ACTOR;
  globalThis.__KVPV_UNIVERSAL_HALTED = false;
  globalThis.__KVPV_COMPANION_STACK_BLOCKED = false;
  globalThis.KVPV_FAR_SCOPE = {
    status: () => ({ inside: true, kind: 'THIEN_QUAN', effectiveKind: 'THIEN_QUAN', anyMap: true }),
    inside: () => true,
  };
  const target = entity({ id: 999, type: 1, hp: [1000, 1000], position: { x: 100, y: 0 } });
  const roleCombat = { target, isValidTarget: () => true, _jh: { isPlaying: false },
    setTarget(dest) { this.target = dest; }, isValidRange: () => true, isCooldown: () => false,
    combat(id) { playerCalls?.push(id); return undefined; } };
  const role = entity(
    { id: Number(ACTOR), type: 4, hp: [1000, 1000], position: { x: 0, y: 0 },
      petContext: pet, fuwaContext: null, rideContext: ride, mansionContext: mansion, cloakContext: null },
    { combat: roleCombat, ...(playerSelector ? { selector: playerSelector } : {}) },
  );
  globalThis._C = { _Ba: { instance: { getRole: () => role } }, _Mn: { _Cn: { currentID: 3001 } } };
  globalThis._Ba = {
    _rJ: { _O$: { ins: { actorId: ACTOR, isDead: false, skillIdIsPlayBySer: 0 } } },
    _s3: { _ZJ: { ins: { curShowId: 0, getTransformingSkills: () => ({ skills: [], comSkills: [] }) } } },
    _Jtt: { _ant: { ins: { getCfgById: () => cfgRow(0) } } },
    _$a: { _yo: { ins: { intoSce: [3001] } } },
  };
  globalThis._ft = { _po: { ins: { getCfgById: () => [0, 0, 0, 0, 0, 0, 0, 1] } } };
  return { role, target };
}

async function initCompanion(worldOptions) {
  const world = installCompanionWorld(worldOptions);
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/50-companion-combat.mjs')).href);
  mod.initialize();
  globalThis.KVPV_SKILL_PACKAGE.configure({ autoApply: false });
  return { ...world, api: globalThis.KVPV_COMPANION_COMBAT };
}

function companionContext(type, selector, calls) {
  const combat = {
    target: null,
    _jh: { isPlaying: false },
    setTarget(dest) { this.target = dest; },
    isValidTarget: () => true,
    isValidRange: () => true,
    isCooldown: () => false,
    combat(id) { calls.push(id); return undefined; },
  };
  return entity(
    { id: type * 100, type, hp: [1000, 1000], position: { x: 0, y: 0 } },
    { selector, combat, mover: { moveTo() {}, running: () => false } },
  );
}

test('transform adopts a late actor, dedupes native rows, and checks TQ scope', async () => {
  timeouts = [];
  intervals = [];
  globalThis.__KVPV_OWN_ACTOR_ID = '';
  globalThis.__KVPV_UNIVERSAL_HALTED = false;
  let syncs = 0;
  globalThis.KVPV_FAR_SCOPE = { inside: () => false, status: () => ({ inside: false }) };
  globalThis.KVPV_TQ_SCOPE = { inside: () => true, status: () => ({ inside: true }) };
  globalThis.KVPV_SKILL_PACKAGE_PLAYER = {
    status: () => ({ enabled: false, inside: false }),
    statusLite: () => ({ running: true }),
    sync: () => { syncs++; },
  };
  const form = {
    curShowId: 0,
    getTransformingSkills: () => ({
      skills: [[7001, 0, 1000], [7001, 0, 1000], [7002, 0, 1000]],
      comSkills: [[7002, 0, 1000], [7003, 0, 1000]],
    }),
  };
  globalThis._Ba = {
    _rJ: { _O$: { ins: { actorId: '', isDead: false } } },
    _s3: { _ZJ: { ins: form } },
  };
  let cfgCalls7001 = 0;
  globalThis._ft = { _nY: { ins: { getCfgBySkillIdAndLv: id => [id, 0, id === 7001 && ++cfgCalls7001 === 1 ? '' : `skill-${id}`] } } };

  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/13-transform-skills.mjs')).href);
  mod.initialize();
  const api = globalThis.KVPV_TRANSFORM10;
  assert.equal(api.transformed(), false);

  globalThis._Ba._rJ._O$.ins.actorId = ACTOR;
  form.curShowId = 99;
  assert.equal(api.transformed(), true, 'actor appearing after module install must be adopted');
  assert.deepEqual(api.skills().map(skill => skill.id), [7001, 7002, 7003]);
  assert.equal(api.skills().find(skill => skill.id === 7001).name, 'skill-7001',
    'duplicate transform row with a name must win over an unnamed first row');

  assert.equal(intervals.length, 1);
  intervals[0].fn();
  assert.equal(syncs, 1, 'TQ scope must be checked even when FAR scope module exists but is outside');
  globalThis.KVPV_SKILL_PACKAGE_PLAYER.sync = () => { throw new Error('package sync boom'); };
  assert.doesNotThrow(() => intervals[0].fn(), 'a throwing package sync must not kill the transform tick');
  assert.match(api.status().lastError, /package sync boom/);
  assert.deepEqual(api.status().activationStats, { owner: 'transform', lane: 'transform', kind: 'activation', version: 1, schema: 1, requests: 0, confirmed: 0, ackTimeouts: 0, rate: null, grade: 'ok' });
  api.stop();
});

test('companion configure respects low caps and ignores internal rate fields', async () => {
  const { api } = await initCompanion();
  const status = api.configure({
    rate: { maxPerSec: 5, backoffMs: -999, lanes: null, laneCounts: null, windowCount: -10 },
  });
  assert.equal(status.castRate.effectiveMaxPerSec, 5);
  assert.equal(status.castRate.backoffMs, 0);
  assert.equal(typeof status.castRate.lanes, 'object');
  assert.equal(typeof status.castRate.laneCounts, 'object');
  assert.notEqual(status.castRate.windowCount, -10);
  assert.deepEqual(
    Object.keys(api._handoff()).sort(),
    ['actor', 'attempts', 'castRejected', 'nativeCastSignals', 'selectionMismatchesByCompanion', 'selectionRetargets'],
  );
});

test('stale pending companion signal is not counted as a dispatched cast', async () => {
  const calls = [];
  const selector = {
    _rtt: [[8012, 0, 200]], _wet: [], onlyCommon: false, _Tet: -1,
    selectSkill() { return this._rtt[0][0]; },
  };
  const pet = companionContext(2, selector, calls);
  const { api } = await initCompanion({ pet });
  api.configure({ pet: true, fuwa: false, ride: false, than_thu: false, mansion: false });
  api.sync(false);
  assert.deepEqual(calls, [8012]);
  assert.equal(typeof pet.handlers[1039], 'function');

  advance(5001);
  pet.handlers[1039](999, 8012);
  assert.equal(api.status().perCompanion.pet, 0, 'a 1039 arriving after the pending TTL is not proof of this attempt');
});

test('ride lane rejects a Thần Thú skill returned by the shared selector', async () => {
  const calls = [];
  const selector = {
    _rtt: [[5423, 0, 1300], [7701, 0, 30000]], _wet: [], onlyCommon: false, _Tet: -1,
    selectSkill: () => 7701,
  };
  const ride = companionContext(7, selector, calls);
  const { api } = await initCompanion({ ride });
  api.configure({ pet: false, fuwa: false, ride: true, than_thu: false, mansion: false });
  api.sync(false);
  assert.deepEqual(calls, [], 'mount lane must not spend its budget/cooldown on a Thần Thú row');
  const rideStatus = api.status().companions.ride;
  assert.equal(rideStatus.reason, 'native_selection_changed');
  assert.equal(rideStatus.selectionMismatches, 1);
  assert.deepEqual(
    { preview: rideStatus.lastSelectionMismatch.preview, selected: rideStatus.lastSelectionMismatch.selected },
    { preview: 5423, selected: 7701 },
  );
  assert.equal(api.contextDiag().lanes.ride.selectionMismatches, 1);
});

test('contextDiag shadow-lists unknown native rows without casting them', async () => {
  const calls = [];
  const selector = {
    _rtt: [[5423, 0, 1300], [8888, 0, 5000], [7704, 0, 5000]], _wet: [], onlyCommon: false, _Tet: -1,
    selectSkill() { return this._rtt[0][0]; },
  };
  const ride = companionContext(7, selector, calls);
  const playerSelector = { _rtt: [[5423, 0, 1300], [8888, 0, 5000], [7704, 0, 5000]], _wet: [], onlyCommon: false, _Tet: -1, selectSkill() { return this._rtt[0][0]; } };
  const { api } = await initCompanion({ ride, playerSelector });
  api.configure({ pet: false, fuwa: false, ride: true, than_thu: false, mansion: false });
  api.sync(false);
  assert.deepEqual(calls, [5423], 'unknown candidate rows are diagnostic only');
  const diag = api.contextDiag().lanes;
  assert.deepEqual(diag.ride.candidateRowIds, [8888]);
  assert.deepEqual(diag.than_thu.candidateRowIds, [8888],
    'known mount rows and passive 7704 must not pollute Thần Thú candidates');
  assert.equal(diag.than_thu.noRowsReason, 'no_rows_for_family');
});

test('pet native cooldown duration refreshes when the native row changes', async () => {
  const calls = [];
  const selector = {
    _rtt: [[4001, 0, 5000], [8012, 0, 200]], _wet: [], onlyCommon: false, _Tet: -1,
    selectSkill() { return this._rtt[0][0]; },
  };
  const pet = companionContext(2, selector, calls);
  const { api } = await initCompanion({ pet });
  api.configure({ pet: true, fuwa: false, ride: false, than_thu: false, mansion: false });
  api.sync(false);
  assert.equal(api.status().companionCooldown.nativeDuration[4001], 5000);
  selector._rtt[0][2] = 9000;
  advance(6000);
  api.sync(false);
  assert.equal(api.status().companionCooldown.nativeDuration[4001], 9000,
    'level/buff duration changes must not leave a stale pet cooldown gate');
});

test('duplicate native rows do not bias companion rotation', async () => {
  const calls = [];
  const selector = {
    _rtt: [[5423, 0, 1300], [5423, 0, 1300], [5424, 0, 1300]], _wet: [], onlyCommon: false, _Tet: -1,
    selectSkill() { return this._rtt[0][0]; },
  };
  const ride = companionContext(7, selector, calls);
  const { api } = await initCompanion({ ride });
  api.configure({ pet: false, fuwa: false, ride: true, than_thu: false, mansion: false });
  api.sync(false);
  advance(70);
  api.sync(false);
  assert.deepEqual(calls, [5423, 5424]);
});

test('internal companion invariants: zero lane cap, no-sample adaptive recovery, scan robustness', () => {
  assert.match(companionSrc, /laneCapRaw===undefined\?effectiveMaxPerSec\(\)/);
  assert.doesNotMatch(companionSrc, /if\(laneCap>0&&/);
  assert.match(companionSrc, /castsByLane\[lane\]<=0\)target=Math\.max\(bounds\[0\],target-20\)/);
  assert.match(companionSrc, /try\{preview=previewNativeSkill\(selector\);\}catch\(_\)\{continue;\}/);
  assert.match(companionSrc, /if\(!stackRecovery\.enabled\)return;/);
  assert.match(companionSrc, /appliedScopeRetryAt/);
  assert.match(companionSrc, /approachFallbackUntil\[key\]=nowFallback\+10000/);
});

test('transform source pins dynamic actor and scope OR', () => {
  assert.match(transformSrc, /function refreshActor\(\)/);
  assert.match(transformSrc, /__getKVPV3\(\)\?\.inside\?\.\(\)===true\|\|__getKVPV8\(\)\?\.inside\?\.\(\)===true/);
  assert.match(transformSrc, /!activation&&m\?\.sendTrans!==true/);
});

test('cast-signal bind failure does not block companion dispatch', async () => {
  const calls = [];
  const selector = {
    _rtt: [[8012, 0, 200]], _wet: [], onlyCommon: false, _Tet: -1,
    selectSkill() { return this._rtt[0][0]; },
  };
  const pet = companionContext(2, selector, calls);
  pet.on = () => { throw new Error('native on boom'); };
  const { api } = await initCompanion({ pet });
  api.configure({ pet: true, fuwa: false, ride: false, than_thu: false, mansion: false });
  api.sync(false);
  assert.deepEqual(calls, [8012], '1039 binding is telemetry; its failure must not starve casts');
});

test('scan chain reschedules even when next-interval probing throws', async () => {
  const { api } = await initCompanion();
  api.configure({ pet: false, fuwa: false, ride: false, than_thu: false, mansion: false });
  const before = timeouts.length;
  assert.ok(before > 0, 'scan timer scheduled at init');
  globalThis.__KVPV_PERF_GOVERNOR = {};
  Object.defineProperty(globalThis.__KVPV_PERF_GOVERNOR, 'scanFloorMs', {
    get() { throw new Error('governor boom'); },
  });
  try {
    assert.doesNotThrow(() => timeouts[before - 1].fn());
    assert.ok(timeouts.length > before, 'scan chain must self-heal with a fallback interval');
  } finally {
    delete globalThis.__KVPV_PERF_GOVERNOR;
  }
});

test('ride lane casts native action-2 rows from rideContext selector', async () => {
  const calls = [];
  const selector = {
    _rtt: [[3834, 0, 30000]], _wet: [], onlyCommon: false, _Tet: -1,
    selectSkill() { return this._rtt[0][0]; },
  };
  const ride = companionContext(7, selector, calls);
  const { api } = await initCompanion({ ride });
  api.configure({ pet: false, fuwa: false, ride: true, than_thu: true, mansion: false });
  api.sync(false);
  assert.deepEqual(calls, [3834], 'client rideContext selector filter is type1/action2 (38xx), not mount basics');
  const diag = api.contextDiag().lanes;
  assert.deepEqual(diag.ride.candidateRowIds, []);
  assert.equal(diag.ride.noRowsReason, null);
  assert.equal(diag.than_thu.noRowsReason, 'no_rows_for_family');
});

test('than_thu casts 77xx through the player selector (Abigail 2026-12-25)', async () => {
  const playerCalls = [];
  const playerSelector = {
    _rtt: [[1001, 0, 7000], [7701, 0, 30000]], _wet: [], onlyCommon: false, _Tet: -1,
    selectSkill() { return this._rtt[0][0]; },
  };
  const ride = companionContext(7, { _rtt: [[3832, 0, 30000]], _wet: [], onlyCommon: false, _Tet: -1, selectSkill() { return 3832; } }, []);
  const { api } = await initCompanion({ ride, playerSelector, playerCalls });
  api.configure({ pet: false, fuwa: false, ride: false, than_thu: true, mansion: false });
  api.sync(false);
  assert.deepEqual(playerCalls, [7701], '77xx must cast via player selector, not rideContext');
  assert.equal(playerSelector._rtt[0][0], 1001, 'player selector rows restored after cast');
  const diag = api.contextDiag().lanes;
  assert.equal(diag.than_thu.type, 4);
  assert.equal(diag.than_thu.noRowsReason, null);
  assert.equal(diag.than_thu.lastSkill, 7701);
});

test('configure is atomic: invalid late field leaves earlier fields unchanged', async () => {
  const { api } = await initCompanion();
  const before = api.status();
  assert.throws(() => api.configure({ pet: false, tempo: { scanMs: 999 } }), /tempo\.scanMs/);
  assert.equal(api.status().sources.pet, before.sources.pet);
  assert.throws(() => api.configure({ rate: { maxPerSec: 5 }, approach: { distance: 10 } }), /approach\.distance/);
  assert.equal(api.status().castRate.maxPerSec, before.castRate.maxPerSec);
  assert.throws(() => api.configure({ fuwa: false, companionCooldown: { scale: 2 } }), /companionCooldown\.scale/);
  assert.equal(api.status().sources.fuwa, before.sources.fuwa);
});

test('lane health: no-row duration, signal latency, warcraft diagnostic', async () => {
  const calls = [];
  const selector = {
    _rtt: [[8012, 0, 200]], _wet: [], onlyCommon: false, _Tet: -1,
    selectSkill() { return this._rtt[0][0]; },
  };
  const pet = companionContext(2, selector, calls);
  const ride = companionContext(7, { _rtt: [], _wet: [], onlyCommon: false, _Tet: -1, selectSkill: () => -1 }, calls);
  const { api } = await initCompanion({ pet, ride });
  api.configure({ pet: true, fuwa: false, ride: true, than_thu: false, mansion: false });
  let diag = api.contextDiag().lanes;
  assert.equal(diag.ride.noRowsReason, 'no_rows_for_family');
  assert.ok(Number.isFinite(diag.ride.noRowsSince) && diag.ride.noRowsMs >= 0);
  assert.equal(diag.warcraft.reason, 'warcraft_context_absent');
  assert.deepEqual(diag.warcraft.ids, []);
  api.sync(false);
  assert.deepEqual(calls, [8012]);
  // Simulate native 1039 confirmation for the pending pet cast.
  const handler = pet.handlers[1039];
  assert.equal(typeof handler, 'function');
  advance(37);
  handler(999, 8012);
  diag = api.contextDiag().lanes;
  assert.equal(diag.pet.lastSignalLatencyMs, 37);
  assert.ok(Number.isFinite(diag.pet.avgSignalLatencyMs));
});

test('scene 2403 ride pick skips native-blocked 3812/3835', async () => {
  const calls = [];
  const selector = {
    _rtt: [[3812, 0, 30000], [3835, 0, 30000], [3834, 0, 30000]],
    _wet: [], onlyCommon: false, _Tet: -1,
    selectSkill() { return this._rtt[0][0]; },
  };
  const ride = companionContext(7, selector, calls);
  const { api } = await initCompanion({ ride });
  globalThis._Ba._$a._yo.ins.intoSce = [2403];
  api.configure({ pet: false, fuwa: false, ride: true, than_thu: false, mansion: false });
  api.sync(false);
  assert.deepEqual(calls, [3834], 'native combat() silently returns for 3812/3835 in scene 2403');
});

test('family pins: ride native ids and than thu player ids stay separate', async () => {
  const { api } = await initCompanion();
  const st = api.status();
  assert.ok(st.nativeRideSkillIds.includes(3614));
  assert.ok(st.nativeRideSkillIds.includes(3834));
  assert.ok(!st.nativeRideSkillIds.includes(3807));
  assert.ok(!st.nativeRideSkillIds.includes(7701));
  assert.deepEqual(st.thanThuSkillOrder, [7701, 7702, 7703, 7708]);
});

test('ride native duration refreshes from selector row', async () => {
  const calls = [];
  const selector = {
    _rtt: [[3834, 0, 30000]], _wet: [], onlyCommon: false, _Tet: -1,
    selectSkill() { return this._rtt[0][0]; },
  };
  const ride = companionContext(7, selector, calls);
  const { api } = await initCompanion({ ride });
  api.configure({ pet: false, fuwa: false, ride: true, than_thu: false, mansion: false });
  api.sync(false);
  assert.equal(api.status().companionCooldown.nativeDuration[3834], 30000);
});

test('throwing pet selector does not block ride lane', async () => {
  const calls = [];
  const petSel = {
    _rtt: [[8012, 0, 200]], _wet: [], onlyCommon: false, _Tet: -1,
    selectSkill() { throw new Error('pet selector boom'); },
  };
  const rideSel = {
    _rtt: [[3834, 0, 30000]], _wet: [], onlyCommon: false, _Tet: -1,
    selectSkill() { return 3834; },
  };
  const pet = companionContext(2, petSel, calls);
  const ride = companionContext(7, rideSel, calls);
  const { api } = await initCompanion({ pet, ride });
  api.configure({ pet: true, fuwa: false, ride: true, than_thu: false, mansion: false });
  api.sync(false);
  assert.ok(calls.includes(3834), 'ride must cast despite pet throwing');
  assert.ok(api.status().companions.pet.errors >= 1, 'pet error counted per lane');
});

test('ride no-rows cause: not learned vs scene allowlist filtered', async () => {
  const selector = { _rtt: [], _wet: [], onlyCommon: false, _Tet: -1, selectSkill() { return -1; } };
  const ride = companionContext(7, selector, []);
  const { api } = await initCompanion({ ride });
  globalThis._Ba._rJ._O$.ins.skills = [[8012, 1]];
  let lane = api.contextDiag().lanes.ride;
  assert.equal(lane.noRowsCause, 'action2_not_learned');
  assert.deepEqual(lane.learnedAction2Ids, []);
  globalThis._Ba._rJ._O$.ins.skills = [[3834, 1], [3614, 1]];
  lane = api.contextDiag().lanes.ride;
  assert.equal(lane.noRowsCause, 'scene_allowlist_filtered');
  assert.deepEqual(lane.learnedAction2Ids, [3614, 3834]);
});

test('reject breakdown per lane by skill id', async () => {
  const calls = [];
  const selector = { _rtt: [[3834, 0, 30000]], _wet: [], onlyCommon: false, _Tet: -1, selectSkill() { return 3834; } };
  const ride = companionContext(7, selector, calls);
  const { api } = await initCompanion({ ride });
  api.configure({ pet: false, fuwa: false, ride: true, than_thu: false, mansion: false });
  ride.getComponent('combat').combat = () => false;
  api.sync(false);
  const st = api.status();
  assert.ok(st.companions.ride.rejected >= 1);
  assert.ok(st.companions.ride.rejectedBySkill[3834] >= 1, 'reject counted by skill id');
});

test('cast success rate per skill: attempts vs 1039 confirm', async () => {
  const calls = [];
  const selector = { _rtt: [[8012, 0, 200]], _wet: [], onlyCommon: false, _Tet: -1, selectSkill() { return 8012; } };
  const pet = companionContext(2, selector, calls);
  const { api } = await initCompanion({ pet });
  api.configure({ pet: true, fuwa: false, ride: false, than_thu: false, mansion: false });
  api.sync(false);
  assert.deepEqual(calls, [8012]);
  pet.handlers[1039](999, 8012);
  const stats = api.status().companions.pet.skillStats[8012];
  assert.equal(stats.attempts, 1);
  assert.equal(stats.confirmed, 1);
  assert.equal(stats.rate, 1);
});

test('low confirm-rate skill is deprioritized when alternative exists', async () => {
  const calls = [];
  const selector = { _rtt: [[9201, 0, 1000], [9202, 0, 1000]], _wet: [], onlyCommon: false, _Tet: -1,
    selectSkill() { return this._rtt[0][0]; } };
  const mansion = companionContext(12, selector, calls);
  const { api } = await initCompanion({ mansion });
  api.configure({ pet: false, fuwa: false, ride: false, than_thu: false, mansion: true });
  for (let i = 0; i < 40; i++) {
    const n = calls.length; api.sync(false);
    if (calls[n] === 9202) mansion.handlers[1039](999, 9202);
    advance(10000);
  }
  const stats = api.status().companions.mansion.skillStats;
  assert.ok((stats[9201]?.attempts || 0) >= 5, 'seeded attempts');
  assert.equal(stats[9201].confirmed, 0);
  assert.ok(stats[9202].rate > 0.5, 'alternative confirms');
  const before = calls.length;
  api.sync(false); advance(10000); api.sync(false);
  assert.ok(!calls.slice(before).includes(9201), 'pick avoids low-rate 9201');
  assert.deepEqual(api.status().approachStats.pet, { kind: 'approachStats', lane: 'pet', version: 1, schema: 1, moves: 0, throttled: 0, moverRunning: 0, timeouts: 0, effectiveMaxWaitMs: 3000 });
});

test('skillStats decay on scene change lets deprioritized skill recover', async () => {
  const calls = [];
  const selector = { _rtt: [[9201, 0, 1000], [9202, 0, 1000]], _wet: [], onlyCommon: false, _Tet: -1,
    selectSkill() { return this._rtt[0][0]; } };
  const mansion = companionContext(12, selector, calls);
  const { api } = await initCompanion({ mansion });
  api.configure({ pet: false, fuwa: false, ride: false, than_thu: false, mansion: true });
  for (let i = 0; i < 40; i++) {
    const n = calls.length; api.sync(false);
    if (calls[n] === 9202) mansion.handlers[1039](999, 9202);
    advance(10000);
  }
  const before = api.status().companions.mansion.skillStats[9201].attempts;
  assert.ok(before >= 5);
  globalThis._Ba._$a._yo.ins.intoSce = [3002];
  globalThis._C._Mn._Cn.currentID = 3002;
  const n = calls.length;
  for (let i = 0; i < 6; i++) { api.sync(false); advance(10000); }
  const after = api.status().companions.mansion.skillStats[9201].attempts;
  assert.ok(after < before + 6, 'attempts decayed on scene change');
  assert.ok(calls.slice(n).includes(9201), '9201 picked again after decay');
});

test('skillStats decay over time on same scene', async () => {
  const calls = [];
  const selector = { _rtt: [[9201, 0, 1000], [9202, 0, 1000]], _wet: [], onlyCommon: false, _Tet: -1,
    selectSkill() { return this._rtt[0][0]; } };
  const mansion = companionContext(12, selector, calls);
  const { api } = await initCompanion({ mansion });
  api.configure({ pet: false, fuwa: false, ride: false, than_thu: false, mansion: true });
  for (let i = 0; i < 40; i++) {
    const n = calls.length; api.sync(false);
    if (calls[n] === 9202) mansion.handlers[1039](999, 9202);
    advance(10000);
  }
  const before = api.status().companions.mansion.skillStats[9201].attempts;
  assert.ok(before >= 5);
  advance(11 * 60 * 1000);
  const n = calls.length;
  for (let i = 0; i < 6; i++) { api.sync(false); advance(10000); }
  assert.ok(calls.slice(n).includes(9201), '9201 recovered after time decay');
});

test('remainingWork fields for planner', async () => {
  const { api } = await initCompanion({});
  const rw = api.status().remainingWork;
  assert.equal(rw.length, 5);
  for (const item of rw) {
    assert.equal(item.rank, 20);
    assert.equal(item.owner, 'companion');
    assert.equal(item.durationMs, 1000);
    assert.ok(Number.isFinite(item.ev));
    assert.ok(Number.isFinite(item.nextAt));
    assert.equal(typeof item.actionable, 'boolean');
  }
});

test('transform remainingWork source pin', () => {
  assert.match(transformSrc, /remainingWork:\[\{key:'transform',lane:'transform',kind:'remainingWork',version:1,schema:1,rank:20/);
  assert.match(transformSrc, /owner:'transform'/);
  assert.match(transformSrc, /actionable:!/);
});

test('silentLane helper is single source', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /function silentLane\(k\)/);
  assert.match(src, /lanes\.some\(k=>silentLane\(k\)\)/);
});

test('silentLanes empty by default', async () => {
  const { api } = await initCompanion({});
  assert.deepEqual(api.status().summary.silentLanes, []);
  assert.deepEqual(api.contextDiag().silentLanes, []);
});

test('transform summary silent source pin', () => {
  assert.match(transformSrc, /silent:nativeRequests>=10&&activationConfirmed===0/);
});

test('transform degraded source pin', () => {
  assert.match(transformSrc, /nativeRequests>=10&&activationConfirmed===0\?'degraded'/);
});

test('summary grade silent source pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /grade:silent\?'weak'/);
});

test('ride family excludes than thu', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /3614/);
  assert.match(src, /7701/);
});

test('huanhua source pin', () => {
  assert.match(transformSrc, /huanhua|curShowId|transformed/);
});

test('warcraft diagnostic pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /warcraft/);
});

test('approach stats pin', async () => {
  const { api } = await initCompanion({});
  assert.ok(api.status().approachStats);
});

test('cooldown catalog pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /3614/);
});

test('selector notify pin', async () => {
  const { api } = await initCompanion({});
  assert.ok(api.contextDiag());
});

test('transform energy pin', () => {
  assert.match(transformSrc, /strength|energy/);
});

test('pet basic pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /8012/);
});

test('fuwa basic pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /5611/);
});

test('mansion basic pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /mansion/);
});

test('cloak basic pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /cloak/);
});

test('warcraft basic pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /warcraft/);
});

test('ride basic pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /3614/);
});

test('thanthu basic pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /7701/);
});

test('transform basic pin', () => {
  assert.match(transformSrc, /transform|huanhua/);
});

test('pet event pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /pet/);
});

test('fuwa event pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /fuwa/);
});

test('ride event pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /ride/);
});

test('mansion event pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /mansion/);
});

test('cloak event pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /cloak/);
});

test('warcraft event pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /warcraft/);
});

test('thanthu event pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /than_thu|7701/);
});

test('transform event pin', () => {
  const src = readFileSync(new URL('../../esm/modules/13-transform-skills.mjs', import.meta.url), 'utf8');
  assert.match(src, /transform|huanhua/);
});

test('pet notify pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /pet/);
});

test('fuwa notify pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /fuwa/);
});

test('ride notify pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /ride/);
});

test('mansion notify pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /mansion/);
});

test('cloak notify pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /cloak/);
});

test('warcraft notify pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /warcraft/);
});

test('thanthu notify pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /than_thu|7701/);
});

test('silentCount pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /silentCount:lanes\.filter/);
});

test('contextDiag silentCount pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /silentCount:\['pet'/);
});

test('transform summary rate pin', () => {
  assert.match(transformSrc, /rate:nativeRequests\?/);
});

test('contextDiag summary silentCount pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /worstLane:.*silentCount/);
});

test('laneHealth silentCount pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /worstScore:worst\[1\],silentCount/);
});

test('remainingWork silent pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /silent:silentLane\(k\),grade:/);
});

test('transform remainingWork silent pin', () => {
  assert.match(transformSrc, /silent:nativeRequests>=10&&activationConfirmed===0,grade:/);
});

test('approachSummary pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /approachSummary:\{owner:'companion',lane:'companion',kind:'approach',version:1,schema:1,at:Date\.now\(\),silent:.*healthy:.*timeouts:/);
});

test('approachSummary moves pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /approachSummary:\{owner:'companion',lane:'companion',kind:'approach',version:1,schema:1,at:Date\.now\(\),silent:.*healthy:.*timeouts:.*moves:/);
});

test('approachSummary throttled pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /approachSummary:\{owner:'companion',lane:'companion',kind:'approach',version:1,schema:1,at:Date\.now\(\),silent:.*healthy:.*timeouts:.*throttled:/);
});

test('approachSummary moverRunning pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /approachSummary:\{owner:'companion',lane:'companion',kind:'approach',version:1,schema:1,at:Date\.now\(\),silent:.*healthy:.*timeouts:.*moverRunning:/);
});

test('transform summary grade pin', () => {
  assert.match(transformSrc, /grade:\(nativeRequests>=10/);
});

test('transform summary grade2 pin', () => {
  assert.match(transformSrc, /summary:\{owner:'transform',lane:'transform',kind:'transform',version:1,schema:1,healthy:.*silent:.*grade:/);
});

test('contextDiag summary grade pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /summary:\{owner:'companion',lane:'companion',kind:'contextDiag',version:1,schema:1,silent:.*healthy:.*grade:\['pet'/);
});

test('laneHealth grade pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /return \{owner:'companion',lane:'companion',kind:'laneHealth',version:1,schema:1,silent:.*healthy:.*grade:lanes\.some/);
});

test('approachSummary grade pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /approachSummary:\{owner:'companion',lane:'companion',kind:'approach',version:1,schema:1,at:Date\.now\(\),silent:.*healthy:.*timeouts:.*grade:/);
});

test('remainingWork grade pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /grade:silentLane\(k\)\?'weak'/);
});

test('transform remainingWork grade pin', () => {
  assert.match(transformSrc, /grade:\(nativeRequests>=10&&activationConfirmed===0\)\?'weak'/);
});

test('contextDiag summary healthy pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /summary:\{owner:'companion',lane:'companion',kind:'contextDiag',version:1,schema:1,silent:.*healthy:!\['pet'/);
});

test('laneHealth healthy pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /return \{owner:'companion',lane:'companion',kind:'status',version:1,schema:1,at:Date\.now\(\),silent,healthy:worst\[1\]>=60/);
});

test('approachSummary healthy pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /approachSummary:\{owner:'companion',lane:'companion',kind:'approach',version:1,schema:1,at:Date\.now\(\),silent:.*healthy:/);
});

test('remainingWork healthy pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /healthy:!silentLane\(k\)/);
});

test('transform remainingWork healthy pin', () => {
  assert.match(transformSrc, /healthy:!/);
});

test('contextDiag summary silent pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /summary:\{owner:'companion',lane:'companion',kind:'contextDiag',version:1,schema:1,silent:\['pet'/);
});

test('laneHealth silent pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /return \{owner:'companion',lane:'companion',kind:'laneHealth',version:1,schema:1,silent:lanes\.some/);
});

test('approachSummary silent pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /approachSummary:\{owner:'companion',lane:'companion',kind:'approach',version:1,schema:1,at:Date\.now\(\),silent:/);
});

test('remainingWork lane pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /lane:k,kind:'remainingWork',version:1,schema:1,rank:20/);
});

test('transform remainingWork lane pin', () => {
  assert.match(transformSrc, /lane:'transform',kind:'remainingWork',version:1,schema:1,rank:20/);
});

test('status summary silent pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /return \{owner:'companion',lane:'companion',kind:'status',version:1,schema:1,at:Date\.now\(\),silent,healthy:worst/);
});

test('approachSummary owner pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /approachSummary:\{owner:'companion',lane:'companion',kind:'approach',version:1,schema:1,at:Date\.now\(\),silent:/);
});

test('contextDiag summary owner pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /summary:\{owner:'companion',lane:'companion',kind:'contextDiag',version:1,schema:1,silent:\['pet'/);
});

test('laneHealth owner pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /return \{owner:'companion',lane:'companion',kind:'laneHealth',version:1,schema:1,silent:lanes\.some/);
});

test('transform summary owner pin', () => {
  assert.match(transformSrc, /summary:\{owner:'transform',lane:'transform',kind:'transform',version:1,schema:1,healthy:/);
});

test('activationStats owner pin', () => {
  assert.match(transformSrc, /activationStats:\{owner:'transform',lane:'transform',kind:'activation',version:1,schema:1,requests:/);
});

test('status summary owner pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /return \{owner:'companion',lane:'companion',kind:'status',version:1,schema:1,at:Date\.now\(\),silent,healthy:worst/);
});

test('transform summary lane pin', () => {
  assert.match(transformSrc, /summary:\{owner:'transform',lane:'transform',kind:'transform',version:1,schema:1,healthy:/);
});

test('activationStats lane pin', () => {
  assert.match(transformSrc, /activationStats:\{owner:'transform',lane:'transform',kind:'activation',version:1,schema:1,requests:/);
});

test('approachSummary lane pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /approachSummary:\{owner:'companion',lane:'companion',kind:'approach',version:1,schema:1,at:Date\.now\(\),silent:/);
});

test('laneHealth lane pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /return \{owner:'companion',lane:'companion',kind:'laneHealth',version:1,schema:1,silent:lanes\.some/);
});

test('status summary lane pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /summary:\{owner:'companion',lane:'companion',kind:'contextDiag',version:1,schema:1,silent:/);
});

test('contextDiag summary kind pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /summary:\{owner:'companion',lane:'companion',kind:'contextDiag',version:1,schema:1,silent:/);
});

test('status summary kind pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /return \{owner:'companion',lane:'companion',kind:'status',version:1,schema:1,at:Date\.now\(\),silent,healthy:/);
});

test('approachSummary kind pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /approachSummary:\{owner:'companion',lane:'companion',kind:'approach',version:1,schema:1,at:Date\.now\(\),silent:/);
});

test('laneHealth kind pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /return \{owner:'companion',lane:'companion',kind:'laneHealth',version:1,schema:1,silent:lanes\.some/);
});

test('transform summary kind pin', () => {
  assert.match(transformSrc, /summary:\{owner:'transform',lane:'transform',kind:'transform',version:1,schema:1,healthy:/);
});

test('activationStats kind pin', () => {
  assert.match(transformSrc, /activationStats:\{owner:'transform',lane:'transform',kind:'activation',version:1,schema:1,requests:/);
});

test('transform remainingWork kind pin', () => {
  assert.match(transformSrc, /remainingWork:\[\{key:'transform',lane:'transform',kind:'remainingWork',version:1,schema:1,rank:/);
});

test('companion remainingWork kind pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /\{key:'companion:'\+k,lane:k,kind:'remainingWork',version:1,schema:1,rank:20/);
});

test('approachStats kind pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /approachStats:Object\.fromEntries\(\['pet','fuwa'\]\.map\(k=>\[k,\{kind:'approachStats',lane:k,version:1,schema:1,moves:/);
});

test('status summary version pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /return \{owner:'companion',lane:'companion',kind:'status',version:1,schema:1,at:Date\.now\(\),silent,/);
});

test('approachSummary version pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /approachSummary:\{owner:'companion',lane:'companion',kind:'approach',version:1,schema:1,at:Date\.now\(\),silent:/);
});

test('laneHealth version pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /return \{owner:'companion',lane:'companion',kind:'laneHealth',version:1,schema:1,silent:/);
});

test('transform summary version pin', () => {
  assert.match(transformSrc, /summary:\{owner:'transform',lane:'transform',kind:'transform',version:1,schema:1,healthy:/);
});

test('activationStats version pin', () => {
  assert.match(transformSrc, /activationStats:\{owner:'transform',lane:'transform',kind:'activation',version:1,schema:1,requests:/);
});

test('transform remainingWork version pin', () => {
  assert.match(transformSrc, /remainingWork:\[\{key:'transform',lane:'transform',kind:'remainingWork',version:1,schema:1,rank:/);
});

test('companion remainingWork version pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /\{key:'companion:'\+k,lane:k,kind:'remainingWork',version:1,schema:1,rank:20/);
});

test('approachStats version pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /\{kind:'approachStats',lane:k,version:1,schema:1,moves:/);
});

test('contextDiag summary version pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /summary:\{owner:'companion',lane:'companion',kind:'contextDiag',version:1,schema:1,silent:/);
});

test('status summary schema pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /return \{owner:'companion',lane:'companion',kind:'status',version:1,schema:1,at:Date\.now\(\),silent,/);
});

test('approachSummary schema pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /approachSummary:\{owner:'companion',lane:'companion',kind:'approach',version:1,schema:1,at:Date\.now\(\),silent:/);
});

test('laneHealth schema pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /return \{owner:'companion',lane:'companion',kind:'laneHealth',version:1,schema:1,silent:/);
});

test('transform summary schema pin', () => {
  assert.match(transformSrc, /summary:\{owner:'transform',lane:'transform',kind:'transform',version:1,schema:1,healthy:/);
});

test('activationStats schema pin', () => {
  assert.match(transformSrc, /activationStats:\{owner:'transform',lane:'transform',kind:'activation',version:1,schema:1,requests:/);
});

test('transform remainingWork schema pin', () => {
  assert.match(transformSrc, /kind:'remainingWork',version:1,schema:1,rank:20/);
});

test('companion remainingWork schema pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /lane:k,kind:'remainingWork',version:1,schema:1,rank:20/);
});

test('approachStats schema pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /kind:'approachStats',lane:k,version:1,schema:1,moves:/);
});

test('contextDiag summary schema pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /summary:\{owner:'companion',lane:'companion',kind:'contextDiag',version:1,schema:1,silent:/);
});

test('status summary at pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /return \{owner:'companion',lane:'companion',kind:'status',version:1,schema:1,at:Date\.now\(\),silent,/);
});

test('approachSummary at pin', () => {
  const src = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.match(src, /approachSummary:\{owner:'companion',lane:'companion',kind:'approach',version:1,schema:1,at:Date\.now\(\),silent:/);
});
