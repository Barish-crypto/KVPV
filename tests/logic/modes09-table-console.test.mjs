import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-modes.mjs', import.meta.url), 'utf8');
test('modes tableConsole helper', () => {
  assert.equal((src.match(/tableConsole\(/g) || []).length, 1);
});
