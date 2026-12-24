/* Arena statusLite lacked gainPerBattle.
 *   node --test tests/logic/marry-arena-status-lite-gain-battle.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite gainPerBattle', () => {
  assert.match(src, /avgBattleSec:S\.outcomes\.battleCount\?Math\.round\(S\.outcomes\.battleMs\/S\.outcomes\.battleCount\/100\)\/10:null,gainPerBattle:\(S\.outcomes\.wins\+S\.outcomes\.losses\)\?Math\.round\(S\.outcomes\.scoreGain\/\(S\.outcomes\.wins\+S\.outcomes\.losses\)\*10\)\/10:null[,}]/);
});
