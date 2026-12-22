import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-modes.mjs', import.meta.url), 'utf8');
test('modes absNum hypotNum helpers', () => {
  assert.equal((src.match(/absNum\(/g) || []).length, 4);
  assert.equal((src.match(/hypotNum\(/g) || []).length, 5);
});
