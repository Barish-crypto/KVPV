import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('rowIdsSig helper', () => {
  assert.match(src, /function rowIdsSig\(rows\)/);
  assert.ok((src.match(/rowIdsSig\(/g) || []).length >= 6);
  assert.doesNotMatch(src, /\.map\(r=>Number\(r\?\.\[0\]\)\|\|0\)\.join/);
});
