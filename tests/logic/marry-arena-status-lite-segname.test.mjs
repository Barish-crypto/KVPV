/* Arena statusLite lacked segName.
 *   node --test tests/logic/marry-arena-status-lite-segname.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite segName', () => {
  assert.match(src, /rankName:model\(\)\?\.\getCurRankName\?\.\(Number\(model\(\)\?\.\getCurLev\?\.\(\)\)\)\|\|null,segName:/);
});
