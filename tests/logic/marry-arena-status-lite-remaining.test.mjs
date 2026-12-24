/* Arena statusLite lacked remaining.
 *   node --test tests/logic/marry-arena-status-lite-remaining.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite remaining', () => {
  assert.match(src, /lastWinSegScore:Array\.isArray\(model\(\)\?\.winAwdScore\)\?Number\(model\(\)\.winAwdScore\[1\]\)\|\|0:null,remaining:model\(\)\?\.getRemainCount\?\.\(\)\?\?null[,}]/);
});
