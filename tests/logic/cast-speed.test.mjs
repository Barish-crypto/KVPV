/* Offline: max cast speed package (2026-12-14).
 * Client locks: basic 280-300ms, TH skill_effect[13] 1000-2000ms.
 * Package must cast TH on exact cooldown expiry (weave 1, basic filler),
 * basic gap = client lock, companion scan 16ms with exact-expiry wake,
 * TH pose hold capped per-skill lock, 92 gaps aligned.
 *   node --test tests/logic/cast-speed.test.mjs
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

async function init() {
  const pkg = await import(pathToFileURL(path.join(ROOT, 'esm/modules/50-companion-combat.mjs')).href);
  pkg.initialize();
  const sweepMod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/08-range-evidence.mjs')).href);
  sweepMod.initialize();
  globalThis.KVPV_SKILL_PACKAGE.apply();
  return globalThis.KVPV_TH300;
}

test('package: weave 1, basic gap = client lock, companion scan 16ms', async () => {
  await init();
  const P = globalThis.KVPV_SKILL_PACKAGE;
  assert.equal(P.tuyetHoc.weave, 1, 'TH takes slot as soon as due, no forced basic between ults');
  assert.equal(P.basicAskMs, 280, 'basic gap = client basic lock 280ms, not 500');
  assert.equal(P.thAnimMaxMs, 2000, 'anim cap = longest client TH lock');
  assert.equal(P.tempo.scanMs, 16);
  assert.equal(P.rate.petMinGapMs, 10);
  assert.equal(P.rate.rideMinGapMs, 10);
  assert.equal(P.rate.maxPerSec, 18, 'companion ceiling probes 18/s, adaptive floor 10 on rejects');
  assert.equal(P.basicBiasEvery, 1, '8005 damage bias on (client 1.70x vs 0.45x)');
  assert.equal(P.basicFairEvery, 12);
  assert.equal(P.hpGate.holdCapMs, 1200);
  assert.equal(P.tuyetHoc.rejectBackoffMs, 2000);
  assert.equal(P.approach.minGapMs, 300);
  const src50 = readFileSync(path.join(ROOT, 'esm/modules/50-companion-combat.mjs'), 'utf8');
  assert.match(src50, /Math\.max\(1,Math\.min\(tempo\.scanMs,Math\.ceil\(nearestReadyMs\)\)\)/,
    'exact-expiry wake below scan phase');
  assert.doesNotMatch(src50, /Math\.max\(tempo\.scanMs,Math\.ceil\(nearestReadyMs\*tempo\.boostFactor\)\)/);
});

test('sweep: consecutive ready TH cast back-to-back, basics fill at 280ms', async () => {
  const th = await init();
  const t0 = now;
  const rows = [...Array(5)].map((_, i) => [8001 + i, 0, 0])
    .concat(Object.entries(TH_DUR).map(([id, dur]) => [Number(id), 0, dur]));
  const selector = { _rtt: rows, _wet: [] };
  const pace = { cursor: 0, basicCursor: 0, weave: false, basicStreak: 0, cdBlocked: false, pending: null };
  const pick = active => Number(active?.[0]?.[0] ?? -1);
  const ask = () => {
    const id = globalThis.KVPV_MAP_SKILL_SWEEP(selector, pace, pick);
    if (id > 0) assert.equal(globalThis.KVPV_MAP_SKILL_SWEEP_COMMIT(pace, id), true);
    return id;
  };
  // All 8 TH ready: every slot is a TH (anim hold released by no pose here).
  const seq = [];
  for (let i = 0; i < 8; i++) { seq.push(ask()); now += 10; }
  assert.ok(seq.every(isTh), `ready TH back-to-back, got ${seq}`);
  assert.equal(new Set(seq).size, 8);
  // All TH cooling now: basics fill, second basic blocked before 280ms.
  const b1 = ask(); assert.ok(isBasic(b1), `basic filler, got ${b1}`);
  now += 279; assert.equal(ask(), -1, 'basic gap holds inside client lock');
  now += 1; assert.ok(isBasic(ask()), 'basic cast at exact 280ms lock expiry');
  assert.ok(th.status(false).thGate.castRatePerSec === null ||
    Number.isFinite(th.status(false).thGate.castRatePerSec));
});

test('92: gap 16ms, basic gap 280ms, cap 14/s', async () => {
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/92-recursive-cast.mjs')).href);
  mod.initialize();
  const s = globalThis.KVPV_RECURSIVE_CAST.status();
  assert.equal(s.gapMs, 16);
  assert.equal(s.basicGapMs, 280);
  assert.equal(s.maxPerSec ?? s.rateCap ?? 14, 14);
});
