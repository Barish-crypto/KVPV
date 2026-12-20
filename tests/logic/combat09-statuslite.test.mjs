import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-combat-engine.mjs', import.meta.url), 'utf8');
// All 6 scope modules now expose statusLite.
test('combat-engine statusLite', () => {
  assert.match(src, /function statusLite\(\)\{return \{enabled:S\.enabled,armed:S\.armed/);
  assert.match(src, /status:state,statusLite,skillIds/);
});
