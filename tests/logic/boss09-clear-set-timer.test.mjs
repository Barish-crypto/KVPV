import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-boss-unified.mjs', import.meta.url), 'utf8');
test('boss clearTimer setTimer helpers', () => {
  assert.equal((src.match(/clearTimer\(/g) || []).length, 1);
  assert.equal((src.match(/setTimer\(/g) || []).length, 1);
});
