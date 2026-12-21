import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('selectorRow helper', () => {
  assert.match(src, /const row=selectorRow\(_r\.s,c\.id\);/);
  assert.match(src, /const row=selectorRow\(r\.s,id\);/);
});
