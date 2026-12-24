import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('08 combatVisual/tqScopeApi helper', () => {
  assert.equal((src.match(/combatVisual\(/g) || []).length, 2);
  assert.equal((src.match(/tqScopeApi\(/g) || []).length, 2);
});
