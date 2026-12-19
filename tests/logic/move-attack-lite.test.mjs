import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('MOVE_ATTACK statusLite used by owner checks', () => {
  assert.match(read('00-skill-pacing.mjs'), /statusLite:\(\)=>\(\{owner:maOwned\(\)/);
  assert.match(read('12-basic-outside.mjs'), /MOVE_ATTACK\?\.statusLite\?\.\(\)/);
});
test('COMBO_POLICY statusLite used by drift/burst', () => {
  assert.match(read('08-range-evidence.mjs'), /statusLite:\(\)=>\(\{cadence:comboPolicy\.cadence,burst30s/);
  assert.match(read('50-companion-combat.mjs'), /COMBO_POLICY\?\.statusLite\?\.\(\)/);
});
