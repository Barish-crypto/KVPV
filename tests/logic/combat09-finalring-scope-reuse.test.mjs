import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-combat-engine.mjs', import.meta.url), 'utf8');
test('finalRing reason reuses tick scope, no extra status probe', () => {
  assert.match(src, /S\.reason=scope\?\.kind==='EXPEDITION'\?'waiting_expedition_cast_distance'/);
});
