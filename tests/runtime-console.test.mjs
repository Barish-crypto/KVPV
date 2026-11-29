import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { makeHarness, run } = require('../tools/runtime-console.cjs');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');

test('generated full bundle boots with no initializer, timer or console errors', () => {
  const report = run({ steps: 120, stepMs: 100 });
  assert.equal(report.runtimeReady, '1.0.0');
  assert.equal(report.moduleSet, 98);
  assert.deepEqual(report.initErrors, {});
  assert.deepEqual(report.uncaught, []);
  assert.deepEqual(report.errors, []);
  assert.ok(report.drive.fired > 100, 'recurring module timers must actually run');
});

test('scheduler status calls stay silent by default', () => {
  const harness = makeHarness();
  harness.boot();
  for (const name of ['KVPV_DAILY', 'KVPV_V9', 'KVPV_EVENTS13', 'KVPV_EVENTS25']) {
    const api = harness.sandbox[name];
    const status = api?.status;
    assert.equal(typeof status, 'function', name + '.status must exist');
    const before = harness.report().console.length;
    status.call(api);
    const after = harness.report().console.length;
    assert.equal(after, before, name + '.status() must not spam the console during combat');
  }
  assert.deepEqual(harness.report().errors, []);
});

test('far-ring maps cast on a faster ask floor than normal maps', () => {
  for (const scenario of ['THIEN_QUAN', 'LINH_LUNG', 'PHU_VAN']) {
    const harness = makeHarness({ scenario });
    harness.boot();
    harness.driveFarRing();
    harness.advance(100, 4);
    const th = harness.sandbox.KVPV_TH300;
    let status = th.status(false);
    assert.equal(status.farAskGapMs, 30, scenario + ' must expose the far ask floor');
    assert.equal(status.effectiveScanMs, 30, scenario + ' scan must follow the far floor');
    assert.equal(status.scheduledScanMs, 30, scenario + ' timer must be rescheduled');
    assert.equal(typeof th.setFarAskGap, 'function');
    const applied = th.setFarAskGap(40);
    assert.equal(applied.farAskGapMs, 40);
    assert.equal(applied.effectiveMs, 40);
    assert.equal(applied.nativeCooldownPreserved, true);
    harness.advance(100, 2);
    status = th.status(false);
    assert.equal(status.scheduledScanMs, 40, scenario + ' live override must reschedule');
    assert.throws(() => th.setFarAskGap(4), /8\.\.5000 ms/,
      'the historical disconnect floor must stay protected');
    th.setFarAskGap(30);
    assert.deepEqual(harness.report().errors, []);
  }
  const normal = makeHarness();
  normal.boot();
  normal.advance(100, 2);
  assert.equal(normal.sandbox.KVPV_ASK_GAP_MS, 50, 'global ask default stays 50ms');
  assert.equal(normal.sandbox.KVPV_TH300.status(false).effectiveScanMs, 50,
    'non far-ring maps keep the documented 50ms floor');
});

test('Linh Lung far-ring scenario starts TH300 at the 310 goal without errors', () => {
  const report = run({ scenario: 'LINH_LUNG', steps: 120, stepMs: 100 });
  assert.deepEqual(report.initErrors, {});
  assert.deepEqual(report.errors, []);
  const scope = report.calls.find(call => call.label === 'farScope.status');
  assert.equal(scope.value.kind, 'LINH_LUNG');
  assert.equal(scope.value.inside, true);
  const start = report.calls.find(call => call.label === 'mode.start');
  assert.equal(start.ok, true);
  assert.equal(start.value.mode, 'BOSS_TH300_SCAN');
  assert.equal(start.value.lastError, '');
  const th = report.calls.find(call => call.label === 'th300.status');
  assert.equal(th.value.running, true);
  assert.equal(th.value.goalDistance, 310);
  assert.ok(report.drive.fired > 100);
});

test('Thien Quan scope lock still lets the owned player cast at 310', () => {
  const harness = makeHarness({ scenario: 'THIEN_QUAN' });
  harness.boot();
  const control = harness.sandbox.KVPV_DESKTOP_CONTROL;
  harness.sandbox.KVPV_DESKTOP_CONTROL = Object.freeze({
    ...control,
    status: () => ({ ...(control?.status?.() ?? {}), scopeLock: 'THIEN_QUAN' })
  });

  const scope = harness.invoke('farScope.status', () => harness.sandbox.KVPV_FAR_SCOPE?.status?.());
  assert.equal(scope.value.kind, 'THIEN_QUAN');
  assert.equal(scope.value.inside, true);
  const start = harness.invoke('mode.start', () => harness.sandbox.KVPV_MODE?.start?.('BOSS_TH300_SCAN'));
  assert.equal(start.ok, true);
  assert.equal(start.value.mode, 'BOSS_TH300_SCAN');
  assert.equal(start.value.lastError, '');

  harness.advance(100, 60);
  const th = harness.sandbox.KVPV_TH300.status(false);
  assert.equal(th.goalDistance, 310);
  assert.ok(th.fastCasts > 0, 'the player controller must keep casting on the TQ ring');
  assert.ok(harness.report().casts.length > 0);
  assert.deepEqual(harness.report().errors, []);
});

test('Thien Quan scope lock stops core combat inside Linh Lung', () => {
  const harness = makeHarness({ scenario: 'LINH_LUNG' });
  harness.boot();
  const control = harness.sandbox.KVPV_DESKTOP_CONTROL;
  harness.sandbox.KVPV_DESKTOP_CONTROL = Object.freeze({
    ...control,
    status: () => ({ ...(control?.status?.() ?? {}), scopeLock: 'THIEN_QUAN' })
  });

  const start = harness.invoke('locked mode start', () =>
    harness.sandbox.KVPV_MODE.start('BOSS_TH300_SCAN'));
  assert.equal(start.ok, true);
  assert.match(start.value.lastError, /Scope lock/);

  harness.driveFarRing();
  harness.advance(100, 20);
  const mode = harness.sandbox.KVPV_MODE.status(false);
  assert.equal(mode.mode, 'OFF');
  assert.match(mode.reason, /Scope lock/);
  assert.equal(harness.sandbox.KVPV_HITRUN1.status(false).running, false,
    'HitRun must not stay armed in a locked-out map');
  assert.deepEqual(harness.report().errors, []);
});

test('far-cast watchdog recovers a stalled skill sweep without waiting for AI', () => {
  const harness = makeHarness({ scenario: 'LINH_LUNG', stallSkill: true });
  harness.boot();
  harness.driveFarRing();
  harness.advance(100, 50);
  const watchdog = harness.sandbox.KVPV_MODE.status().farWatchdog;
  assert.equal(watchdog.recoveries, 1);
  assert.match(watchdog.lastReason, /skill_package_rearm/);
  harness.injectSkills();
  harness.advance(100, 20);
  assert.ok(harness.sandbox.__KVPV_HARNESS_CASTS.length > 0, 'casts must resume after the self-heal');
  assert.deepEqual(harness.report().errors, []);
});

test('post-clear radial retreat issues one 310 waypoint even when the next boss is ineligible', () => {
  const harness = makeHarness({ scenario: 'LINH_LUNG' });
  harness.setBossDistance(20);
  harness.boot();
  const before = harness.report().moves.length;

  const eligible = harness.invoke('recoverFarRing(post_clear)', () =>
    harness.sandbox.KVPV_TH300.recoverFarRing('post_clear'));
  assert.equal(eligible.ok, true);
  assert.equal(eligible.value.active, true);
  assert.equal(eligible.value.distance, 20);
  assert.equal(eligible.value.goal, 310);
  assert.ok(eligible.value.actions.includes('radial_waypoint'));
  assert.ok(harness.report().moves.length > before, 'off-band recovery must actually move the actor');
  const waypoint = harness.report().moves[before];
  assert.ok(Math.abs(Math.hypot(waypoint.x - 20, waypoint.y) - 310) < 0.001,
    'the waypoint must sit on the shared 310 ring, not beside the boss');

  // A freshly spawned wave boss can be type 1 but not yet accepted by the
  // scope model. Retreat must not wait for eligibility to catch up.
  harness.sandbox.KVPV_FAR_SCOPE = Object.freeze({
    ...harness.sandbox.KVPV_FAR_SCOPE,
    eligible: () => false
  });
  const fresh = harness.invoke('recoverFarRing(fresh_boss)', () =>
    harness.sandbox.KVPV_TH300.recoverFarRing('post_clear_fresh_boss'));
  assert.equal(fresh.value.active, true);
  assert.ok(fresh.value.actions.includes('radial_waypoint'));

  // A dead/invalid leftover target is not a retreat anchor.
  harness.setBossHp(0, 1000);
  const dead = harness.invoke('recoverFarRing(dead)', () =>
    harness.sandbox.KVPV_TH300.recoverFarRing('post_clear_dead'));
  assert.equal(dead.value.active, false);
  assert.equal(dead.value.reason, 'no_eligible_target');
  harness.sandbox.__KVPV_HARNESS_COMBAT.target.isValid = false;
  const stale = harness.invoke('recoverFarRing(stale)', () =>
    harness.sandbox.KVPV_TH300.recoverFarRing('post_clear_stale'));
  assert.equal(stale.value.active, false);
  assert.equal(stale.value.reason, 'no_eligible_target');
  assert.deepEqual(harness.report().errors, []);
});

test('post-boss centre tap touches the boss core then returns to the far ring', () => {
  for (const [scenario, goal] of [['THIEN_QUAN', 310]]) {
    const harness = makeHarness({ scenario });
    harness.boot();
    harness.driveFarRing();
    harness.advance(100, 20);
    const before = harness.report().moves.length;

    harness.setBossHp(0, 1000);
    harness.advance(100, 3);
    const entered = harness.sandbox.KVPV_TH300.status(false);
    assert.equal(entered.centreTap.taps, 1, scenario + ' must tap the core once per boss');
    assert.equal(entered.centreTap.phase, 'in');
    const moves = harness.report().moves.slice(before);
    assert.ok(moves.some(move => Math.abs(move.x - 307) < 0.001 && Math.abs(move.y) < 0.001),
      scenario + ' must issue one native moveTo at the exact boss position');

    harness.advance(100, 25);
    const done = harness.sandbox.KVPV_TH300.status(false);
    assert.equal(done.centreTap.active, false);
    assert.match(String(done.centreTap.doneKey), /9900001/);
    assert.equal(done.centreTap.probeAttempts, 0,
      scenario + ' the post-boss tap must not spend the next-boss probe');
    assert.ok(done.centreTap.probeAt > 0,
      scenario + ' the reserved probe must wait out its cooldown instead of shuttling again');
    const exitMoves = harness.report().moves.slice(before);
    assert.ok(exitMoves.some(move => Math.abs(Math.hypot(move.x - 307, move.y) - goal) < 0.001),
      scenario + ' must return to the ' + goal + ' ring after the core tap');
    assert.deepEqual(harness.report().errors, []);
  }
});

test('an undetected second boss resumes casting after the post-boss core tap', () => {
  for (const [scenario, goal] of [['THIEN_QUAN', 310]]) {
    const harness = makeHarness({ scenario });
    harness.boot();
    harness.driveFarRing();
    harness.advance(100, 20);
    const initialCasts = harness.report().casts.length;
    const bossTarget = harness.sandbox.__KVPV_HARNESS_COMBAT.target;
    assert.ok(initialCasts > 0, scenario + ' the first boss must cast');

    // Boss 1 dies. One bounded core tap, then back to the ring.
    harness.setBossHp(0, 1000);
    harness.advance(100, 30);
    assert.equal(harness.sandbox.KVPV_TH300.status(false).centreTap.active, false,
      scenario + ' the post-boss tap must finish');

    // Boss 2 spawns but the native client has not selected it yet. The wave
    // is unchanged, so the post-boss tap must not have spent this probe.
    harness.setBossHp(1000, 1000);
    harness.setBossGeneration('99123456789021', 228482);
    const movesBeforeProbe = harness.report().moves.length;
    harness.sandbox.__KVPV_HARNESS_COMBAT.target = null;
    let probed = null;
    for (let step = 0; step < 12 && !probed; step++) {
      harness.advance(100, 10);
      const status = harness.sandbox.KVPV_TH300.status(false);
      if (status.centreTap.taps === 2) probed = status;
    }
    assert.ok(probed, scenario + ' boss 2 must get one bounded centre probe');
    assert.ok(probed.centreTap.probe || probed.centreTap.probeAttempts === 1,
      scenario + ' the next-boss centre waypoint must be a probe');

    // Touching the core lets the native client detect boss 2 again.
    harness.sandbox.__KVPV_HARNESS_COMBAT.target = bossTarget;
    harness.advance(100, 40);
    const resumed = harness.report();
    assert.ok(resumed.casts.length > initialCasts + 5,
      scenario + ' casts must resume on boss 2 without a freeze');
    const settled = harness.sandbox.KVPV_TH300.status(false);
    assert.equal(settled.centreTap.active, false);
    assert.equal(settled.centreTap.taps, 2,
      scenario + ' no further core shuttle once boss 2 is detected');
    assert.ok(resumed.moves.slice(movesBeforeProbe)
      .some(move => Math.abs(Math.hypot(move.x - 307, move.y) - goal) < 0.001),
    scenario + ' must retreat to the ' + goal + ' ring around boss 2');
    assert.deepEqual(resumed.errors, []);
  }
});

test('transform in Thiên Quan never walks the actor off the 310 ring', () => {
  const harness = makeHarness({ scenario: 'THIEN_QUAN' });
  harness.boot();
  harness.driveFarRing();
  harness.advance(100, 10);
  const before = harness.report().moves.length;
  // Use the native model the transform API reads: replacing KVPV_TRANSFORM10
  // itself is unreliable because 50-companion-combat re-applies the package.
  harness.sandbox._Ba._s3 = { _ZJ: { ins: {
    curShowId: 1, isTransforming: () => true,
    getTransformingSkills: () => ({ skills: [], comSkills: [] })
  } } };
  assert.equal(harness.sandbox.KVPV_TRANSFORM10.transformed(), true);

  // Boss dies: the normal post-boss core tap must not start while transformed.
  harness.setBossHp(0, 1000);
  harness.advance(100, 10);
  let st = harness.sandbox.KVPV_TH300.status(false);
  assert.equal(st.centreTap.taps, 0, 'a transformed actor must not tap the boss core');

  // Boss 2 is undetected: the reserved wave probe must stay parked too.
  harness.setBossHp(1000, 1000);
  harness.sandbox.__KVPV_HARNESS_COMBAT.target = null;
  harness.advance(100, 90);
  st = harness.sandbox.KVPV_TH300.status(false);
  assert.equal(st.centreTap.taps, 0, 'transformed actor must not probe the remembered core');
  assert.equal(st.centreTap.probeAttempts, 0, 'the probe budget must survive the transformed window');
  assert.ok(!harness.report().moves.slice(before)
    .some(move => Math.abs(move.x - 307) < 0.001 && Math.abs(move.y) < 0.001),
  'no native moveTo to the boss core while transformed');
  assert.match(st.lastReason, /centre_tap_gated|not_tianquan_boss/);
  assert.deepEqual(harness.report().errors, []);
});

test('transforming mid tap retires the core waypoint immediately', () => {
  const harness = makeHarness({ scenario: 'THIEN_QUAN' });
  harness.boot();
  harness.driveFarRing();
  harness.setBossHp(0, 1000);
  harness.advance(100, 2);
  assert.equal(harness.sandbox.KVPV_TH300.status(false).centreTap.phase, 'in');
  harness.sandbox._Ba._s3 = { _ZJ: { ins: {
    curShowId: 1, isTransforming: () => true,
    getTransformingSkills: () => ({ skills: [], comSkills: [] })
  } } };
  harness.advance(100, 2);
  assert.notEqual(harness.sandbox.KVPV_TH300.status(false).centreTap.phase, 'in',
    'a live form must end the inbound core waypoint on the next tick');
  assert.deepEqual(harness.report().errors, []);
});

test('a frozen far-ring entry exits the map once through the scene guard', () => {
  const harness = makeHarness({ scenario: 'LINH_LUNG', stallSkill: true, sceneRpc: true });
  harness.boot();
  harness.driveFarRing();
  const callsBefore = harness.sandbox.__KVPV_HARNESS_SCENE_CALLS.length;
  harness.advance(100, 20);
  assert.equal(harness.sandbox.KVPV_MODE.status(false).farWatchdog.exits, 0,
    'the short recovery window must not eject the actor');

  harness.advance(100, 240);
  const report = harness.sandbox.KVPV_MODE.status(false);
  assert.equal(report.farWatchdog.exits, 1, 'a long frozen entry must request one exit');
  assert.ok(report.farWatchdog.exitSentAt > 0);
  assert.match(report.farWatchdog.lastExitReason, /far_cast_frozen/);
  const exits = harness.sandbox.__KVPV_HARNESS_SCENE_CALLS.slice(callsBefore)
    .filter(call => Number(call[0]) === 0);
  assert.equal(exits.length, 1, 'the guarded exit must be sent exactly once');
  assert.deepEqual(exits[0], [0, 1]);

  harness.advance(100, 100);
  assert.equal(harness.sandbox.KVPV_MODE.status(false).farWatchdog.exits, 1,
    'later watchdog turns must not re-send the exit');
  assert.deepEqual(harness.report().errors, []);
});

test('undetected boss probes the remembered core then returns to the far ring', () => {
  for (const [scenario, goal] of [['THIEN_QUAN', 310]]) {
    const harness = makeHarness({ scenario });
    harness.boot();
    harness.driveFarRing();
    harness.advance(100, 20);
    const before = harness.report().moves.length;

    // The native client has not selected the new boss yet. TH300 must still
    // use the last confirmed boss core as the probe target.
    harness.sandbox.__KVPV_HARNESS_COMBAT.target = null;
    harness.advance(100, 2);
    const entered = harness.sandbox.KVPV_TH300.status(false);
    assert.equal(entered.centreTap.probe, true, scenario + ' must mark the center probe');
    assert.equal(entered.centreTap.taps, 1, scenario + ' must probe once for the undetected boss');
    assert.equal(entered.centreTap.phase, 'in');
    const moves = harness.report().moves.slice(before);
    assert.ok(moves.some(move => Math.abs(move.x - 307) < 0.001 && Math.abs(move.y) < 0.001),
      scenario + ' must move to the remembered boss core without a native target');

    harness.advance(100, 25);
    const done = harness.sandbox.KVPV_TH300.status(false);
    assert.equal(done.centreTap.active, false);
    assert.equal(done.centreTap.probeAttempts, 1);
    const exitMoves = harness.report().moves.slice(before);
    assert.ok(exitMoves.some(move => Math.abs(Math.hypot(move.x - 307, move.y) - goal) < 0.001),
      scenario + ' must return to the ' + goal + ' ring after the probe');

    // One probe per wave. An empty wave must not become an endless shuttle.
    harness.advance(100, 220);
    const settled = harness.sandbox.KVPV_TH300.status(false);
    assert.equal(settled.centreTap.probeAttempts, 1);
    assert.equal(settled.centreTap.taps, 1, 'centre probe must not repeat in one wave');
    assert.deepEqual(harness.report().errors, []);
  }
});

test('centre tap ends at the radial exit and cannot reopen a native chase', () => {
  const harness = makeHarness({ scenario: 'LINH_LUNG' });
  harness.boot();
  const pacing = harness.sandbox.KVPV_MOVE_ATTACK;
  pacing.beginCenterTap({ x: 307, y: 0 }, 1800);
  assert.ok(pacing.status().centerTap, 'the core waypoint must be armed while moving in');
  pacing.beginRingRecovery();
  assert.equal(pacing.status().centerTap, null,
    'the core waypoint must be retired as soon as the radial exit starts');
  assert.equal(pacing.status().ringRecovery, true);
  pacing.endCenterTap();

  const pacingSource = read('esm/modules/00-skill-pacing.mjs');
  assert.match(pacingSource, /function maBeginRingRecovery\(\)\{maEndCenterTap\(\);/);
  const keeper = read('esm/modules/09-range-keeper310.mjs');
  assert.match(keeper, /ring_recovery_waypoint_only/,
    'ring recovery must not be a blanket pass for native boss chases');
  assert.match(keeper, /Math\.abs\(dWay-recGoal\)<=0\.001/);
  const gap = read('esm/modules/08-range-evidence.mjs');
  assert.match(gap, /if\(tqStandStill\(\)\)\{gapRetreat\.until=0;return false;\}/,
    'a gap hold must not suppress the first far-ring casts after a handoff');
  assert.match(gap, /if\(kind==='LINH'\+'_LUNG'\|\|kind==='PHU'\+'_VAN'\)return false;/,
    'Linh Lung and Phù Văn must not arm a core tap');
  const modes = read('esm/modules/09-modes.mjs');
  assert.match(modes, /recoverFarRing\?\.\('no_cast_target_recovery'\)/,
    'the watchdog must retreat even while the new boss is still ineligible');
  assert.deepEqual(harness.report().errors, []);
});

test('Linh Lung and Phù Văn stay on the ring and cast the skill package', () => {
  for (const scenario of ['LINH_LUNG', 'PHU_VAN']) {
    const harness = makeHarness({ scenario });
    harness.boot();
    harness.driveFarRing();
    harness.advance(100, 20);
    const boss = harness.sandbox.__KVPV_HARNESS_COMBAT.target;
    const castsBefore = harness.report().casts.length;
    assert.ok(castsBefore > 0, scenario + ' must cast the skill package from the ring');
    assert.equal(harness.sandbox.KVPV_TH300.status(false).centreTap.taps, 0);

    const before = harness.report().moves.length;
    harness.setBossHp(0, 1000);
    harness.advance(100, 10);
    let st = harness.sandbox.KVPV_TH300.status(false);
    assert.equal(st.centreTap.taps, 0, scenario + ' a dead boss must not pull the actor in');
    assert.equal(st.centreTap.active, false);
    assert.ok(!harness.report().moves.slice(before)
      .some(move => Math.abs(move.x - 307) < 0.001 && Math.abs(move.y) < 0.001),
    scenario + ' must not move onto the boss core');

    harness.setBossHp(1000, 1000);
    harness.sandbox.__KVPV_HARNESS_COMBAT.target = null;
    harness.advance(100, 4);
    st = harness.sandbox.KVPV_TH300.status(false);
    assert.equal(st.centreTap.taps, 0, scenario + ' a missing boss must not start a core probe');
    assert.equal(st.centreTap.probeAttempts, 0);

    harness.sandbox.__KVPV_HARNESS_COMBAT.target = boss;
    harness.setBossDistance(40);
    const closeBefore = harness.report().moves.length;
    harness.advance(100, 12);
    st = harness.sandbox.KVPV_TH300.status(false);
    assert.equal(st.centreTap.taps, 0, scenario + ' melee range must not arm a core tap');
    assert.notEqual(st.centreTap.phase, 'in');
    const moves = harness.report().moves.slice(closeBefore);
    assert.ok(!moves.some(move => Math.abs(move.x - 40) < 0.001 && Math.abs(move.y) < 0.001),
      scenario + ' must not step onto the boss');
    assert.ok(moves.some(move => Math.abs(Math.hypot(move.x - 40, move.y) - 310) < 0.001),
      scenario + ' must recover to the 310 ring');
    assert.match(String(st.lastReason), /ring_recovery|standing_still|holding_far|casting_native_skill|move_wait/);
    assert.deepEqual(harness.report().errors, []);
  }
});

test('a changing boss identity cannot restart the centre probe in one wave', () => {
  const harness = makeHarness({ scenario: 'LINH_LUNG' });
  harness.boot();
  harness.driveFarRing();
  harness.advance(100, 20);

  const bossTarget = harness.sandbox.__KVPV_HARNESS_COMBAT.target;
  harness.sandbox.__KVPV_HARNESS_COMBAT.target = null;
  harness.advance(100, 30);
  const first = harness.sandbox.KVPV_TH300.status(false);
  assert.equal(first.centreTap.taps, 0, 'Linh Lung must not probe the core when the boss is missing');
  assert.equal(first.centreTap.probeAttempts, 0);

  // The loose far-ring gate can observe another generation while the next
  // boss is still undetected. That must not re-arm the already-spent probe.
  // Stop HitRun first so its native "boss target lost" safety log is not a
  // side effect of this synthetic generation swap.
  harness.invoke('hitrun.stop', () => harness.sandbox.KVPV_HITRUN_AUTO?.stop?.());
  harness.sandbox.__KVPV_HARNESS_COMBAT.target = bossTarget;
  harness.setBossGeneration('99123456789099', 228499);
  harness.advance(100, 3);
  harness.sandbox.__KVPV_HARNESS_COMBAT.target = null;
  harness.advance(100, 220);

  const settled = harness.sandbox.KVPV_TH300.status(false);
  assert.equal(settled.centreTap.taps, 0, 'identity flicker must not walk Linh Lung into the core');
  assert.equal(settled.centreTap.probeAttempts, 0);
  // The synthetic generation swap makes native HitRun log its expected
  // "Boss target lost" safety stop; only unexpected errors fail this test.
  const unexpected = harness.report().errors.filter(error => !/Boss target lost/.test(String(error.message)));
  assert.deepEqual(unexpected, []);
});

test('Linh Lung reacquires a new boss wave inside the same floor', () => {
  const harness = makeHarness({ scenario: 'LINH_LUNG' });
  harness.boot();
  harness.driveFarRing();
  harness.advance(100, 20);
  const initial = harness.report().selects.length;

  // Floor 139 stays the same; only the native boss generation changes.
  harness.setBossGeneration('99123456789012', 228482);
  harness.advance(100, 20);
  assert.equal(harness.report().selects.length, initial + 1,
    'a same-floor boss change must trigger one native selectTar(1,-1)');
  assert.equal(harness.report().selects.at(-1).type, 1);
  assert.equal(harness.report().selects.at(-1).mode, -1);

  harness.advance(100, 15);
  harness.setBossGeneration('99123456789013', 228483);
  harness.advance(100, 20);
  assert.equal(harness.report().selects.length, initial + 2,
    'each new boss generation gets its own bounded reselect');
  const hitrun = harness.sandbox.KVPV_HITRUN1.status(false);
  assert.equal(hitrun.running, true, 'HitRun must rebind the new wave boss');
  assert.equal(hitrun.bossId, '99123456789013');
  assert.deepEqual(harness.report().errors, []);
});

test('Thien Quan keeps casting after a second boss generation in the same wave', () => {
  const harness = makeHarness({ scenario: 'THIEN_QUAN' });
  harness.boot();
  harness.driveFarRing();
  harness.advance(100, 30);
  const before = harness.report().casts.length;
  const selectsBefore = harness.report().selects.length;
  assert.ok(before > 0, 'the first boss must be casting before the handoff');

  // A promoted boss can expose an occ that differs from the wave config's
  // first boss. The native stage proof must keep it eligible and casting.
  harness.setBossGeneration('99123456789012', 228482);
  harness.advance(100, 40);
  const after = harness.report();
  assert.ok(after.casts.length > before + 5, 'casts must resume on the second boss');
  assert.equal(after.selects.length, selectsBefore + 1, 'only one bounded native reselect');
  assert.equal(harness.sandbox.KVPV_FAR_SCOPE.eligible(harness.sandbox.__KVPV_HARNESS_COMBAT.target), true,
    'the promoted boss stays eligible on later scans');

  harness.advance(100, 20);
  const stable = harness.report();
  assert.ok(stable.casts.length > after.casts.length, 'no freeze after the handoff settles');
  assert.deepEqual(stable.errors, []);
});

test('Thien Quan keeps casting when a promoted boss keeps its id but changes occ', () => {
  const harness = makeHarness({ scenario: 'THIEN_QUAN' });
  harness.boot();
  harness.driveFarRing();
  harness.advance(100, 30);
  const before = harness.report().casts.length;
  const selectsBefore = harness.report().selects.length;
  assert.ok(before > 0, 'the first boss must be casting before the handoff');

  // The native template id can stay the same when a boss is promoted; only
  // occ advances. The generation key and eligibility must both follow occ.
  harness.setBossGeneration('9900001', 228482);
  harness.advance(100, 40);
  const after = harness.report();
  assert.ok(after.casts.length > before + 5, 'casts must resume on the same-id occ change');
  assert.equal(after.selects.length, selectsBefore + 1, 'only one bounded native reselect');
  assert.equal(harness.sandbox.KVPV_FAR_SCOPE.eligible(harness.sandbox.__KVPV_HARNESS_COMBAT.target), true,
    'the promoted boss stays eligible on later scans');
  assert.deepEqual(after.errors, []);
});

test('Linh Lung boss handoff reasserts the canonical skill package immediately', () => {
  const harness = makeHarness({ scenario: 'LINH_LUNG' });
  harness.boot();
  harness.sandbox.KVPV_SKILL_PACKAGE.configure({ autoApply: false });
  harness.driveFarRing();
  harness.advance(100, 20);
  const before = harness.sandbox.KVPV_SKILL_PACKAGE.status().lastApplyAt;
  const timeBefore = harness.sandbox.Date.now();
  const castsBefore = harness.report().casts.length;

  harness.setBossGeneration('99123456789012', 228482);
  // Well inside the package auto-apply window: any reapply here is the handoff.
  harness.advance(100, 8);
  const after = harness.sandbox.KVPV_SKILL_PACKAGE.status().lastApplyAt;
  assert.ok(after > before, 'handoff must reapply the package before the 2s auto-apply timer');
  assert.ok(after >= timeBefore && after - timeBefore <= 500,
    'reapply must come from the handoff, not the periodic timer');
  assert.ok(harness.report().casts.length > castsBefore, 'casts stay continuous across the handoff');
  assert.deepEqual(harness.report().errors, []);
});

test('far-ring target generation keys include the native boss identity', () => {
  const modes = read('esm/modules/09-modes.mjs');
  assert.ok(modes.includes("target?.property?.get?.('occ')??''"),
    'tower generation key must include the native boss occ');
  assert.ok(modes.includes("target?.property?.get?.('id')??target?.id??''"),
    'tower generation key must include the native boss id');
  assert.match(modes, /\/'\+farWatchdogRecoveries;/);
  assert.match(modes, /const casts=Math\.max\(farThCastCount,farCastAttempts\)/,
    'no-cast watchdog must count every main-actor cast lane');
  assert.doesNotMatch(modes, /KVPV_COMPANION_COMBAT/,
    'pet/companion combat must never count as a main-actor cast');
  assert.match(modes, /if\(hr\?\.running\)__callKVPV2\('Far-ring target generation change'\)/,
    'HitRun must be released before native selectTar changes the boss');
  const engine = read('esm/modules/04-engine.mjs');
  assert.ok(!engine.includes("throw Error('Target changed')"),
    'a wave boss change is a handoff, not a console.error safety stop');
  assert.match(engine, /stop\('Target generation changed; waiting for handoff'\)/);
});

test('legacy rotation status keys map directly to main-actor counters', () => {
  const modes = read('esm/modules/09-modes.mjs');
  assert.doesNotMatch(modes, /farRotationCastCount|farRotationAttached/,
    'mirrored alias locals must not drift from the main-actor counters');
  assert.match(modes, /rotationCasts:farCastAttempts,rotationAttached:lastFarCastAt>=0/);
  for (const bundle of ['KVPV_V1_FULL.js', 'KVPV_V1_ESM.js']) {
    const src = read(bundle);
    assert.match(src, /rotationCasts\s*:\s*farCastAttempts/, bundle + ' must carry the legacy key');
    assert.doesNotMatch(src, /farRotationCastCount/, bundle + ' must not carry the old local');
  }
});

test('far-ring goal has one resolver with no dead scope alias', () => {
  for (const file of ['09-modes.mjs', '50-companion-combat.mjs', '09-range-keeper310.mjs', '04-engine.mjs']) {
    const src = read('esm/modules/' + file);
    assert.doesNotMatch(src, /KVPV_FAR_SCOPE\?\.goalFor|__getKVPV2\(\)\?\.goalFor/,
      file + ' must not fall back to the undefined scope goal');
  }
  const scope = read('esm/modules/00-far-scope.mjs');
  assert.match(scope, /function goalFor\(\)/);
  assert.doesNotMatch(scope, /status\(kind\)/);
});

test('blocked far-ring handoff retries quickly instead of waiting the full 3s', () => {
  const modes = read('esm/modules/09-modes.mjs');
  assert.match(modes, /const wait=lastFarRecoveryBlocked\?600:3000/);
  assert.match(modes, /lastFarRecoveryBlocked=!active/);
  assert.match(modes, /lastFarRecoveryBlocked=true;return false/);
});

test('force-all ordering no longer blocks the V9 installer on later event modules', () => {
  const engine = read('esm/modules/04-engine.mjs');
  assert.ok(!engine.includes("missingV9.push('events24')"), 'EVENTS24 is installed after this module');
  assert.ok(!engine.includes("missingV9.push('events25')"), 'EVENTS25 is installed after this module');
  assert.match(engine, /event25:E25\?\.status\?\./);
  assert.match(engine, /event24Reward:E24\?\.worldRewardStatus\?\./);
  assert.match(engine, /E13\?\.stop\?\./);
  assert.match(engine, /E13\?\.start\?\./);
});

test('a done TQ ring blocks another dungeon until combat resumes', () => {
  const harness = makeHarness({ scenario: 'THIEN_QUAN', sceneRpc: true });
  harness.boot();
  const guard = harness.sandbox.KVPV_SCENE_ENTRY_GUARD;
  const rpc = harness.sandbox._Ba._sst._Cht.inst;
  const scope = harness.sandbox.KVPV_FAR_SCOPE.status();

  assert.equal(guard.status().installed, true);
  assert.equal(scope.kind, 'THIEN_QUAN');
  assert.equal(scope.inside, true);

  // Boot auto-arms TQ. Simulate the settled/waiting window after a clear.
  harness.invoke('mode.stop', () => harness.sandbox.KVPV_MODE.stop('test_setup'));

  // Mode is now OFF: the run is finished/waiting, so other dungeons are held.
  assert.equal(rpc.rqEtScene(7401, 5), false);
  assert.equal(guard.status().lastReason, 'far_ring_done_waiting');
  assert.equal(guard.status().denied, 1);
  assert.equal(rpc.rqEtScene(scope.current, scope.floor), true, 'same dungeon floor changes stay legal');
  assert.equal(rpc.rqEtScene(0), true, 'an explicit exit stays legal');
  assert.equal(guard.exit('far_cast_frozen').ok, true,
    'the guarded exit helper must use the same allowed scene request');

  // Once the player controller resumes, map commands are no longer rejected.
  const start = harness.invoke('mode.start', () => harness.sandbox.KVPV_MODE.start('BOSS_TH300_SCAN'));
  assert.equal(start.ok, true);
  assert.equal(guard.status().locked, false);
  assert.equal(rpc.rqEtScene(7401, 5), true);
  assert.deepEqual(harness.report().errors, []);
});

test('inside a dungeon a settled cooldown holds other dungeon maps', () => {
  const harness = makeHarness({ sceneRpc: true, inMission: true });
  harness.boot();
  const rpc = harness.sandbox._Ba._sst._Cht.inst;
  const guard = harness.sandbox.KVPV_SCENE_ENTRY_GUARD;

  assert.equal(rpc.rqEtScene(7401, 1), true, 'no blanket rejection outside TQ/LL/PV');
  assert.equal(guard.status().locked, false);

  guard.lock('infinite_cycle_cooldown', { until: Date.now() + 60000 });
  assert.equal(rpc.rqEtScene(7401, 1), false, 'a finished task may lock the map during its cooldown');
  assert.equal(guard.status().lastReason, 'infinite_cycle_cooldown');

  guard.unlock('infinite_cycle_cooldown');
  assert.equal(rpc.rqEtScene(7401, 1), true);
  assert.deepEqual(harness.report().errors, []);
});

test('any event cooldown status holds the map until that event reports ready', () => {
  const harness = makeHarness({ sceneRpc: true, inMission: true });
  harness.boot();
  const rpc = harness.sandbox._Ba._sst._Cht.inst;
  const guard = harness.sandbox.KVPV_SCENE_ENTRY_GUARD;
  const until = Date.now() + 60000;

  guard.sync('event_cooldown', { reason: 'event_cooldown', cooldownUntil: until });
  assert.equal(rpc.rqEtScene(7401, 1), false, 'a done event holds other dungeons');
  assert.equal(guard.status().holds.some(hold => hold.owner === 'event_cooldown'), true);
  assert.equal(rpc.rqEtScene(0), true, 'exiting the settled event is still allowed');

  guard.sync('event_cooldown', { reason: 'event_ready', cooldownUntil: 0 });
  assert.equal(guard.status().holds.some(hold => hold.owner === 'event_cooldown'), false);
  assert.equal(rpc.rqEtScene(7401, 1), true, 'the hold frees as soon as the event is ready');
  assert.deepEqual(harness.report().errors, []);
});

test('several settled events hold together and release independently', () => {
  const harness = makeHarness({ sceneRpc: true, inMission: true });
  harness.boot();
  const rpc = harness.sandbox._Ba._sst._Cht.inst;
  const guard = harness.sandbox.KVPV_SCENE_ENTRY_GUARD;
  const until = Date.now() + 60000;

  guard.lock('beast_island_cooldown', { owner: 'beast_island', until });
  guard.sync('peak_completion', { reason: 'three_bosses_dead_waiting_cooldown', nextRetryAt: until });
  assert.ok(guard.status().holds.some(hold => hold.owner === 'beast_island'));
  assert.ok(guard.status().holds.some(hold => hold.owner === 'peak_completion'));
  assert.equal(rpc.rqEtScene(7401, 1), false);

  guard.unlock('beast_island');
  assert.equal(rpc.rqEtScene(7401, 1), false, 'another event still holds the map');
  guard.sync('peak_completion', { reason: 'idle' });
  assert.equal(rpc.rqEtScene(7401, 1), true);
  assert.deepEqual(harness.report().errors, []);
});

test('registered event APIs are checked automatically for cooldown holds', () => {
  const harness = makeHarness({ sceneRpc: true, inMission: true });
  harness.boot();
  const rpc = harness.sandbox._Ba._sst._Cht.inst;
  const guard = harness.sandbox.KVPV_SCENE_ENTRY_GUARD;
  const until = Date.now() + 60000;
  harness.sandbox.KVPV_TEST_EVENT = {
    status: () => ({ reason: 'festival_cooldown', nextEntryAt: until })
  };

  guard.registerSource('KVPV_TEST_EVENT');
  assert.equal(rpc.rqEtScene(7401, 1), false, 'auto-detected event cooldown holds the map');
  assert.ok(guard.status().holds.some(hold => hold.owner === 'source:KVPV_TEST_EVENT'));

  harness.sandbox.KVPV_TEST_EVENT.status = () => ({ reason: 'idle', nextEntryAt: 0 });
  assert.equal(rpc.rqEtScene(7401, 1), true, 'auto hold clears when the event is ready');
  assert.deepEqual(harness.report().errors, []);
});

test('a common map ignores settled holds so manual boss entry stays possible', () => {
  const harness = makeHarness({ sceneRpc: true });
  harness.boot();
  const rpc = harness.sandbox._Ba._sst._Cht.inst;
  const guard = harness.sandbox.KVPV_SCENE_ENTRY_GUARD;

  assert.equal(harness.sandbox._Ba._$a.SceneUtil.isCommonScene, true);
  guard.lock('infinite_cycle_cooldown', { owner: 'infinite_cycle_cooldown', until: Date.now() + 60000 });
  assert.equal(guard.status().locked, true, 'the owning event keeps its own cooldown hold');
  assert.equal(rpc.rqEtScene(2616, 1), true, 'Yêu Vương entry from a common map is allowed');
  assert.equal(guard.status().lastReason, '', 'no denial is recorded on a common map');
  assert.deepEqual(harness.report().errors, []);
});

test('canonical modules keep no unused imports', () => {
  const dir = path.join(root, 'esm', 'modules');
  const importRe = /\bimport\s*\{([\s\S]*?)\}\s*from\s*(['"])([^'"]+)\2\s*;/g;
  for (const file of fs.readdirSync(dir).filter(name => name.endsWith('.mjs'))) {
    const src = fs.readFileSync(path.join(dir, file), 'utf8');
    const body = src.replace(importRe, '');
    for (const match of src.matchAll(importRe)) {
      for (const raw of match[1].split(',')) {
        const spec = raw.trim();
        if (!spec) continue;
        const alias = spec.split(/\s+as\s+/).pop().trim();
        assert.match(body, new RegExp('\\b' + alias.replace(/[$]/g, '\\$') + '\\b'),
          file + ': unused import ' + spec);
      }
    }
  }
});
