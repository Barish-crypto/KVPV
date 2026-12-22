import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('floorNum ceilNum helpers', () => {
  assert.equal((src.match(/floorNum\(/g) || []).length, 3);
  assert.equal((src.match(/ceilNum\(/g) || []).length, 3);
});
