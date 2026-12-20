import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-boss-unified.mjs', import.meta.url), 'utf8');
// Boss-unified tick had no catch: uncaught throw every 250ms.
test('boss-unified tick error backoff', () => {
  assert.match(src, /try\{ tickInner\(\); \}/);
  assert.match(src, /S\.errorRetryAt=Date\.now\(\)\+Math\.min\(30000,1000\*2\*\*Math\.min\(S\.errorStreak-1,5\)\);/);
});
