import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('variety single memoized source', () => {
  assert.match(src, /function scanMateVariety\(id\)\{return tqSkillVariety\(id\);\}/);
  assert.match(src, /function varietySafe\(id\)\{const v=tqSkillVariety\(id\);return v!==2&&v!==3;\}/);
});
