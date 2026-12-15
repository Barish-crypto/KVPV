/* Offline: target-HP gate (logic đợt 3).
 * A ready Tuyet Hoc is held while the target is nearly dead (basic casts
 * instead, weave stays armed), the hold is capped per target, a target
 * switch re-arms it, high HP keeps TH-first exactly as before, and the
 * companion lane holds strong skills the same way.
 *   node --test tests/logic/hp-gate.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const ACTOR = '12345';
let now = 1_700_000_000_000;
Date.now = () => now;
const advance = ms => { now += ms; };

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = ACTOR;
globalThis.__KVPV_UNIVERSAL_HALTED = false;
globalThis.addEventListener = () => {};
globalThis.removeEventListener = () => {};
globalThis.setTimeout = () => 1;
globalThis.clearTimeout = () => {};
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};
globalThis._d = { _Yct: { _Eet: 'sel', _Het: 'combat', _zet: 'move' } };
const rosterSkills = [...Array(8)].map((_, i) => [1001 + i, 1])
  .concat([...Array(5)].map((_, i) => [8001 + i, 1]));
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: ACTOR, isDead: false, skills: rosterSkills } } },
  _Jtt: { _ant: { ins: { getCfgById: () => { const c = []; c[15] = 0; return c; } } } },
};
globalThis.KVPV = { core: { scene: { combat: { claim: () => true } } } };

const isTh = id => id >= 1001 && id <= 1008;
const isBasic = id => id >= 8001 && id <= 8005;

function makeTarget(id, cur, max) {
  const state = { cur, max };
  return {
    isValid: true,
    state,
    property: { get: k => ({ id, type: 1, occ: 1, hp: [state.cur, state.max] })[k] },
  };
}
let currentTarget = makeTarget('boss0', 1000, 1000);
const masterCombat = { get target() { return currentTarget; }, isValidTarget: () => true };

// Companion lane fixture: mansion (type 12) with one strong skill row.
const companionCasts = [];
let companionSkill = 5612; // strong non-finisher (7701/7702/7708 are %HP finishers, exempt)
const mansionSelector = {
  _rtt: [[5612, 0, 10000]], _wet: [],
  selectSkill: () => companionSkill,
};
const mansionCombat = {
  target: null,
  setTarget(dest) { this.target = dest; },
  isValidTarget: () => true,
  isValidRange: () => true,
  combat(id) { companionCasts.push(id); return true; },
};
const mansionContext = {
  isValid: true,
  property: { get: k => ({ type: 12, hp: [100, 100] })[k] },
  getComponent: key => key === 'combat' ? mansionCombat : key === 'sel' ? mansionSelector : null,
  on: () => {}, off: () => {},
};
const role = {
  property: { get: k => ({ type: 4, hp: [100, 100], mansionContext })[k] },
  getComponent: key => key === 'combat' ? masterCombat : null,
  on: () => {}, off: () => {},
};
globalThis._C = { _Ba: { instance: { getRole: () => role } } };

let th;
async function initPackageAndSweep() {
  if (th) return th;
  const pkg = await import(pathToFileURL(path.join(ROOT, 'esm/modules/50-companion-combat.mjs')).href);
  pkg.initialize();
  const sweepMod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/08-range-evidence.mjs')).href);
  sweepMod.initialize();
  th = globalThis.KVPV_SKILL_PACKAGE_PLAYER;
  globalThis.KVPV_COMBO_POLICY.configure({ cadence: 2 });
  th.setTuyetHocPriority(true, 1);
  th.setBasicRetry({ askMs: 500, animMaxMs: 2500 });
  th.setBasicBias(0);
  th.setBasicNativeOrder(true);
  th.setAskDedupe(0);
  return th;
}

// Every TH ready (never cast), every basic ready: the weave slot is a TH
// slot (basicStreak 1, cadence 2), so only the HP gate can turn it basic.
function makeAsk() {
  const rows = [...Array(5)].map((_, i) => [8001 + i, 0, 0])
    .concat([...Array(8)].map((_, i) => [1001 + i, 0, 10000]));
  const selector = { _rtt: rows, _wet: [] };
  const pace = { cursor: 0, basicCursor: 0, weave: true, basicStreak: 1, cdBlocked: false, pending: null };
  const pick = active => Number(active?.[0]?.[0] ?? -1);
  const ask = () => {
    const id = globalThis.KVPV_MAP_SKILL_SWEEP(selector, pace, pick);
    if (id > 0) assert.equal(globalThis.KVPV_MAP_SKILL_SWEEP_COMMIT(pace, id), true);
    return id;
  };
  return { ask, pace };
}
const hpGate = () => th.status(false).hpGate;

test('package config: hpGate defaults are explicit in the skill package', async () => {
  await initPackageAndSweep();
  assert.deepEqual({ ...globalThis.KVPV_SKILL_PACKAGE.hpGate },
    { enabled: true, hpPct: 5, holdCapMs: 1200, basicKillFactor: 0.9, companionStrongCdMs: 10000 });
  const gate = hpGate();
  assert.equal(gate.enabled, true);
  assert.equal(gate.hpPct, 5);
  assert.equal(gate.holdCapMs, 1200);
});

test('pure decision: basic-kill estimate, hp% fallback, cap, disabled', async () => {
  await initPackageAndSweep();
  const decide = th.hpGateDecide;
  const cfg = th.hpGateConfig();
  // Estimate covers the kill (200 <= 250*0.9) even at 20% HP.
  assert.deepEqual(decide(cfg, { hpCur: 200, hpMax: 1000, basicEst: 250, heldMs: 0 }),
    { hold: true, reason: 'basic_kills' });
  // Conservative factor: 230 > 225 and 23% > 5% -> TH casts.
  assert.deepEqual(decide(cfg, { hpCur: 230, hpMax: 1000, basicEst: 250, heldMs: 0 }),
    { hold: false, reason: 'hp_high' });
  // No trusted estimate: HP% fallback holds at 4%.
  assert.deepEqual(decide(cfg, { hpCur: 40, hpMax: 1000, basicEst: 0, heldMs: 0 }),
    { hold: true, reason: 'hp_pct' });
  // Cap expiry releases even a certain kill.
  assert.deepEqual(decide(cfg, { hpCur: 40, hpMax: 1000, basicEst: 250, heldMs: 3000 }),
    { hold: false, reason: 'hold_cap' });
  assert.deepEqual(decide({ ...cfg, enabled: false }, { hpCur: 40, hpMax: 1000, basicEst: 250, heldMs: 0 }),
    { hold: false, reason: 'disabled' });
  assert.deepEqual(decide(cfg, { hpCur: 0, hpMax: 1000, basicEst: 250, heldMs: 0 }),
    { hold: false, reason: 'no_hp' });
});

test('sweep: low HP holds TH and casts basic, cap expiry releases TH', async () => {
  await initPackageAndSweep();
  currentTarget = makeTarget('boss-low', 40, 1000); // 4% <= hpPct 5
  const { ask, pace } = makeAsk();
  const holdsBefore = hpGate().holds;

  assert.ok(isBasic(ask()), 'TH slot becomes a basic on a nearly-dead target');
  assert.equal(hpGate().holding, true);
  assert.equal(hpGate().reason, 'hp_pct');
  assert.equal(hpGate().targetHpPct, 4);
  assert.equal(hpGate().holds, holdsBefore + 1);
  assert.equal(pace.weave, true, 'weave stays armed while TH is held');

  // Basics keep finishing it for the whole cap; TH never leaks early.
  for (let i = 0; i < 1; i++) {
    advance(500);
    assert.ok(isBasic(ask()), `basic fill at +${(i + 1) * 500}ms of hold`);
  }
  advance(700); // held 1200ms = cap
  assert.ok(isTh(ask()), 'TH casts once the hold cap expires, target still alive');
  assert.equal(hpGate().reason, 'hold_cap');
  assert.ok(hpGate().capReleases >= 1);
});

test('sweep: high HP keeps TH-first; target switch re-arms the cap', async () => {
  await initPackageAndSweep();
  advance(1000);
  currentTarget = makeTarget('boss-full', 800, 1000); // 80%
  let { ask } = makeAsk();
  assert.ok(isTh(ask()), 'high HP: TH takes its weave slot exactly as before');
  assert.equal(hpGate().reason, 'hp_high');

  // Hold on a low target, then a different low target appears: the cap is
  // per target, so the new target gets a fresh hold instead of inheriting
  // the nearly-expired one.
  currentTarget = makeTarget('boss-a', 30, 1000);
  ({ ask } = makeAsk());
  assert.ok(isBasic(ask()));
  advance(1000);
  currentTarget = makeTarget('boss-b', 30, 1000);
  advance(500);
  assert.ok(isBasic(ask()), 'new target: fresh hold, TH still held past old cap');
  advance(1200); // boss-b held 1200ms since its first ask = cap
  assert.ok(isTh(ask()), 'TH releases at the new target cap');

  // Mid-hold switch to a healthy target: TH moves to it immediately.
  currentTarget = makeTarget('boss-c', 20, 1000);
  ({ ask } = makeAsk());
  assert.ok(isBasic(ask()));
  advance(500);
  currentTarget = makeTarget('boss-d', 900, 1000);
  assert.ok(isTh(ask()), 'TH switches to the healthy target without waiting out the cap');
});

test('sweep: live override disables the gate', async () => {
  await initPackageAndSweep();
  advance(1000);
  currentTarget = makeTarget('boss-override', 10, 1000); // 1%
  globalThis.KVPV_HP_GATE = { enabled: false };
  try {
    const { ask } = makeAsk();
    assert.ok(isTh(ask()), 'disabled gate: TH casts into low HP as before');
  } finally {
    delete globalThis.KVPV_HP_GATE;
  }
});

test('companion lane: strong skill held on low HP, cap and switch release it', async () => {
  await initPackageAndSweep();
  const companion = globalThis.KVPV_COMPANION_COMBAT;
  currentTarget = makeTarget('boss-comp', 40, 1000); // 4%
  companionCasts.length = 0;

  companion.sync(false);
  assert.deepEqual(companionCasts, [], 'strong companion skill (10s CD) held on nearly-dead target');
  assert.ok(companion.status().hpGate.holds >= 1);
  assert.equal(companion.status().hpGate.lastReason, 'hp_pct');

  advance(600);
  companion.sync(false);
  assert.deepEqual(companionCasts, [], 'still held inside the cap');

  advance(700); // held > 1200ms cap
  companion.sync(false);
  assert.deepEqual(companionCasts, [5612], 'strong skill casts after the cap');
  assert.ok(companion.status().hpGate.capReleases >= 1);

  // Healthy new target: a different strong skill casts immediately.
  companionSkill = 7702;
  mansionSelector._rtt = [[7702, 0, 45000]];
  currentTarget = makeTarget('boss-comp-full', 900, 1000);
  advance(1000);
  companion.sync(false);
  assert.deepEqual(companionCasts, [5612, 7702], 'no hold on a healthy target');
});
