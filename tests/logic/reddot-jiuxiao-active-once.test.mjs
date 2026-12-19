import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/01-red-dot-module.mjs', import.meta.url), 'utf8');
test('jiuXiaoTaskState probes isActive once', () => {
  const fn = src.slice(src.indexOf('function jiuXiaoTaskState'), src.indexOf('function jiuXiaoFreeRewardState'));
  assert.equal((fn.match(/api\.isActive\(redId\)/g) || []).length, 1);
});
