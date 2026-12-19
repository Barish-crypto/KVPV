import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('dead vars removed from companion/range hot paths', () => {
  const c = read('50-companion-combat.mjs');
  assert.doesNotMatch(c, /const master=component\(role,'_Het'\);/);
  assert.doesNotMatch(c, /function statusImpl\(\)\{const combat=/);
  assert.doesNotMatch(read('08-range-evidence.mjs'), /inTower=FAR_RING_SCOPES/);
});
