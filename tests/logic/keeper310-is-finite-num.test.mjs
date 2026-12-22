import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-range-keeper310.mjs', import.meta.url), 'utf8');
test('keeper isFiniteNum helper', () => {
  assert.ok((src.match(/isFiniteNum\(/g) || []).length >= 14);
});
