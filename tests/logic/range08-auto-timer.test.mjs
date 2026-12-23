import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('auto timer helpers', () => {
  assert.equal((src.match(/setAutoTimer\(/g) || []).length, 1);
  assert.equal((src.match(/clearAutoTimer\(/g) || []).length, 1);
});
