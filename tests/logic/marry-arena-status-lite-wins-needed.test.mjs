/* Arena statusLite lacked winsNeededForProven.
 *   node --test tests/logic/marry-arena-status-lite-wins-needed.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite winsNeededForProven', () => {
  assert.match(src, /gainPerBattle:\(S\.outcomes\.wins\+S\.outcomes\.losses\)\?Math\.round\(S\.outcomes\.scoreGain\/\(S\.outcomes\.wins\+S\.outcomes\.losses\)\*10\)\/10:null,winsNeededForProven:Math\.max\(0,3-S\.outcomes\.wins\)[,}]/);
});
