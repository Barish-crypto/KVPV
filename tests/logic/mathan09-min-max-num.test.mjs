import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-tq-ma-than.mjs', import.meta.url), 'utf8');
test('mathan minNum maxNum helpers', () => {
  assert.equal((src.match(/minNum\(/g) || []).length, 1);
  assert.equal((src.match(/maxNum\(/g) || []).length, 2);
});
