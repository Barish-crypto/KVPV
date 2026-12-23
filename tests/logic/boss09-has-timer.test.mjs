import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-boss-unified.mjs', import.meta.url), 'utf8');
test('boss hasTimer helper', () => {
  assert.equal((src.match(/hasTimer\(/g) || []).length, 1);
});
