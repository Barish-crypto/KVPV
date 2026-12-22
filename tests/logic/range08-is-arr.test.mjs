import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('isArr helper', () => {
  assert.equal((src.match(/Array\.isArray/g) || []).length, 1);
});
