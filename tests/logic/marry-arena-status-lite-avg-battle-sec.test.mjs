/* Arena statusLite lacked avgBattleSec.
 *   node --test tests/logic/marry-arena-status-lite-avg-battle-sec.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite avgBattleSec', () => {
  assert.match(src, /avgBattleMs:S\.outcomes\.battleCount\?Math\.round\(S\.outcomes\.battleMs\/S\.outcomes\.battleCount\):null,avgBattleSec:S\.outcomes\.battleCount\?Math\.round\(S\.outcomes\.battleMs\/S\.outcomes\.battleCount\/100\)\/10:null[,}]/);
});
