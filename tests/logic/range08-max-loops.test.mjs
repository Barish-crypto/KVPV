import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('no spread-max allocations', () => {
  assert.doesNotMatch(src, /Math\.max\(\.\.\./);
  assert.match(src, /let latest=-Infinity;for\(const x of pending\)/);
});
