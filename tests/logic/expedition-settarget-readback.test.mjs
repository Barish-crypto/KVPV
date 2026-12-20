import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// Native setTarget silently keeps old target on testTarget reject
// (client bundle setTarget/testTarget); intended boss is not evidence.
test('expedition target is read back, not assumed', () => {
  for (const f of ['09-combat-engine.mjs', '09-range-keeper310.mjs']) {
    const src = readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /combat\.target\|\|boss/, f);
  }
});
