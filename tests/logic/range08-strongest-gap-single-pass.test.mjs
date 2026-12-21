import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('strongestThGapBasic single pass + varietySafe reuse', () => {
  assert.match(src, /Single pass max \(score desc, id asc\)/);
  assert.doesNotMatch(src, /tqSkillVariety\(id\)!==2&&tqSkillVariety\(id\)!==3/);
});
