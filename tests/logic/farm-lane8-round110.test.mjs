/* Lane 8 round 110: diagnosis mentions tq_busy.
 *   node --test tests/logic/farm-lane8-round110.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('diagnosis tq_busy', () => {
  assert.match(farm, /if\(plannerNextActionText\(\)==='tq_busy'\)return 'đang nhường Thiên Quan vào\/giữ ải, farm không kéo di chuyển';/);
});
