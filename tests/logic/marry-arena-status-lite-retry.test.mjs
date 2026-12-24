/* Arena statusLite lacked retryInMs.
 *   node --test tests/logic/marry-arena-status-lite-retry.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite retryInMs', () => {
  assert.match(src, /freeRefreshes:S\.refreshes,retryInMs:Math\.max\(0,S\.retryAfter-Date\.now\(\)\)[,}]/);
});
