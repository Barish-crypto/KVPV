/* Arena statusLite lacked avgBattleMs.
 *   node --test tests/logic/marry-arena-status-lite-avg-battle.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite avgBattleMs', () => {
  assert.match(src, /strongestWeakerPower:\(\(\)=>\{[\s\S]*?\}\)\(\),avgBattleMs:S\.outcomes\.battleCount\?Math\.round\(S\.outcomes\.battleMs\/S\.outcomes\.battleCount\):null[,}]/);
});
