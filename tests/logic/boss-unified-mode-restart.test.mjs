import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-boss-unified.mjs', import.meta.url), 'utf8');
// Baseline: owned native mode dying must self-restart with backoff,
// never waiting_native_mode forever; unowned mode is never restarted.
test('boss-unified restarts owned mode with escalating gap', () => {
  assert.match(src, /if\(S\.modeOwned&&now-S\.lastRestartAt>=gap\)/);
  assert.match(src, /const now=Date\.now\(\),gap=Math\.min\(60000,5000\*2\*\*Math\.min\(S\.modeRestarts,4\)\);/);
  const gap = r => Math.min(60000, 5000 * 2 ** Math.min(r, 4));
  assert.deepEqual([0, 1, 2, 3, 4, 9].map(gap), [5000, 10000, 20000, 40000, 60000, 60000]);
});
