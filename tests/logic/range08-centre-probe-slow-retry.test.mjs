import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
// Baseline: probe budget spent must not park the actor at the ring forever;
// retry slowly (30s -> 60s cap), wave-scoped, no fast shuttle.
test('centre probe escalates to slow retry after fast budget', () => {
  assert.doesNotMatch(src, /if\(ct\.probeAttempts>=CENTRE_PROBE_MAX\)return false;/);
  assert.match(src, /Math\.min\(60000,30000\*2\*\*\(ct\.probeAttempts-CENTRE_PROBE_MAX\)\)/);
  // cadence math: attempts 3,4,5,9 -> 30s,60s,60s,60s
  const cd = a => a < 3 ? 8000 : Math.min(60000, 30000 * 2 ** (a - 3));
  assert.deepEqual([0, 2, 3, 4, 5, 9].map(cd), [8000, 8000, 30000, 60000, 60000, 60000]);
});
