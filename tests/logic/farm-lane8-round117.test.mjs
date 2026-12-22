/* Lane 8 round 117: summary.farmState.
 *   node --test tests/logic/farm-lane8-round117.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('summary has farmState', () => {
  assert.match(farm, /farmState:\(S\.farm\.signal\|\|plannerNextActionText\(\)==='tq_busy'\)\?'yielding':\(\(S\.farm\.restUntil&&Date\.now\(\)<S\.farm\.restUntil\)\?'resting':'train'\),farmStateLabel:/);
});
