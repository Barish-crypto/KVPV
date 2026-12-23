import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-range-keeper310.mjs', import.meta.url), 'utf8');
test('keeper centreTap helper', () => {
  assert.equal((src.match(/centreTap\(/g) || []).length, 3);
});
