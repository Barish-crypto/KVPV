import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-modes.mjs', import.meta.url), 'utf8');
test('modes sceneEntryGuard helper', () => {
  assert.equal((src.match(/sceneEntryGuard\(/g) || []).length, 2);
});
