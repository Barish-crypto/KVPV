import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/01-red-dot-module.mjs', import.meta.url), 'utf8');
test('refine signatures built in the choice loop', () => {
  assert.ok(src.includes("sigRows += type+':'+level+','"));
});
