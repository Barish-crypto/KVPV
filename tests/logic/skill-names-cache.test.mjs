import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('skillNames id roster cached by signature', () => {
  const s = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
  assert.match(s, /skillNamesCache&&sig===skillNamesSig/);
});
test('sweep rotation membership via Set', () => {
  const s = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
  assert.match(s, /hasIn\(rotThSet,id\)/);
});
