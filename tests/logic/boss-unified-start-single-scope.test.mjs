import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-boss-unified.mjs', import.meta.url), 'utf8');
test('start probes scope once', () => {
  const fn = src.slice(src.indexOf('function start('));
  assert.equal((fn.slice(0, fn.indexOf('Native combat coordinator')).match(/__getKVPV1\(\)\?\.status/g) || []).length, 1);
});
