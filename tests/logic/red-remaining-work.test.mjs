import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('context red_dot source uses redRemainingWork only', () => {
  assert.ok(read('01-red-dot-module.mjs').includes('mailRemainingWork, redRemainingWork,'));
  assert.ok(read('43-context-brain.mjs').includes('m.redRemainingWork()'));
});
