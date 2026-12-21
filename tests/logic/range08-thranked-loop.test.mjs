import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('thRanked loop', () => {
  assert.match(src, /ST\.thColdTail=0;const thRanked=\[\];let hasPreferred=false;/);
  assert.doesNotMatch(src, /ucbRank\.map\(r=>r\.id\)/);
});
