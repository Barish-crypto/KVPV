import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-modes.mjs', import.meta.url), 'utf8');
test('modes store helpers', () => {
  assert.equal((src.match(/storeSet\(/g) || []).length, 1);
  assert.equal((src.match(/storeGet\(/g) || []).length, 1);
});
