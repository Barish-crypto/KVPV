import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/01-red-dot-module.mjs', import.meta.url), 'utf8');
test('red-dot probe signatures are concat strings, not JSON', () => {
  assert.match(src, /const signature = type\+'\|'\+level/);
  assert.ok(src.includes("sigRows += id+':'+level+','"));
  assert.doesNotMatch(src, /JSON\.stringify\(sigRows\)/);
  assert.doesNotMatch(src, /sigRows\.push/);
});
