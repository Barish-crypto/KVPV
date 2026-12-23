import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-combat-engine.mjs', import.meta.url), 'utf8');
test('combat errStr helper', () => {
  assert.equal((src.match(/errStr\(/g) || []).length, 3);
});
