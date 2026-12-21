import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('dps loops', () => {
  assert.match(src, /const groupRows=\[\];for\(const group in p\.current\.groups\)/);
  assert.doesNotMatch(src, /Object\.entries\(p\.current\.groups\)/);
});
