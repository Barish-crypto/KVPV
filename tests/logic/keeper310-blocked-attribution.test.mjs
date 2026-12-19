import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-range-keeper310.mjs', import.meta.url), 'utf8');
// Feature: read-only waypoint-blocked attribution in keeper status.
test('keeper status attributes blocked waypoints by reason', () => {
  for (const r of ['ring_recovery_waypoint_only', 'stand_still_scope', 'blocked_native_approach_for_close_skill']) {
    assert.match(src, new RegExp(`noteBlocked\\('${r}'\\);return;`));
  }
  assert.match(src, /blockedByReason:\{\.\.\.blockedByReason\}/);
  assert.doesNotMatch(src, /blockedApproaches\+\+;S\.reason=/);
});
