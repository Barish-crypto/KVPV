import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('hotkey rows concat', () => {
  assert.equal((src.match(/\(Array\.isArray\(s\?\._rtt\)\?s\._rtt:\[\]\)\.concat/g) || []).length, 2);
});
