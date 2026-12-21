import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
// Remaining report() JSON round-trips replaced (snapshot helper kept).
test('report tables shallow-copied', () => {
  assert.doesNotMatch(src, /JSON\.parse\(JSON\.stringify\(ST\.foreignById\)\)/);
  assert.doesNotMatch(src, /JSON\.parse\(JSON\.stringify\(burst\.lastPass\)\)/);
  assert.match(src, /zeroDamage:\{byId:copyObj\(ST\.zeroById\)/);
});
