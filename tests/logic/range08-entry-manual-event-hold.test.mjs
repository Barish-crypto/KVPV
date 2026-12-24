import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('08 entryManual/eventHold helper', () => {
  assert.equal((src.match(/entryManual\(/g) || []).length, 6);
  assert.equal((src.match(/eventHold\(/g) || []).length, 5);
});
