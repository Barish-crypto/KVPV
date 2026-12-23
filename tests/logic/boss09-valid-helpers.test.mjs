import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-boss-unified.mjs', import.meta.url), 'utf8');
test('boss valid helpers', () => {
  assert.equal((src.match(/liveActorId\(/g) || []).length, 1);
  assert.equal((src.match(/halted\(/g) || []).length, 1);
});
