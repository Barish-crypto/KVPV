import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-range-keeper310.mjs', import.meta.url), 'utf8');
test('keeper absNum hypotNum helpers', () => {
  assert.ok((src.match(/absNum\(/g) || []).length >= 8);
  assert.ok((src.match(/hypotNum\(/g) || []).length >= 10);
});
