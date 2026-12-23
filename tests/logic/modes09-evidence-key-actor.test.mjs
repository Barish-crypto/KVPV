import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-modes.mjs', import.meta.url), 'utf8');
test('modes evidence key via ownActorId', () => {
  assert.match(src, /ownActorId\(\)\|\|initialActor\|\|'actor'/);
});
