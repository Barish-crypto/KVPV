import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
// 08 tick throw at scan cadence must back off escalating.
test('08 tick error backoff', () => {
  assert.match(src, /if\(ST\.errorRetryAt&&Date\.now\(\)<ST\.errorRetryAt\)return;/);
  assert.match(src, /ST\.errorRetryAt=Date\.now\(\)\+Math\.min\(30000,1000\*2\*\*Math\.min\(ST\.errorStreak-1,5\)\);/);
});
