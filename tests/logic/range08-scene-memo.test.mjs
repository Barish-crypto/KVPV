import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
// scene() same-ms memo like role().
test('scene memo', () => {
  assert.match(src, /if\(nowMsV===sceneMemoAt\)return sceneMemo;/);
  assert.match(src, /var sceneMemoAt=-1,sceneMemo='';/);
});
