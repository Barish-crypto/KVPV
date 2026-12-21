import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-modes.mjs', import.meta.url), 'utf8');
test('modes position gate rejects null/empty coordinates', () => {
  assert.match(src, /let positionsOk=!!playerPosition&&!!targetPosition;/);
  assert.match(src, /value===null\|\|value===''\|\|!Number\.isFinite\(Number\(value\)\)/);
});
