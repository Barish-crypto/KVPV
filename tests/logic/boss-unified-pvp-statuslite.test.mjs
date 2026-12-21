import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-boss-unified.mjs', import.meta.url), 'utf8');
test('pvp owner probe prefers statusLite', () => {
  assert.match(src, /const state=owner\.statusLite\?\.\(\)\?\?owner\.status\(false\);/);
});
