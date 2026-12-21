import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = p => fs.readFileSync(new URL('../../' + p, import.meta.url), 'utf8');

// Abigail live 2026-12-21: 3 far-ring maps (Thien Quan/Linh Lung/Phu Van)
// still froze cast, then both tabs parked idle on common 1005/1006 type0.
// Root families pinned here: (1) farm-stall 30s exit inside far ring fed the
// freeze (stage auto tắt + 60s suppress, bypassing 09 exit ladder) and its
// key missed floor/wave; (2) silently swallowed combat() (HitRun phase guard)
// still advanced cast counters/clocks; (3) d>310 castReady false and the
// recovering cast died on native isValidRange (false at 305).

async function boot93(env) {
  const calls = { soft: [], exits: [], reenters: [], basic10: [], tq: [], tuVuot: 0, linhLung: [], rune: [] };
  const state = {
    hp: 'hp' in env ? env.hp : 100000, hpMax: 100000, casts: 0, curWare: env.curWare ?? 1,
    curLv: env.curLv ?? 50, map: env.map ?? 2991, target: env.target !== false,
  };
  const target = { id: 555, property: { get: k =>
    k === 'type' ? 1 : k === 'occ' ? 999 : k === 'id' ? 555 :
    k === 'hp' ? (state.hp === null ? null : [state.hp, state.hpMax]) : null } };
  const combat = { get target() { return state.target ? target : null; } };
  const role = {
    property: { get: k => k === 'position' ? { x: 100, y: 200 } : null },
    getComponent: kind => kind === 'combat' ? combat : { running: () => false },
  };
  const stage = { auto: env.stageAuto === true,
    get curLv() { return state.curLv; }, get curWare() { return state.curWare; } };
  const W = {
    __KVPV_OWN_ACTOR_ID: '123',
    document: { hidden: false },
    setInterval: () => 1, clearInterval: () => {},
    KVPV_V1: { timers: { setInterval: () => 2, clearInterval: () => {} } },
    _Ba: { _rJ: { _O$: { ins: { actorId: 123, isDead: false } } },
      _$a: { SceneUtil: { isCommonScene: env.common !== false },
        _yo: { ins: { intoSce: [state.map] } } },
      _Co: { _Mo: { ins: stage } } },
    _C: { _Mn: { _Cn: { get currentID() { return state.map; } } },
      _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Het: 'combat', _zet: 'mover' } },
    _ft: { _po: { ins: { getCfgById: () => [0, 'map', 0, 0, 0, 0, 0, env.cfgType ?? 0] } } },
    KVPV_SKILL_PACKAGE_PLAYER_RUNNING: true,
    KVPV_SKILL_PACKAGE_PLAYER: { status: () => ({ running: true, fastCasts: state.casts }),
      start: () => calls.basic10.push('skill_package_start') },
    KVPV_FAR_SCOPE: { status: () => env.far
      ? { inside: true, kind: env.far, effectiveKind: env.far, floor: env.floor ?? 3 }
      : { inside: false, kind: 'OUTSIDE', effectiveKind: 'OUTSIDE', floor: null } },
    KVPV_CAST_STALL_BOT: { trigger: r => { calls.soft.push(r); return { ok: true }; } },
    KVPV_SCENE_ENTRY_GUARD: {
      exit: r => { calls.exits.push(r); return { ok: true }; },
      reenter: r => { calls.reenters.push(r); return { ok: true }; },
    },
    KVPV_DAILY: { quickState: () => ({ job: env.job ?? 'rảnh' }),
      tuVuotIdle: () => { calls.tuVuot++; return true; } },
    KVPV_CONTEXT_BRAIN: {
      manualFarStatus: () => ({ kind: env.manualKind ?? null }),
      farRingGate: () => env.gate ?? { allow: false, reason: 'quest_first_unfinished_quest', stack: { ready: false } },
    },
    KVPV_BASIC10: { start: () => calls.basic10.push('start'), sync: () => calls.basic10.push('sync') },
    KVPV_TQ_AUTO_CONTROL: { start: () => calls.tq.push('start') },
    KVPV_LINHLUNG_TH: { start: o => calls.linhLung.push(o) },
    KVPV_RUNE_BOSS: { start: () => calls.rune.push('start') },
  };
  globalThis.window = W;
  const mod = await import('../../esm/modules/93-freeze-heal.mjs');
  mod.initialize();
  return { api: W.KVPV_FREEZE_HEAL, calls, state, W };
}

function withClock(fn) {
  return async () => {
    const realNow = Date.now;
    let now = 1797820000000;
    Date.now = () => now;
    try { await fn(ms => { now += ms; }); }
    finally { Date.now = realNow; delete globalThis.window; }
  };
}

test('(a) far-ring new wave full HP is progress, not a farm hang', withClock(async advance => {
  const { api, calls, state } = await boot93({ far: 'THIEN_QUAN', common: false, cfgType: 35 });
  api.scan();
  advance(20000); state.hp = 10000; state.casts += 50; api.scan(); // boss nearly dead
  advance(20000); state.hp = 100000; state.curWare = 2; api.scan(); // new wave, full HP
  advance(29000); state.casts += 100; api.scan(); // HP flat but wave is only 29s old
  assert.deepEqual(calls.soft.filter(r => /farm_stall/.test(r)), []);
  assert.deepEqual(calls.exits, []);
  // HP jump under the same key (wave flag lagging) also rebases.
  state.hp = 5000; api.scan();
  advance(20000); state.hp = 100000; api.scan();
  advance(29000); api.scan();
  assert.deepEqual(calls.soft.filter(r => /farm_stall/.test(r)), []);
  api.stop('test');
}));

test('(d) farm-stall 30s inside far ring soft-heals only, never exits', withClock(async advance => {
  const { api, calls, state } = await boot93({ far: 'LINH_LUNG', common: false, cfgType: 35 });
  api.scan();
  advance(29000); state.casts += 100; api.scan();
  assert.deepEqual(calls.soft.filter(r => /farm_stall/.test(r)), [], 'no heal before 30s');
  advance(1000); api.scan();
  assert.equal(calls.soft.filter(r => /farm_stall_30s/.test(r)).length, 1);
  assert.deepEqual(calls.exits, [], 'far-ring farm-stall must not exit (09 owns exit ladder)');
  assert.deepEqual(calls.reenters, []);
  assert.equal(api.status().farm.heals, 1);
  advance(30000); api.scan(); // still hung: next window soft-heals again, still no exit
  assert.equal(calls.soft.filter(r => /farm_stall_30s/.test(r)).length, 2);
  assert.deepEqual(calls.exits, []);
  api.stop('test');
}));

test('farm-stall 30s outside far ring still escapes (Abigail order kept)', withClock(async advance => {
  const common = await boot93({ map: 1005, cfgType: 0 });
  common.api.scan();
  advance(30000); common.api.scan();
  assert.equal(common.calls.reenters.length, 1, 'common-map hung farm re-enters');
  assert.deepEqual(common.calls.exits, []);
  common.api.stop('test');

  const dungeon = await boot93({ map: 2403, common: false, cfgType: 22 });
  dungeon.api.scan();
  advance(30000); dungeon.api.scan();
  assert.equal(dungeon.calls.exits.length, 1, 'dungeon hung farm exits for owner re-entry');
  dungeon.api.stop('test');
}));

test('null HP never accumulates a farm-stall verdict', withClock(async advance => {
  const { api, calls } = await boot93({ far: 'PHU_VAN', common: false, cfgType: 35, hp: null });
  api.scan();
  advance(90000); api.scan();
  assert.deepEqual(calls.soft.filter(r => /farm_stall/.test(r)), []);
  assert.deepEqual(calls.exits, []);
  api.stop('test');
}));

test('idle common map 1005 no target + daily ranh picks ordinary training', withClock(async advance => {
  const { api, calls } = await boot93({ map: 1005, cfgType: 0, target: false });
  api.scan();
  advance(14000); api.scan();
  assert.deepEqual(calls.basic10, [], 'no pick before the short idle threshold');
  advance(1000); api.scan();
  assert.deepEqual(calls.basic10, ['start', 'sync'], 'BASIC10 owns target acquire + train');
  assert.equal(api.status().idleWork.picks, 1);
  advance(10000); api.scan();
  assert.equal(api.status().idleWork.picks, 1, 'retry throttled, no spam');
  api.stop('test');
}));

test('idle common map returns to far ring on manual train / ready stack', withClock(async advance => {
  const manual = await boot93({ map: 1006, cfgType: 0, target: false, manualKind: 'LINH_LUNG' });
  manual.api.scan(); advance(15000); manual.api.scan();
  assert.deepEqual(manual.calls.linhLung, [{ force: true }]);
  assert.deepEqual(manual.calls.basic10, []);
  manual.api.stop('test');

  const stack = await boot93({ map: 1006, cfgType: 0, target: false,
    gate: { allow: true, reason: 'tu_vuot_stack_ready', stack: { ready: true } } });
  stack.api.scan(); advance(15000); stack.api.scan();
  assert.deepEqual(stack.calls.tq, ['start']);
  assert.equal(stack.calls.tuVuot, 1);
  assert.deepEqual(stack.calls.basic10, []);
  stack.api.stop('test');
}));

test('(b) far-ring cast band covers d=308..312, settle stays 305', () => {
  const range = read('esm/modules/08-range-evidence.mjs');
  const band = Number(range.match(/const TQ_CAST_BAND=(\d+);/)[1]);
  const settle = Number(range.match(/const FAR_SETTLE_EPSILON=([\d.]+);/)[1]);
  const tqCastBand = (d, goal = 305) => d >= goal - settle && d <= goal + band;
  for (const d of [304.5, 305, 308, 310, 311, 312]) assert.equal(tqCastBand(d), true, 'd=' + d);
  for (const d of [304.4, 312.1, 320]) assert.equal(tqCastBand(d), false, 'd=' + d);
  // Recovering/stall cast: distance authority, no isValidRange demand in band.
  assert.match(range, /ringAuthority=\(FAR_RING_SCOPES\.includes\(currentFarKind\(\)\)\|\|ringScope\(\)\)/);
  assert.match(range, /if\(!ringAuthority&&typeof r\.c\?\.isValidRange==='function'/);
  // Scope flicker OUTSIDE + physical far map still resolves the 305 goal kind.
  assert.match(range, /const farKindOf=\(sc\)=>String\(sc\?\.effectiveKind\?\?sc\?\.kind\?\?''\);/);
  assert.match(range, /FAR_RING_SCOPES\.includes\(currentFarKind\(\)\)\|\|ringScope\(kind\)/);
  // Trial range 310 ensured on far-ring entry, not only via 09 handoff.
  assert.match(range, /function ensureTrialRange\(\)/);
  assert.match(range, /trial\.setTrialRange\(310\);trial\.enable\(true\);/);
});

test('(c) silent dispatch + HitRun KITE wedge are measured as no cast', () => {
  const range = read('esm/modules/08-range-evidence.mjs');
  // fastCasts / lastDispatchAt advance only on a real 1039 signal.
  assert.match(range, /if\(pending\.signaled\)\{dispatch\.signals\+\+;dispatch\.silentStreak=0;/);
  assert.match(range, /ST\.lastDispatchAt=Date\.now\(\);ST\.lastInvocation=ST\.lastDispatchAt;/);
  assert.match(range, /if\(dispatch\.signals\+dispatch\.unverifiable>signalsBefore\)\{\s*\n\s*ST\.fastCasts\+\+;/);
  assert.match(range, /ST\.lastReason='cast_silent_dispatch';/);
  assert.doesNotMatch(range, /ST\.lastInvocation=Date\.now\(\);ST\.lastDispatchAt=ST\.lastInvocation;ST\.ownerFailStreak=0;/);
  // Phase-stuck watchdog recovers through the owner API, then casts.
  assert.match(range, /\['RETREAT','DODGE','KITE_OUT','KITE_IN'\]\.includes\(phase\)/);
  assert.match(range, /recoverPhase\?\.\('cast_stall_'\+phase\.toLowerCase\(\)\)/);
  assert.match(range, /hitrun_phase_stuck_/);
  // 04 owner: recoverPhase ends the phase via internal finish paths; the
  // guard counts swallowed combat instead of returning silently.
  const engine = read('esm/modules/04-engine.mjs');
  assert.match(engine, /function recoverPhase\(reason='cast_stall'\)/);
  assert.match(engine, /S\.swallowedCombat=\(Number\(S\.swallowedCombat\)\|\|0\)\+1;/);
  assert.match(engine, /else S\._tq115\?\.end\?\.\(String\(reason\),clock\(\),true\);/);
  // 09 far watchdog measures real casts, not attempts.
  const modes = read('esm/modules/09-modes.mjs');
  assert.match(modes, /const casts=farThCastCount;/);
  assert.doesNotMatch(modes, /const casts=Math\.max\(farThCastCount,farCastAttempts\);/);
});
