import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-modes.mjs', import.meta.url), 'utf8');
// setTrialRange expression probed scope 2x + 08 status 2x.
test('trial range single probe', () => {
  assert.match(src, /const scopeKind=farKindOf\(__getKVPV2\(\)\?\.status\?\.\(\)\);/);
  assert.doesNotMatch(src, /status\(false\)\.requestedDistance\?\?__getKVPV7\(\)\.status\(false\)/);
});
