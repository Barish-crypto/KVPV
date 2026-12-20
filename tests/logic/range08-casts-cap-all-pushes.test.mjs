import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
// Every ST.casts.push site must cap the ring at 250 (mixed-basic missed).
test('all casts pushes capped', () => {
  assert.equal((src.match(/ST\.casts\.push\(/g) || []).length, 3);
  assert.equal((src.match(/if\(ST\.casts\.length>250\)ST\.casts\.splice\(0,ST\.casts\.length-250\);/g) || []).length, 3);
});
