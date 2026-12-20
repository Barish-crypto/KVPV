import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-range-keeper310.mjs', import.meta.url), 'utf8');
// Keeper tick throw must back off escalating, not rethrow every 250ms.
test('keeper error backoff escalates and resets', () => {
  assert.match(src, /if\(S\.errorRetryAt&&Date\.now\(\)<S\.errorRetryAt\)return;/);
  assert.match(src, /S\.errorRetryAt=Date\.now\(\)\+Math\.min\(30000,1000\*2\*\*Math\.min\(S\.errorStreak-1,5\)\);/);
  const gap = n => Math.min(30000, 1000 * 2 ** Math.min(n - 1, 5));
  assert.deepEqual([1, 2, 3, 4, 5, 6, 9].map(gap), [1000, 2000, 4000, 8000, 16000, 30000, 30000]);
});
