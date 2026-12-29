import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('variety single memoized source, includes varieties 2 and 3 by default', () => {
  assert.match(src, /function scanMateVariety\(id\)\{return tqSkillVariety\(id\);\}/);
  assert.match(src, /function varietySafe\(id\)\{const v=tqSkillVariety\(id\);return W\.KVPV_SKILL_VARIETY_23===false\?v!==2&&v!==3:true;\}/);
  assert.doesNotMatch(src, /variety(?:Safe\(id\)|\([^)]*\))?\s*(?:===|!==)\s*[23]/);
  assert.match(src, /const varietyAllowed=varietySafe;/);
});
