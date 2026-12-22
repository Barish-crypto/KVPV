import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('occ range cached bounded', () => {
  assert.match(src, /if\(hasIn\(occRangeCache,id\)\)return getFrom\(occRangeCache,id\);/);
  assert.match(src, /boundMap\(occRangeCache,64\)/);
});
