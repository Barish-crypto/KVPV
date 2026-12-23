import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-range-keeper310.mjs', import.meta.url), 'utf8');
test('keeper math helpers', () => {
  assert.equal((src.match(/minNum\(/g) || []).length, 2);
  assert.equal((src.match(/cosNum\(/g) || []).length, 1);
  assert.equal((src.match(/sinNum\(/g) || []).length, 1);
  assert.equal((src.match(/PI_NUM/g) || []).length, 3);
});
