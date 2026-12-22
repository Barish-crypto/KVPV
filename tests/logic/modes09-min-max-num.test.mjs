import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-modes.mjs', import.meta.url), 'utf8');
test('modes minNum maxNum helpers', () => {
  assert.ok((src.match(/minNum\(/g) || []).length >= 1);
  assert.equal((src.match(/maxNum\(/g) || []).length, 4); // integrated: far watchdog counts real casts only, no maxNum(farTh,farAttempts)
});
