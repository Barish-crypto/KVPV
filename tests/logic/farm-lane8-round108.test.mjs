/* Lane 8 round 108: summary.plannerTqBusy.
 *   node --test tests/logic/farm-lane8-round108.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('summary has plannerTqBusy', () => {
  assert.match(farm, /plannerBossSoon:plannerNextActionText\(\)==='boss_soon',plannerTqBusy:plannerNextActionText\(\)==='tq_busy',/);
});
