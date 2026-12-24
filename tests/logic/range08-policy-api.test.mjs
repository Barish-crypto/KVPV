import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('08 thPolicyApi/comboPolicyApi helper', () => {
  assert.equal((src.match(/thPolicyApi\(/g) || []).length, 3);
  assert.equal((src.match(/comboPolicyApi\(/g) || []).length, 2);
});
