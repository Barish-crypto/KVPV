import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-boss-unified.mjs', import.meta.url), 'utf8');
test('boss ownActorId helper', () => {
  assert.equal((src.match(/ownActorId\(/g) || []).length, 1);
});
