import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-tq-ma-than.mjs', import.meta.url), 'utf8');
test('rage threshold cached once known', () => {
  assert.match(src, /if \(needCache !== null\) return needCache;/);
  assert.equal((src.match(/getCfgById\?\.\(92001\)/g) || []).length, 1);
});
