import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-combat-engine.mjs', import.meta.url), 'utf8');
test('combat freezeObj nullObj helpers', () => {
  assert.ok((src.match(/freezeObj\(/g) || []).length >= 1);
  assert.ok((src.match(/nullObj\(/g) || []).length >= 1);
});
