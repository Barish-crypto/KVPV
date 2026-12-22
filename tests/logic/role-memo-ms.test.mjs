import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('08 role() memoized within same millisecond', () => {
  assert.match(src, /var roleMemoAt=-1,roleMemo=null;/);
  assert.match(src, /if\(roleMemo&&nowMsV===roleMemoAt\)return roleMemo;/);
});
