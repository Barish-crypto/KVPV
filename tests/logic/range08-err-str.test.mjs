import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('errStr helper', () => {
  assert.ok((src.match(/errStr\(/g) || []).length >= 13);
});
