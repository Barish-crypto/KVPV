/* 62 hold() returns null|object, never true. 12-basic-outside compared
 * hold()===true, so its event-hold yield gate was dead.
 *   node --test tests/logic/event-hold-dead-gate.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/12-basic-outside.mjs', import.meta.url), 'utf8');
test('cachedHold uses truthiness, not ===true', () => {
  assert.doesNotMatch(src, /hold\?\.\(\)===true/);
  assert.match(src, /cachedHold/);
});
