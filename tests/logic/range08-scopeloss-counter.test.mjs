import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('scopeLoss cap counter', () => {
  assert.match(src, /else if\(\(ST\.scopeLossCount\?\?0\)<8\)/);
  assert.doesNotMatch(src, /Object\.keys\(hist\)\.length<8/);
});
