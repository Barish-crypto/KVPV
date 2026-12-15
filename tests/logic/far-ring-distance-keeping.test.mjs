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
