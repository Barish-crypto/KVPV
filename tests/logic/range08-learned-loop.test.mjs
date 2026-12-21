import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('learned ids loops', () => {
  assert.match(src, /const fromRows=\[\];for\(const row of/);
  assert.match(src, /const fromLearned=\[\];for\(const row of/);
});
