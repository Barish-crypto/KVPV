import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('08 castVerify all sites', () => {
  assert.equal((src.match(/W\.KVPV_SKILL_CAST_VERIFY/g) || []).length, 1);
});
