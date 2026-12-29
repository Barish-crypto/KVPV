/* Continuous far-ring distance keeping (Abigail 2026-12-16): Thien Quan,
 * Linh Lung and Phu Van stand at exactly 305 only. Cast acceptance may be
 * wider while correcting, but every movement waypoint/settle condition is
 * the single 305 point, never 309/310 or a band. Keeper correction
 * tolerance widened to 25 by c747e5026 (TQ move once): goal stays 305,
 * keeper only re-moves when |d-305|>25. Abigail 2026-12-26 move-once latch:
 * arrive within 10, stand cast, re-move only <280 or >320 / target-map change. */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = p => readFileSync(path.join(ROOT, p), 'utf8');
const pacing = read('esm/modules/00-skill-pacing.mjs');
const keeper = read('esm/modules/09-range-keeper310.mjs');
const range = read('esm/modules/08-range-evidence.mjs');
const scope = read('esm/modules/00-far-scope.mjs');
const modes = read('esm/modules/09-modes.mjs');
const combat = read('esm/modules/09-combat-engine.mjs');
const basicOutside = read('esm/modules/12-basic-outside.mjs');

test('single source is exactly 310 for all three far rings', () => {
  assert.match(scope, /const FAR_STANDOFF_GOAL=310,FAR_STANDOFF_MIN=310,FAR_STANDOFF_MAX=310;/);
  assert.match(scope, /const FAR_SETTLE_EPSILON=0\.5;/);
  assert.doesNotMatch(scope, /FAR_STANDOFF_GOAL-5/);
  assert.match(scope, /Far standoff is fixed at 310/);
  assert.match(range, /const FAR_RING_GOAL=310,FAR_RING_MIN=310,FAR_RING_MAX=310;/);
  assert.doesNotMatch(range, /const tower=.*\?5:0/);
  assert.doesNotMatch(range, /const lo=CFG\.min\+4/);
  assert.match(range, /farRingGoal=.*farStandoffOff\(\)\?FAR_MELEE_GOAL:farGoalForCurrent\(\)/);
});

test('orbit standstill falls through to hard standoff when off goal', () => {
  assert.match(pacing, /const FAR_RING_GOAL=310;/);
  assert.match(pacing, /const offBand=farOffGoal\(distance,far,ctx\.key\);/);
  assert.doesNotMatch(pacing, /FAR_RING_SLACK/);
  assert.match(pacing, /if\(!offBand\|\|maCenterTap\(\)\)/);
  // standoff waypoint arms recovery window so guards whitelist it
  assert.match(pacing, /maBeginRingRecovery\(\);\s*\n\s*if\(!maMove\(ctx,bx,by\)\)/);
  // standstill never orbits after standoff
  assert.match(pacing, /Standstill scopes never orbit/);
});

test('keeper corrects both sides of 310 outside 25 tolerance (TQ move once)', () => {
  assert.match(keeper, /farDistance:310,farTolerance:25,latchSettle:10,latchIn:25,latchOut:15,pollMs:1000,minMoveMs:3000/);
  assert.match(keeper, /function ringLatched\(target,d,hold\)/);
  assert.match(keeper, /d<hold-C\.latchIn\|\|d>hold\+C\.latchOut/);
  assert.match(keeper, /ring_latched_cast/);
  assert.doesNotMatch(keeper, /d<hold-5|d<hold-2|d>hold\+5/);
  assert.match(keeper, /ringRecoveryFixAt\|\|0\)>3000/);
  assert.match(keeper, /too_close_waiting_recovery/);
  assert.match(keeper, /too_far_waiting_recovery/);
  // Recovery guard whitelists only the exact 310-radius waypoint.
  assert.match(keeper, /absNum\(dWay-recGoal\)<=0\.001/);
  assert.doesNotMatch(keeper, /dWay>=recGoal-5/);
});

test('08 recovery issues waypoint on first off-band tick, no dead nudge', () => {
  assert.match(range, /const firstRecovery=ST\.ringRecoveryAt==null;/);
  assert.match(range, /if\(!stalled&&!firstRecovery\)\{setReason\('ring_recovery_in_progress'\);recoverCast\(\);return;\}/);
  assert.match(range, /if\(firstRecovery\)\{\s*\/\/ Stop any inward native path before issuing outward below\.\s*ST\.ownMove=true;try\{r\.m\.stop\?\.\(\);\}finally\{ST\.ownMove=false;\}\s*ST\.lastMove=-Infinity;\s*\}/);
  assert.match(range, /reason:'ring_recovery_to_goal',result:'moveTo'/);
  assert.match(range, /setReason\('ring_recovery_to_goal'\);/);
  assert.match(range, /moveAttack\(\)\?\.beginRingRecovery\?\.\('08-range-evidence'\);/);
  assert.doesNotMatch(range, /radial_inward_nudge/);
});

test('armed recovery window cannot circular-wait the orbit forever', () => {
  // Abigail live 2026-12-16: module ON, actor stood still close to boss.
  // 08 re-arms the window every tick while gated; orbit must fall through
  // to hard standoff after a bounded grace instead of skipping forever.
  assert.match(pacing, /ringWaitSince/);
  assert.match(pacing, /now-orbit\.ringWaitSince<700/);
  assert.match(pacing, /ringWaitRecoveries = Math\.min\(orbit\.ringWaitRecoveries \+ 1, 1e9\)/);
  assert.doesNotMatch(pacing, /if\(maRingRecovery\(\)\)return maSkip\('still_scope','ring_recovery'\);/);
});

test('keeper self-moves radially when off 305 and nobody else did', () => {
  assert.match(keeper, /if\(ringLatched\(target,d,hold\)\)\{S\.offBandSince=0;S\.reason='ring_latched_cast';return false;\}/);
  assert.match(keeper, /if\(centreTapActive&&offBandAge<5000\)return false;/);
  assert.match(keeper, /if\(offBandAge<700\|\|nowMs\(\)-numOf\(S\.lastMoveAt\|\|0\)<C\.minMoveMs\)return false;/);
  assert.match(keeper, /ring_self_recovery_too_close/);
  assert.match(keeper, /why:'ring_self_recovery'/);
});

test('keeper never kills an in-flight centre tap', () => {
  assert.match(keeper, /centre_tap_owner/);
});

test('no WSAD movement binding anywhere; far ring is autonomous', () => {
  // Abigail 2026-12-16: tắt luôn gán phím WSAD. Manual keyboard steering is
  // gone from 08, the keeper guard and the top-page key bridge; skill keys
  // (1-5/Q) stay, and ring recovery never depended on a held key.
  const live = read('live/core.cjs');
  for (const src of [range, keeper, live]) {
    assert.doesNotMatch(src, /'Key[WASD]'/);
    assert.doesNotMatch(src, /MOVE_KEYS|manualMoveStep|moveKeyHandler/);
  }
  assert.doesNotMatch(keeper, /__KVPV_MANUAL_MOVE_ACTIVE/);
  assert.match(range, /HOTKEY_MAP=freezeObj\(\{Digit1:8001/);
  assert.match(live, /const codes=\['Digit1','Digit2','Digit3','Digit4','Digit5','KeyQ'\]/);
  // autonomous far-ring paths untouched
  assert.match(keeper, /ring_self_recovery_too_close/);
  assert.match(range, /beginRingRecovery/);
});

test('08 cast band never settles movement off 310', () => {
  // Exact goal is valid (old outside() rejected d=CFG.min when min=max=310).
  assert.match(range, /function outside\(d\)\{return isFiniteNum\(d\)&&d>=CFG\.min-TQ_GOAL_EPSILON/);
  assert.match(range, /if\(goal<CFG\.min\)/);
  assert.doesNotMatch(range, /if\(goal<=CFG\.min\)/);
  // atPosition only handles the non-standstill arrival; tqStandStill owns the
  // ring and casts from the cast band while movement stays at the exact goal.
  assert.match(range, /if\(atPosition\(r\)\)\{[\s\S]*?resetRingRecovery\(\);[\s\S]*?setReason\('holding_far'\);fastCast\(r\);return;/);
  assert.match(range, /if\(tqStandStill\(\)\)\{[\s\S]*?if\(castBand\)\{[\s\S]*?setReason\('standing_latched_cast'\);/);
  assert.doesNotMatch(range, /radial_inward_nudge/);
  // Centre-tap exit and watchdog recovery complete at settle, not cast band.
  assert.match(range, /const inBand=atFarGoal\(d,goal\);/);
  assert.match(range, /if\(atFarGoal\(d,goal\)\|\|nowMs\(\)-ct\.at>=CENTRE_TAP_OUT_MS\)/);
  // Stall recovery may change angle, never waypoint radius, on far rings.
  assert.match(range, /waypointRadius=farRingBoss\(\)&&!farStandoffOff\(\)\?goal:goal\+ST\.positionOffset/);
});

test('entry guard, combat gate and basic-outside use scoped 310', () => {
  assert.match(modes, /farKindOf=sc=>strRaw\(sc\?\.effectiveKind\?\?sc\?\.kind\?\?\x27\x27\)/);
  assert.match(modes, /farGoal\(kind,310\)/);
  assert.match(modes, /const onBand=absNum\(dNow-goal\)<=0\.5;/);
  assert.match(combat, /const ringGoal=310,ringTolerance=5/);
  assert.match(combat, /waiting_distance_305/);
  assert.doesNotMatch(combat, /waiting_distance_310/);
  assert.match(basicOutside, /goalFor\?\.\(farKind\)/);
  assert.match(basicOutside, /const settle=farRing&&W\.__KVPV_FAR_STANDOFF_OFF!==true\?0\.5:5;/);
});
