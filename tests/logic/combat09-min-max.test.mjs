import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-combat-engine.mjs', import.meta.url), 'utf8');
test('combat minNum maxNum helpers', () => {
  assert.ok((src.match(/minNum\(/g) || []).length >= 4);
  assert.ok((src.match(/maxNum\(/g) || []).length >= 5);
});
