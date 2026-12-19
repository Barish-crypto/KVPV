import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const t = readFileSync(new URL('../../esm/modules/13-transform-skills.mjs', import.meta.url), 'utf8');
const c = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
test('transform statusLite exists and package status uses it', () => {
  assert.match(t, /statusLite\(\)\{return \{enabled,activation/);
  assert.match(c, /KVPV_TRANSFORM10\?\.statusLite\?\.\(\)/);
});
