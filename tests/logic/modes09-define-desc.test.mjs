import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-modes.mjs', import.meta.url), 'utf8');
test('modes defineProp descOf helpers', () => {
  assert.equal((src.match(/defineProp\(/g) || []).length, 3);
  assert.equal((src.match(/descOf\(/g) || []).length, 1);
});
