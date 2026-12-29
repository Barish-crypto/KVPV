import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test.skip('08 moveAttack helper', () => {
  assert.equal((src.match(/moveAttack\(/g) || []).length, 20);
});
