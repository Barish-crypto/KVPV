import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-combat-engine.mjs', import.meta.url), 'utf8');
test('combat numberIds', () => {
  assert.match(src, /const numberIds=list=>/);
  assert.doesNotMatch(src, /\.map\(Number\)/);
});
