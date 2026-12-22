import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('isInt helper', () => {
  assert.equal((src.match(/isInt\(/g) || []).length, 10);
});
