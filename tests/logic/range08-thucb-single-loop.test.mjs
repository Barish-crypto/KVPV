import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('thUcbRank single loop aggregates', () => {
  assert.match(src, /let landedCount=0,unitSum=0,hits=0,attempts=0,total=0;/);
  assert.doesNotMatch(src, /const landed=rows\.filter/);
});
