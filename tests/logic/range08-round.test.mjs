import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('round helpers', () => {
  assert.ok((src.match(/round1\(/g) || []).length >= 6);
  assert.ok((src.match(/round2\(/g) || []).length >= 3);
});
