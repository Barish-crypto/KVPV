import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('errStr does not recurse', () => {
  assert.doesNotMatch(src, /function errStr\(e\)\{return errStr\(e\);\}/);
  assert.match(src, /function errStr\(e\)\{return String\(e\?\./);
});
