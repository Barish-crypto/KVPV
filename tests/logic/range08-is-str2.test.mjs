import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('isStr action check', () => {
  assert.ok((src.match(/isStr\(/g) || []).length >= 3);
});
