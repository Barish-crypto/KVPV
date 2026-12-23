import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-combat-engine.mjs', import.meta.url), 'utf8');
// Native skillIdIsPlayBySer getter shifts its queue (client bundle
// 24638): preview must peek _$$[0], never consume via the getter.
test('preview peeks forced-skill queue without consuming', () => {
  assert.doesNotMatch(src, /ins\?\.skillIdIsPlayBySer/);
  assert.match(src, /combatIns\(\)\?\._\$\$\?\.\[0\]/);
});
