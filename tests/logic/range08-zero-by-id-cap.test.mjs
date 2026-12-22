import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
// zeroById keyed by foreign marker id, reset only on actor change.
test('zeroById capped at 64 ids', () => {
  assert.match(src, /else if\(ST\.zeroByIdCount<64\)\{ST\.zeroById\[zeroId\]=1;bump\('zeroByIdCount'\);\}/);
});
