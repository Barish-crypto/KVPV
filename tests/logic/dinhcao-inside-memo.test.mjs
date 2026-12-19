import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/86-dinh-cao-basic-combo.mjs', import.meta.url), 'utf8');
test('86 inside() memoized within same millisecond', () => {
  assert.match(src, /if\(nowMs===insideMemoAt\)return insideMemo/);
});
