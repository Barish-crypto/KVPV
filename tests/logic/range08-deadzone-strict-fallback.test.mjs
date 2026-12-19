import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
// Non-ring dead zone: backoff only d<goal/2, chase only d>goal+5, mover
// idle in between waited for a native chase nobody requested (127s freeze
// at d=goal). canMove already implies idle, so cover every distance.
test('08 non-ring branch issues goal waypoint at every distance', () => {
  assert.doesNotMatch(src, /else if\(canMove&&d>goal\+5\)/);
  assert.match(src, /trutien_deadzone_to_goal/);
  assert.match(src, /if\(canMove\)\{\s*\n\s*let ux=\(a\.x-b\.x\)\/\(d>1e-6\?d:1\)/);
});
// STRICT with verified distance under CFG.min returned
// goal_inside_boss_range forever; watchdog fallback only knew
// waiting_verified_skill.
test('08 STRICT fallback also covers goal_inside_boss_range', () => {
  assert.match(src, /ST\.mode==='STRICT'&&\(ST\.lastReason==='waiting_verified_skill'\|\|ST\.lastReason==='goal_inside_boss_range'\)/);
});
