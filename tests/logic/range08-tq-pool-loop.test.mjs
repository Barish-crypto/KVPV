import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('tq pool loops', () => {
  assert.match(src, /const thGate2=thReadyGate\(all,now\),thIds=\[\];/);
  assert.doesNotMatch(src, /const thLive=thIds\.filter/);
});
