/* Continuous far-ring distance keeping (Abigail live 2026-12-15): Thien Quan
 * actor drifted inside boss range during the fight, not only pre-cast.
 * Client native auto chases target centre when isValidRange() is false, so
 * every layer must react continuously, not once per boss. */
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

test('orbit standstill falls through to hard standoff when off band', () => {
  assert.match(pacing, /const offBand=far&&\(distance<farMin\(\)-FAR_RING_SLACK/);
  assert.match(pacing, /if\(!offBand\|\|maCenterTap\(\)\)/);
  // standoff waypoint arms recovery window so guards whitelist it
  assert.match(pacing, /maBeginRingRecovery\(\);\s*\n\s*ctx\.mover\.moveTo\(bx,by\)/);
  // standstill never orbits after standoff
  assert.match(pacing, /Standstill scopes never orbit/);
});

test('keeper has no 270..304 dead zone and re-arms within 1.5s', () => {
  assert.match(keeper, /if\(d<hold-5\)\{/);
  assert.doesNotMatch(keeper, /d<hold-40/);
  assert.match(keeper, /ringRecoveryFixAt\|\|0\)>1500/);
  assert.match(keeper, /too_close_waiting_recovery/);
});

test('08 recovery issues waypoint on first off-band tick, nudge armed', () => {
  assert.match(range, /const firstRecovery=ST\.ringRecoveryAt==null;/);
  assert.match(range, /if\(!stalled&&!firstRecovery\)/);
  assert.match(range, /const nudge=goal-d>2&&Date\.now\(\)-ST\.lastMove>=1500;/);
  assert.match(range, /beginRingRecovery\?\.\(\);\s*\n\s*ST\.ownMove=true;\s*\n\s*try\{r\.m\.stop\?\.\(\);r\.m\.moveTo\(x,y\)/);
});

test('armed recovery window cannot circular-wait the orbit forever', () => {
  // Abigail live 2026-12-16: module ON, actor stood still close to boss.
  // 08 re-arms the window every tick while gated; orbit must fall through
  // to hard standoff after a bounded grace instead of skipping forever.
  assert.match(pacing, /ringWaitSince/);
  assert.match(pacing, /now-orbit\.ringWaitSince<700/);
  assert.match(pacing, /ringWaitRecoveries\+\+/);
  assert.doesNotMatch(pacing, /if\(maRingRecovery\(\)\)return maSkip\('still_scope','ring_recovery'\);/);
});

test('keeper self-moves radially when off ring and nobody else did', () => {
  assert.match(keeper, /offBand=!centreTapActive&&\(d<hold-2\|\|d>hold\+5\)/);
  assert.match(keeper, /Date\.now\(\)-S\.offBandSince<1200/);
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
  assert.match(range, /HOTKEY_MAP=Object\.freeze\(\{Digit1:8001/);
  assert.match(live, /const codes=\['Digit1','Digit2','Digit3','Digit4','Digit5','KeyQ'\]/);
  // autonomous far-ring paths untouched
  assert.match(keeper, /ring_self_recovery_too_close/);
  assert.match(range, /beginRingRecovery/);
});
