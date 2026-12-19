import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/04-engine.mjs', import.meta.url), 'utf8');
test('bagFragment caches normalized item names by id', () => {
  assert.match(src, /bagFragment\.normNameCache/);
  assert.match(src, /let itemName=normNameCache\.get\(id\);/);
});
