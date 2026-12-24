import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-combat-engine.mjs', import.meta.url), 'utf8');
test('combat sweep hooks helper', () => {
  assert.equal((src.match(/sweepCommit\(/g) || []).length, 1);
  assert.equal((src.match(/sweepAbort\(/g) || []).length, 1);
  assert.equal((src.match(/sweepCasted\(/g) || []).length, 1);
});
