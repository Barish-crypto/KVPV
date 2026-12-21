import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-combat-engine.mjs', import.meta.url), 'utf8');
test('fingerprint loops', () => {
  assert.doesNotMatch(src, /skill\._rtt\?\?\[\]\)\.map/);
  assert.doesNotMatch(src, /selection\.rows\.map/);
});
