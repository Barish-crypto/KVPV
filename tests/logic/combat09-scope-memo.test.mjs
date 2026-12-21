import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-combat-engine.mjs', import.meta.url), 'utf8');
test('combat-engine scope memo 25ms', () => {
  assert.match(src, /if\(now-scopeMemoAt<25\)return scopeMemo;/);
  assert.doesNotMatch(src, /scope=__getKVPV5\(\)\?\.status/);
});
