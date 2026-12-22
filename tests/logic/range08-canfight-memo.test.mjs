import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('canFight memo + dead farRingBoss duplicate removed', () => {
  assert.match(src, /if\(nowMsV===canFightMemoAt\)return canFightMemo;/);
  const td = src.slice(src.indexOf('function targetDistance()'));
  assert.equal((td.slice(0, td.indexOf('__esmLocal206')).match(/farRingBoss\(\)/g) || []).length, 1);
});
