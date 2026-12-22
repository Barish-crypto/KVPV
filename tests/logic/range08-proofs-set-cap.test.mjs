import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
// proofs serial Set per key was unbounded (only Map keys bounded).
test('proofs set capped', () => {
  assert.match(src, /while\(sizeOf\(set\)>maxNum\(16,CFG\.minCastConfirmations\*4\)\)set\.delete\(set\.values\(\)\.next\(\)\.value\);/);
});
