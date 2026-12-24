import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('08 askOpen/setAskOpen helper', () => {
  assert.equal((src.match(/askOpen\(/g) || []).length, 4);
  assert.equal((src.match(/setAskOpen\(/g) || []).length, 5);
});
