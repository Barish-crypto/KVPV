import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-modes.mjs', import.meta.url), 'utf8');
test('alive any-check no Object.keys', () => {
  assert.match(src, /else if\(monsters\)\{for\(const k in monsters\)\{alive=1;break;\}\}/);
  assert.doesNotMatch(src, /Object\.keys\(monsters\)\.length/);
});
