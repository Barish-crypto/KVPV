import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-range-keeper310.mjs', import.meta.url), 'utf8');
test('keeper moveOwning/moveOrbit helper', () => {
  assert.equal((src.match(/moveOwning\(/g) || []).length, 1);
  assert.equal((src.match(/moveOrbit\(/g) || []).length, 1);
});
