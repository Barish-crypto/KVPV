import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-range-keeper310.mjs', import.meta.url), 'utf8');
// Baseline: no stuck state may wait for a human. On ordinary maps d<1
// (boss on top of the actor) returned 'overlapping_positions' every tick:
// native range invalid at d~0, so no cast and no move, forever.
test('keeper310 escapes overlapping positions instead of waiting', () => {
  assert.doesNotMatch(src, /reason='overlapping_positions';return/);
  assert.match(src, /if\(d>1e-6\)\{ux=\(a\.x-b\.x\)\/d;uy=\(a\.y-b\.y\)\/d;\}/);
  assert.match(src, /else\{const fb=\[\[1,0\],\[0,1\],\[-1,0\],\[0,-1\]\]/);
});
