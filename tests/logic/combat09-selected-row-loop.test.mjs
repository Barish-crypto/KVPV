import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const engine = readFileSync(new URL('../../esm/modules/09-combat-engine.mjs', import.meta.url), 'utf8');
const modes = readFileSync(new URL('../../esm/modules/09-modes.mjs', import.meta.url), 'utf8');
test('selected row loops', () => {
  assert.doesNotMatch(engine, /\.find\(/);
  assert.doesNotMatch(modes, /\.find\(|\.every\(/);
});
