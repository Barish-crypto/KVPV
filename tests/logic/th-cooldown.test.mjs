/* Offline: real Tuyet Hoc cooldown (logic đợt 2).
 * Package (50) must not force cooldown-zero / reject-backoff 0, sweep (08)
 * must not invite a TH inside its real 7-30s cooldown (basics fill, TH cast
 * as soon as due), reject backoff is bounded and resets on a successful
 * cast, and 92 polls min(basic pace, TH due) instead of sleeping 1000ms.
 *   node --test tests/logic/th-cooldown.test.mjs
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
let timers = [];
globalThis.setTimeout = (fn, ms) => { timers.push({ fn, ms }); return timers.length; };
globalThis.clearTimeout = () => {};
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};
globalThis._d = { _Yct: { _Eet: 'sel', _Het: 'combat', _zet: 'move' } };
const rosterSkills = [...Array(8)].map((_, i) => [1001 + i, 1])
  .concat([...Array(5)].map((_, i) => [8001 + i, 1]));
globalThis._Ba = { _rJ: { _O$: { ins: { actorId: ACTOR, isDead: false, skills: rosterSkills } } } };

const TH_DUR = { 1001: 7000, 1002: 10000, 1003: 13000, 1004: 15000, 1005: 17000, 1006: 24000, 1007: 30000, 1008: 20000 };
const isTh = id => id >= 1001 && id <= 1008;
const isBasic = id => id >= 8001 && id <= 8005;

async function initPackageAndSweep() {
  const pkg = await import(pathToFileURL(path.join(ROOT, 'esm/modules/50-companion-combat.mjs')).href);
  pkg.initialize();
  const sweepMod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/08-range-evidence.mjs')).href);
  sweepMod.initialize();
  const th = globalThis.KVPV_TH300;
  globalThis.KVPV_COMBO_POLICY.configure({ cadence: 2 });
  th.setTuyetHocPriority(true, 1);
  th.setBasicRetry({ askMs: 500, animMaxMs: 2500 });
  th.setBasicBias(0);
  th.setBasicNativeOrder(true);
  th.setAskDedupe(0);
  return th;
}

test('package defaults to real TH cooldown + bounded reject backoff', async () => {
  delete globalThis.KVPV_TH_COOLDOWN_ZERO;
  delete globalThis.KVPV_TH_REJECT_BACKOFF_MS;
  await initPackageAndSweep();
  assert.equal(globalThis.KVPV_SKILL_PACKAGE.tuyetHoc.cooldownZero, false);
  assert.equal(globalThis.KVPV_SKILL_PACKAGE.tuyetHoc.rejectBackoffMs, 2000);
  assert.equal(globalThis.KVPV_TH_COOLDOWN_ZERO, false, 'package must not force zeroing');
  assert.equal(globalThis.KVPV_TH_REJECT_BACKOFF_MS, 2000, 'package must not force backoff off');
  assert.equal(globalThis.KVPV_TH300.status(false).thGate.cooldownZero, false);

  // A stray zeroing opt-in is drift: re-applying the package restores real CD.
  globalThis.KVPV_TH_COOLDOWN_ZERO = true;
  globalThis.KVPV_TH_REJECT_BACKOFF_MS = 0;
  globalThis.KVPV_SKILL_PACKAGE.apply();
  assert.equal(globalThis.KVPV_TH_COOLDOWN_ZERO, false);
  assert.equal(globalThis.KVPV_TH_REJECT_BACKOFF_MS, 2000);
});

test('sweep: no TH attempt before due, basics fill, TH cast as soon as due', async () => {
  const th = await initPackageAndSweep();
  const t0 = now;
  // Every TH was cast 1s ago: real cooldowns 7-30s, first due at t0+6000.
  const rows = [...Array(5)].map((_, i) => [8001 + i, 0, 0])
    .concat(Object.entries(TH_DUR).map(([id, dur]) => [Number(id), t0 - 1000 + dur, dur])); // row[1]=dueAt (client)
  const due = Object.fromEntries(Object.entries(TH_DUR).map(([id, dur]) => [id, t0 - 1000 + dur]));
  const selector = { _rtt: rows, _wet: [] };
  const pace = { cursor: 0, basicCursor: 0, weave: true, basicStreak: 1, cdBlocked: false, pending: null };
  const offers = [];
  const pick = active => {
    const id = Number(active?.[0]?.[0] ?? -1);
    if (isTh(id)) offers.push({ at: now, id, due: due[id] });
    return id;
  };
  const ask = () => {
    const id = globalThis.KVPV_MAP_SKILL_SWEEP(selector, pace, pick);
    if (id > 0) {
      assert.equal(globalThis.KVPV_MAP_SKILL_SWEEP_COMMIT(pace, id), true);
      if (isTh(id)) due[id] = now + TH_DUR[id];
    }
    return id;
  };

  assert.ok(isBasic(ask()), 'all TH cooling -> basic fills the slot, no idle');
  assert.equal(th.status(false).thGate.readyCount, 0);
  assert.ok(th.status(false).thGate.nextReadyInMs > 0);

  let basics = 1, ults = 0, atFirstDue = null;
  for (let t = t0 + 500; t <= t0 + 40000; t += 500) {
    now = t;
    const id = ask();
    assert.ok(id > 0, `slot at +${t - t0}ms must not idle while basics are ready`);
    if (isBasic(id)) basics++;
    if (isTh(id)) ults++;
    if (t === t0 + 6000) atFirstDue = id;
  }
  assert.equal(atFirstDue, 1001, 'first TH cast immediately when its 7s cooldown ends');
  assert.ok(offers.length > 0 && offers.every(o => o.at >= o.due),
    `no TH invited inside real cooldown: ${JSON.stringify(offers.filter(o => o.at < o.due))}`);
  assert.ok(basics >= 20, `basics fill TH cooldown slots (got ${basics})`);
  assert.ok(ults >= 8, `TH still cast when due (got ${ults})`);
  assert.ok(th.status(false).thGate.cooldownSkips >= 1);
  // Real rows were never zeroed by the sweep.
  for (const row of rows.filter(r => isTh(r[0]))) {
    assert.equal(row[1], t0 - 1000 + TH_DUR[row[0]]);
    assert.equal(row[2], TH_DUR[row[0]]);
  }
});

test('reject backoff: bounded ramp, capped by real CD, reset on success', async () => {
  const th = await initPackageAndSweep();
  assert.equal(globalThis.KVPV_TH_REJECT_BACKOFF_MS, 2000, '08 init must not stamp backoff 0');
  const t0 = now;
  // Only 1001 (7s CD) is due; every other TH is cooling for 30s.
  const rows = [...Array(5)].map((_, i) => [8001 + i, 0, 0])
    .concat(Object.entries(TH_DUR).map(([id, dur]) =>
      Number(id) === 1001 ? [1001, t0 - 3000, dur] : [Number(id), t0 + 30000, dur])); // row[1]=dueAt
  const selector = { _rtt: rows, _wet: [] };
  const pace = { cursor: 0, basicCursor: 0, weave: true, basicStreak: 1, cdBlocked: false, pending: null };
  let reject1001 = true;
  const offers = [];
  const pick = active => {
    const id = Number(active?.[0]?.[0] ?? -1);
    if (isTh(id)) offers.push({ at: now, id });
    if (id === 1001 && reject1001) return -1; // native selector refuses
    return id;
  };
  const ask = () => {
    const id = globalThis.KVPV_MAP_SKILL_SWEEP(selector, pace, pick);
    if (id > 0) assert.equal(globalThis.KVPV_MAP_SKILL_SWEEP_COMMIT(pace, id), true);
    return id;
  };
  const gate = () => th.status(false).thGate;

  assert.ok(isBasic(ask()), 'refused TH falls back to a basic in the same slot');
  assert.deepEqual(gate().thRejectedIds, [1001]);
  assert.equal(gate().thRejectMsById[1001], 2000, 'first rejection: base backoff');
  assert.equal(gate().thRejectLevelById[1001], 1);

  offers.length = 0;
  for (let i = 0; i < 3; i++) { advance(500); assert.ok(isBasic(ask())); }
  assert.equal(offers.filter(o => o.id === 1001).length, 0, 'no re-invite during backoff');

  // Backoff expires at +2000; the next TH slot after that re-offers 1001
  // (basics fill meanwhile) and the second refusal ramps the backoff.
  for (let i = 0; i < 4 && gate().thRejectLevelById[1001] < 2; i++) {
    advance(500); assert.ok(isBasic(ask()), 'second refusal also fills with basic');
  }
  assert.equal(gate().thRejectLevelById[1001], 2);
  assert.equal(gate().thRejectMsById[1001], 4000, 'ramp 2000->4000');

  const secondRejectAt = offers.filter(o => o.id === 1001).at(-1).at;
  offers.length = 0;
  reject1001 = false;
  let castAt = null;
  for (let i = 0; i < 20 && castAt === null; i++) {
    advance(500);
    if (ask() === 1001) castAt = now;
  }
  assert.ok(castAt !== null, 'cast as soon as backoff + cooldown allow');
  assert.ok(offers.every(o => o.at >= secondRejectAt + 4000), 'no re-invite during capped backoff');
  assert.ok(castAt <= secondRejectAt + 5000, 'cast within one weave slot after backoff ends');
  assert.equal(gate().thRejectLevelById[1001], 0, 'successful cast resets the ramp');

  // Basics fill the fresh 7s cooldown, then a new refusal starts at base.
  reject1001 = true;
  for (let i = 0; i < 20 && gate().thRejectLevelById[1001] < 1; i++) {
    advance(500); assert.ok(isBasic(ask()));
  }
  assert.equal(gate().thRejectLevelById[1001], 1);
  assert.equal(gate().thRejectMsById[1001], 2000, 'post-success refusal is base, not the old ceiling');
});

test('92: poll takes min after basic, TH due in 200ms is not held ~900ms', async () => {
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/92-recursive-cast.mjs')).href);
  const casts = [];
  let thDueIn = 200;
  const setup = () => {
    casts.length = 0;
    timers = [];
    const target = {
      isValid: true,
      property: { get: k => k === 'type' ? 0 : k === 'hp' ? [100] : { x: 310, y: 0 } },
    };
    const combat = {
      target, isValidRange: () => true, isValidTarget: () => true,
      setTarget(dest) { this.target = dest; },
      combat(id) { casts.push({ at: now, id }); },
    };
    const rows = [...Array(5)].map((_, i) => [8001 + i, 0, 0])
      .concat([[1001, now + thDueIn, 7000], [1002, now + 30000, 10000]]);
    let basicCursor = 0;
    const selector = {
      _rtt: rows, _wet: [],
      // Native selector naming a cooling TH must not force the cast.
      _f7t(active) {
        const thRow = active.find(r => isTh(Number(r[0])));
        if (thRow) return Number(thRow[0]);
        const ready = active.filter(r => Number(r[1]) <= now);
        return ready.length ? Number(ready[basicCursor++ % ready.length][0]) : -1;
      },
    };
    const role = {
      property: { get: () => ({ x: 0, y: 0 }) },
      getComponent: key => key === 'combat' ? combat : key === 'sel' ? selector : null,
    };
    globalThis._C = { _Ba: { instance: { getRole: () => role } } };
    globalThis._Ba = {
      _rJ: { _O$: { ins: { actorId: ACTOR, isDead: false } } },
      _Jtt: { _ant: { ins: { getCfgById: () => { const c = []; c[15] = 0; return c; } } } },
    };
    delete globalThis.KVPV_SKILL_CAST_VERIFY;
    delete globalThis.KVPV_FAR_SCOPE;
    mod.initialize();
    return globalThis.KVPV_RECURSIVE_CAST;
  };

  thDueIn = 200;
  let api = setup();
  const t0 = now;
  api.start({ singularity: true });
  assert.deepEqual(casts, [{ at: t0, id: 8001 }], 'cooling TH not cast, basic fills');
  const delay = timers[timers.length - 1].ms;
  assert.ok(delay <= 300, `poll after basic must wake for TH due, got ${delay}ms (was 1000)`);
  advance(delay);
  timers[timers.length - 1].fn();
  assert.equal(casts[1]?.id, 1001, 'TH cast right when due');
  assert.ok(casts[1].at - t0 <= 300, `TH held only ${casts[1].at - t0}ms after basic`);
  api.stop();

  // Long TH cooldown: basics keep filling every BASIC_GAP, no TH attempt.
  thDueIn = 30000;
  api = setup();
  api.start({ singularity: true });
  assert.equal(casts[0]?.id, 8001);
  assert.equal(timers[timers.length - 1].ms, 280, 'poll = min(280 basic lock pace, 30000 TH due)');
  advance(280);
  timers[timers.length - 1].fn();
  assert.equal(casts[1]?.id, 8002, 'basic fill while TH cools, actor never idle');
  assert.ok(casts.every(c => isBasic(c.id)), 'no TH attempt inside real cooldown');
  api.stop();
});
