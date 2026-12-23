import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('scan timer helpers', () => {
  assert.equal((src.match(/clearScanTimer\(/g) || []).length, 2);
  assert.equal((src.match(/setScanTimer\(/g) || []).length, 1);
});
