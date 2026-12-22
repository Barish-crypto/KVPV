import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
// foreignById per-id table capped; totals still count.
test('foreignById capped at 64 ids', () => {
  assert.match(src, /else if\(ST\.foreignByIdCount<64\)\{ST\.foreignById\[id\]=\{hits:1,damage:amount\};bump\('foreignByIdCount'\);\}/);
});
