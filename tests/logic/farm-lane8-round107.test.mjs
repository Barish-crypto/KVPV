/* Lane 8 round 107: plannerNextAction tq_busy.
 *   node --test tests/logic/farm-lane8-round107.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('planner next action tq_busy', () => {
  assert.match(farm, /return 'yield';if\(Date\.now\(\)<Number\(W\.__KVPV_TQ_ENTRY_PENDING_UNTIL\|\|0\)\|\|Date\.now\(\)<Number\(W\.__KVPV_TQ_HOLD_UNTIL\|\|0\)\)return 'tq_busy';/);
});
