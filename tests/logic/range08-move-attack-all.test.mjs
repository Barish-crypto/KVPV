import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('08 moveAttack all sites', () => {
  assert.equal((src.match(/W\.KVPV_MOVE_ATTACK/g) || []).length, 2);
});
