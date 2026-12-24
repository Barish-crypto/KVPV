import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-combat-engine.mjs', import.meta.url), 'utf8');
test('combat gapRetreat helper', () => {
  assert.equal((src.match(/gapRetreat\(/g) || []).length, 1);
});
