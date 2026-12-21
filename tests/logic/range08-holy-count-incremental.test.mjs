import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('holy count incremental', () => {
  assert.match(src, /seen\.count\+\+;nativeOrderState\.holy\.count\+\+;/);
  assert.doesNotMatch(src, /Object\.values\(nativeOrderState\.holy\.seen\)\.reduce/);
});
