import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('fixed1 fixed2 helpers', () => {
  assert.ok((src.match(/fixed2\(/g) || []).length >= 11);
  assert.equal((src.match(/fixed1\(/g) || []).length, 3);
});
