import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-tq-ma-than.mjs', import.meta.url), 'utf8');
test('mathan isFn helper', () => {
  assert.equal((src.match(/isFn\(/g) || []).length, 2);
});
