/* Arena statusLite lacked award.
 *   node --test tests/logic/marry-arena-status-lite-award.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite award', () => {
  assert.match(src, /pending:S\.pending\?\{kind:S\.pending\.kind,tier:S\.pending\.tier,at:S\.pending\.at\}:null,award:S\.award\?\{kind:S\.award\.kind,seg:S\.award\.seg,at:S\.award\.at\}:null[,}]/);
});
