import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('companion sync resolves scope once', () => {
  const s = readFileSync(new URL('../../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.ok(s.includes('const inScope=scope()||globalScope(role);'));
});
