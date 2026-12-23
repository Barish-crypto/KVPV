/* Arena statusLite lacked beatableCount.
 *   node --test tests/logic/marry-arena-status-lite-beatable.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite beatableCount', () => {
  assert.match(src, /teamPower:Number\(model\(\)\?\.\getTotalFightVal\?\.\(\)\)\|\|0,beatableCount:/);
});
