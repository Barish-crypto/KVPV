import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('roster loops 2', () => {
  assert.match(src, /const roster=\[\];for\(const x of skillNames\(\)\)if\(!thModeNow/);
  assert.match(src, /let rosterIndex=-1;/);
});
