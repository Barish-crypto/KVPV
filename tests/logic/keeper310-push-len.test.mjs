import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-range-keeper310.mjs', import.meta.url), 'utf8');
test('keeper pushTo lenOf helpers', () => {
  assert.equal((src.match(/pushTo\(/g) || []).length, 3);
  assert.equal((src.match(/lenOf\(/g) || []).length, 1);
});
