import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/31-map-task-radar.mjs', import.meta.url), 'utf8');
test('radar signature is string concat, not JSON.stringify', () => {
  assert.doesNotMatch(src, /signature=JSON\.stringify/);
  assert.match(src, /signature=next\.map\+'\|'/);
});
