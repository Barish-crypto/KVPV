/* Offline: boss-dodge learning + TH animation-commit hold (logic đợt 3).
 * 1. bossDodgeLearnDelays must learn two skills independently: impact
 *    index 0 of skill A must not consume impact index 0 of skill B.
 * 2. A TH the native selector rejects (or that is committed but never
 *    dispatched) must not freeze every later cast behind the thAnim pose
 *    hold for up to 2.5 s; reject backoff (đợt 2) still applies.
 * 3. A TH that really dispatched keeps the pose hold until the pose ends,
 *    capped by thAnimMaxMs.
 *   node --test tests/logic/boss-dodge.test.mjs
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
globalThis._Ba = { _rJ: { _O$: { ins: { actorId: ACTOR, isDead: false, skills: rosterSkills } } } };
// Pose flag the thAnim gate reads via role().c._jh.isPlaying.
const combatComp = { _jh: { isPlaying: false }, target: null };
const roleObj = {
  property: { get: () => ({ x: 0, y: 0 }) },
  getComponent: key => key === 'combat' ? combatComp : null,
};
globalThis._C = { _Ba: { instance: { getRole: () => roleObj } } };

const TH_DUR = { 1001: 7000, 1002: 10000, 1003: 13000, 1004: 15000, 1005: 17000, 1006: 24000, 1007: 30000, 1008: 20000 };
const isTh = id => id >= 1001 && id <= 1008;
const isBasic = id => id >= 8001 && id <= 8005;

async function initSweep() {
  combatComp._jh.isPlaying = false;
  const pkg = await import(pathToFileURL(path.join(ROOT, 'esm/modules/50-companion-combat.mjs')).href);
  pkg.initialize();
  const sweepMod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/08-range-evidence.mjs')).href);
  sweepMod.initialize();
  const th = globalThis.KVPV_SKILL_PACKAGE_PLAYER;
  globalThis.KVPV_COMBO_POLICY.configure({ cadence: 2 });
  th.setTuyetHocPriority(true, 1);
  th.setBasicRetry({ askMs: 10, animMaxMs: 2500 });
  th.setBasicBias(0);
  th.setBasicNativeOrder(true);
  th.setAskDedupe(0);
  return th;
}

// Basics ready, only 1001 due among TH (others cooling 30 s).
function rowsOnly1001Due() {
  return [...Array(5)].map((_, i) => [8001 + i, 0, 0])
    .concat(Object.entries(TH_DUR).map(([id, dur]) =>
      Number(id) === 1001 ? [1001, now - 3000, dur] : [Number(id), now + 30000, dur])); // row[1]=dueAt
}
function makeAsk(rows, pickFn) {
  const selector = { _rtt: rows, _wet: [] };
  const pace = { cursor: 0, basicCursor: 0, weave: true, basicStreak: 1, cdBlocked: false, pending: null };
  const pick = pickFn || (active => Number(active?.[0]?.[0] ?? -1));
  const ask = () => globalThis.KVPV_MAP_SKILL_SWEEP(selector, pace, pick);
  const askCommit = () => {
    const id = ask();
    if (id > 0) assert.equal(globalThis.KVPV_MAP_SKILL_SWEEP_COMMIT(pace, id), true);
    return id;
  };
  return { ask, askCommit, pace };
}

test('bossDodgeLearnDelays: two skills learn independently', async () => {
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/04-engine.mjs')).href);
  const casts = [
    { at: 0, skillId: 1001 }, { at: 0, skillId: 1002 },
    { at: 10000, skillId: 1001 }, { at: 10000, skillId: 1002 },
  ];
  // Same impact indexes for both skills; B reported via damage marker.
  const impacts = [
    { at: 1000, skillId: 1001 }, { at: 1000, marker: 1002 * 10000 },
    { at: 11000, skillId: 1001 }, { at: 11000, marker: 1002 * 10000 },
  ];
  const models = mod.bossDodgeLearnDelays(casts, impacts);
  assert.equal(models.length, 2, `both skills must qualify, got ${JSON.stringify(models)}`);
  for (const id of [1001, 1002]) {
    const m = models.find(x => x.skillId === id);
    assert.ok(m, `skill ${id} learned`);
    assert.equal(m.samples, 2);
    assert.equal(m.medianMs, 1000);
  }
  // Sample bound preserved: at most 6 delays kept per skill.
  const manyCasts = [], manyImpacts = [];
  for (let i = 0; i < 8; i++) {
    manyCasts.push({ at: i * 10000, skillId: 1001 });
    manyImpacts.push({ at: i * 10000 + 1000, skillId: 1001 });
  }
  const capped = mod.bossDodgeLearnDelays(manyCasts, manyImpacts);
  assert.equal(capped[0].samples, 6, 'delay sample cap unchanged');
});

test('TH selector reject: basic fills, no anim freeze, backoff kept', async () => {
  const th = await initSweep();
  const pick = active => {
    const id = Number(active?.[0]?.[0] ?? -1);
    return id === 1001 ? -1 : id; // native selector refuses the ult
  };
  const { askCommit } = makeAsk(rowsOnly1001Due(), pick);
  combatComp._jh.isPlaying = true; // even with a pose flag up
  assert.ok(isBasic(askCommit()), 'refused TH falls back to basic in same slot');
  const gate = th.status(false).thGate;
  assert.equal(gate.animWait, false, 'reject must not stamp the anim hold');
  assert.deepEqual(gate.thRejectedIds, [1001], 'reject backoff (đợt 2) still applies');
  advance(100);
  assert.ok(isBasic(askCommit()), 'next cast is not frozen behind a 2.5s hold');
});

test('commit then abort (caller bail): hold released at once, CD rolled back', async () => {
  const th = await initSweep();
  const { ask, askCommit } = makeAsk(rowsOnly1001Due());
  assert.equal(askCommit(), 1001);
  combatComp._jh.isPlaying = true;
  assert.equal(ask(), -1, 'provisional hold applies inside the confirm bound');
  assert.equal(globalThis.KVPV_MAP_SKILL_SWEEP_ABORT(1001), true);
  const gate = th.status(false).thGate;
  assert.equal(gate.animWait, false);
  assert.equal(gate.animAborts, 1);
  assert.ok(isBasic(askCommit()), 'cast right after abort, no 2.5s freeze');
  // CD stamp rolled back: 1001 is offered again well inside its 7s cooldown.
  combatComp._jh.isPlaying = false;
  let reoffered = false;
  for (let i = 0; i < 6 && !reoffered; i++) { advance(500); reoffered = askCommit() === 1001; }
  assert.ok(reoffered, 'never-dispatched ult is not parked for its full cooldown');
});

test('commit never confirmed: hold auto-releases at bound, CD stamp kept', async () => {
  const th = await initSweep();
  const { ask, askCommit } = makeAsk(rowsOnly1001Due());
  assert.equal(askCommit(), 1001);
  combatComp._jh.isPlaying = true; // stuck/foreign pose flag
  advance(399);
  assert.equal(ask(), -1, 'still inside the 400ms confirm bound');
  advance(2); // 401ms: past bound, far from the 2500ms cap
  assert.ok(isBasic(askCommit()), 'unconfirmed hold released, not frozen 2.5s');
  const gate = th.status(false).thGate;
  assert.ok(gate.animUnconfirmedReleases >= 1);
  assert.equal(gate.animConfirmBoundMs, 400);
  // CD stamp kept on bound release (anti-spam): 1001 stays cooling and is
  // not re-offered inside its 7s cooldown, basics keep filling.
  combatComp._jh.isPlaying = false;
  for (let i = 0; i < 6; i++) { advance(500); assert.ok(isBasic(askCommit()), 'no TH spam after bound release'); }
});

test('confirmed cast: pose hold capped by client skill lock (max 2s)', async () => {
  const th = await initSweep();
  // TH-only pool so every released ask offers the next ult.
  const rows = [...Array(5)].map((_, i) => [8001 + i, now + 60000, 0])
    .concat(Object.entries(TH_DUR).map(([id, dur]) => [Number(id), now - 10000, dur]));
  const { ask, askCommit } = makeAsk(rows);
  const first = askCommit();
  assert.ok(isTh(first), `expected TH, got ${first}`);
  assert.equal(globalThis.KVPV_MAP_SKILL_SWEEP_CASTED(first), true, 'dispatch confirms hold');
  combatComp._jh.isPlaying = true;
  advance(999);
  assert.equal(ask(), -1, 'confirmed pose hold blocks inside client lock');
  combatComp._jh.isPlaying = false; // pose really ends
  const second = askCommit();
  assert.ok(isTh(second) && second !== first, `next ult after pose end, got ${second}`);
  // Cap: confirmed hold with stuck pose flag releases at thAnimMaxMs.
  assert.equal(globalThis.KVPV_MAP_SKILL_SWEEP_CASTED(second), true);
  combatComp._jh.isPlaying = true;
  const lockMs = th.status(false).thGate.animLockMs;
  assert.ok(lockMs >= 1000 && lockMs <= 2000, `client lock for held skill, got ${lockMs}`);
  advance(lockMs - 1);
  assert.equal(ask(), -1, 'stuck pose still blocks inside client lock');
  advance(2);
  assert.ok(isTh(askCommit()), 'per-skill lock cap releases confirmed hold, no 2.5s wait');
  assert.ok(th.status(false).thGate.animTimeouts >= 1);
});

test('bossDodgeWaypoint: far-ring dodge stays on exact 305 ring', async () => {
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/04-engine.mjs')).href);
  const wp = mod.bossDodgeWaypoint({ x: 305, y: 0 }, { x: 0, y: 0 }, {
    sign: 1, farStandoffOff: false,
    farStandoff: { off: false, goal: 305, min: 305, max: 305 },
  });
  assert.ok(wp, 'waypoint produced');
  assert.ok(Math.abs(Math.hypot(wp.x, wp.y) - 305) < 1e-9,
    `dodge radius must be 305, got ${Math.hypot(wp.x, wp.y)}`);
  assert.equal(wp.distanceFromBoss, 305);
  assert.notEqual(wp.y, 0, 'dodge still moves sideways');
});
