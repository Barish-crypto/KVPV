import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
// Abigail live 2026-12-21: Thien Quan actor moved back/forth continuously
// without targeting the boss. Three shuttle owners: keeper reacquire picked
// the nearest wave mob, keeper resyncWalk cycled core<->ring, and 08's
// centre probe/precast tap re-armed on target identity flicker.
const keeper = fs.readFileSync(new URL('../../esm/modules/09-range-keeper310.mjs', import.meta.url), 'utf8');
const ev = fs.readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('keeper reacquire only selects an eligible boss', () => {
  assert.match(keeper, /if\(boss&&!targetEligible\(scope,boss\)\)boss=null;/);
  assert.match(keeper, /pick\(alive\.filter\(r=>targetEligible\(scope,r\)\)\)/);
  assert.doesNotMatch(keeper, /boss=pick\(byOcc\)\|\|pick\(alive\);/);
});
test('keeper holds position with no boss target instead of resync shuttle', () => {
  assert.match(keeper, /waiting_boss_hold_position/);
  assert.doesNotMatch(keeper, /resyncWalk\(mover,role,Date\.now\(\)\)\)return/);
});
test('08 probe is slow and precast tap is wave-scoped', () => {
  assert.match(ev, /CENTRE_PROBE_COOLDOWN_MS=60000/);
  assert.doesNotMatch(ev, /centreWaveKey\(scope\)\+'\/'\+String\(bossKey/);
});
