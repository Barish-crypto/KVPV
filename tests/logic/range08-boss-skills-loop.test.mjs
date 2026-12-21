import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('boss skills loop', () => {
  assert.match(src, /const skills=\[\];\n    for\(const skillId of ids\)/);
  assert.doesNotMatch(src, /const skills=ids\.map\(/);
});
