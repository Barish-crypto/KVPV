/* Arena statusLite lacked rankName.
 *   node --test tests/logic/marry-arena-status-lite-rank.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite rankName', () => {
  assert.match(src, /turnRestoreInSec:countdownSec\(model\(\)\?\.\getFightFlushTime\?\.\(\)\),rankName:/);
});
