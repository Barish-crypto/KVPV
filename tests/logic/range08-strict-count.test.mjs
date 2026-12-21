import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('strict count', () => {
  assert.match(src, /if\(strictCount>0\)W\.KVPV_SKILL_CAST_VERIFY/);
  assert.doesNotMatch(src, /Object\.keys\(strict\)\.length/);
});
