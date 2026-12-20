import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
// autoTick 10ms had no catch.
test('autoTick error backoff', () => {
  assert.match(src, /try\{ autoTickInner\(\); \}/);
  assert.match(src, /autoState\.errorRetryAt=Date\.now\(\)\+Math\.min\(30000,1000\*2\*\*Math\.min\(autoState\.errorStreak-1,5\)\);/);
});
