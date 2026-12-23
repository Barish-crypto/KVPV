import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-boss-unified.mjs', import.meta.url), 'utf8');
test('boss nowMs minNum helpers', () => {
  assert.equal((src.match(/nowMs\(\)/g) || []).length, 4);
  assert.equal((src.match(/minNum\(/g) || []).length, 4);
});
