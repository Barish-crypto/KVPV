import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('jitter single loop no spread-map', () => {
  assert.match(src, /if\(cycle!==null\)for\(const x of a\)/);
  assert.doesNotMatch(src, /Math\.max\(\.\.\.a\.map/);
});
