import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-combat-engine.mjs', import.meta.url), 'utf8');
test('combat-engine set concat', () => {
  assert.match(src, /new Set\(basicIds\.concat\(activeIds\)\)/);
  assert.match(src, /new Set\(ids\.concat\(transformIds\)\)/);
});
