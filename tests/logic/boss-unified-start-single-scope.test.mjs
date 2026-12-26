import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-boss-unified.mjs', import.meta.url), 'utf8');
test('start probes scope once', () => {
  const fn = src.slice(src.indexOf('function start('));
  const head = fn.slice(0, fn.indexOf('Native combat coordinator'));
  assert.equal((head.match(/__getKVPV1\(\)/g) || []).length, 1);
  assert.equal((head.match(/far\?\.status/g) || []).length, 1);
});
