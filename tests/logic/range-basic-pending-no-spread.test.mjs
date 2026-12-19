import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('basicPendingBlocks finds row without spreading tables', () => {
  const fn = src.slice(src.indexOf('function basicPendingBlocks'), src.indexOf('function basicPendingBlocks') + 600);
  assert.doesNotMatch(fn, /\[\.\.\./);
});
