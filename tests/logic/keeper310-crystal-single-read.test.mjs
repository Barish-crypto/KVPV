import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-range-keeper310.mjs', import.meta.url), 'utf8');
test('crystalMap single intoSce read', () => {
  const fn = src.slice(src.indexOf('function crystalMap()'));
  assert.equal((fn.slice(0, fn.indexOf('function keeperScope')).match(/intoSce/g) || []).length, 1);
});
