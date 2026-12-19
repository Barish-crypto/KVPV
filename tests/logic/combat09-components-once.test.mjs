import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-combat-engine.mjs', import.meta.url), 'utf8');
test('09 tick resolves components once', () => {
  const start = src.indexOf('async function tick()');
  const tick = src.slice(start, src.indexOf('waiting_native_components', start));
  assert.equal((tick.match(/components\(\)/g) || []).length, 1);
});
