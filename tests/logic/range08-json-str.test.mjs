import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('jsonStr jsonParse helpers', () => {
  assert.equal((src.match(/jsonStr\(/g) || []).length, 3);
  assert.equal((src.match(/jsonParse\(/g) || []).length, 2);
});
