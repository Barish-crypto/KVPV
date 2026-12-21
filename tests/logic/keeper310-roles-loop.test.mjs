import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-range-keeper310.mjs', import.meta.url), 'utf8');
test('keeper roles loop', () => {
  assert.match(src, /for\(const k in rolesObj\)/);
  assert.doesNotMatch(src, /Object\.values\(W\._C/);
});
