/* Lane 18 PvP round 175: 86 syncDay resets entry/done state.
 *   node --test tests/logic/pvp-lane18-round175.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('day reset', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/86-tien-duyen-dai-chien.mjs'), 'utf8');
  assert.match(s, /S\.entryAttempts=0;S\.entryNextRetry=0;S\.entryPending=false;S\.doneDay=''/);
});
