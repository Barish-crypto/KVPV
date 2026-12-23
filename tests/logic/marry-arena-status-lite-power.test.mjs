/* Arena statusLite lacked teamPower.
 *   node --test tests/logic/marry-arena-status-lite-power.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite teamPower', () => {
  assert.match(src, /curScore:Number\(model\(\)\?\.\getCurScore\?\.\(\)\)\|\|0,teamPower:/);
});
