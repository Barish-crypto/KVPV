import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('near zeroVec absNum', () => {
  assert.match(src, /function near\(a,b,eps\)\{return absNum/);
  assert.match(src, /function zeroVec\(x,y\)\{return !\(absNum/);
});
