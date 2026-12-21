import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('byId cap counters no Object.keys per hit', () => {
  assert.match(src, /else if\(ST\.foreignByIdCount<64\)/);
  assert.match(src, /else if\(ST\.zeroByIdCount<64\)/);
  assert.doesNotMatch(src, /Object\.keys\(ST\.(foreignById|zeroById)\)\.length<64/);
});
