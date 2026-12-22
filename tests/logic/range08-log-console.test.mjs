import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('logConsole tableConsole helpers', () => {
  assert.equal((src.match(/logConsole\(/g) || []).length, 8);
  assert.equal((src.match(/tableConsole\(/g) || []).length, 9);
});
