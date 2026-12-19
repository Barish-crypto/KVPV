import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
// Baseline: a persistent foreign hook must self-recover by rebinding
// through the hook chain, not demand a manual refresh forever.
test('bind rebinds after escalating grace instead of refresh demand', () => {
  assert.doesNotMatch(src, /refresh before resuming/);
  assert.match(src, /const grace=Math\.min\(30000,2000\*2\*\*Math\.min\(Number\(ST\.hookRebinds\)\|\|0,4\)\);/);
  assert.match(src, /ST\.hookRebinds=\(Number\(ST\.hookRebinds\)\|\|0\)\+1;/);
  const grace = r => Math.min(30000, 2000 * 2 ** Math.min(r, 4));
  assert.deepEqual([0, 1, 2, 3, 4, 9].map(grace), [2000, 4000, 8000, 16000, 30000, 30000]);
});
