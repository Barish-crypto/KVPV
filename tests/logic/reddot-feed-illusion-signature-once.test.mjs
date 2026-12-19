import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/01-red-dot-module.mjs', import.meta.url), 'utf8');
test('feed/illusion signatures built in choice loops', () => {
  assert.ok(src.includes("signature: Number(m.feedLevel)+'|'+sigRows"));
  assert.ok(src.includes("no_illusion_upgrade_ready', choices, signature: sigRows"));
});
