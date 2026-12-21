import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('cloak len no Object.keys values', () => {
  assert.doesNotMatch(src, /Object\.keys\(list\)\.length/);
  assert.doesNotMatch(src, /Object\.values\(list\?\?/);
});
