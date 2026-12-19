import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/01-red-dot-module.mjs', import.meta.url), 'utf8');
test('red-dot blocking filter uses range checks, not array literals', () => {
  const fn = src.slice(src.indexOf('const active = [...redActive]'), src.indexOf('const addPending'));
  assert.doesNotMatch(fn, /\[[0-9, ]+\]\.includes\(id\)/);
});
