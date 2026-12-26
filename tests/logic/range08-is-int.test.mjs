import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('isInt helper', () => {
  // 10 -> 9: forceThCooldownZero measurement + zeroing merged into one pass.
  assert.equal((src.match(/isInt\(/g) || []).length, 9);
});
