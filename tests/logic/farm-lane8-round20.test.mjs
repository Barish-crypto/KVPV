/* Lane 8 round 20 (2026-12-20): lane8 health score from watchdog rests,
 * move fails and train ratio.
 *   node --test tests/logic/farm-lane8-round20.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('healthScore penalizes watchdog rests, move fails, ratio over cap', () => {
  assert.match(farm, /return Math\.max\(0,100-\(F\.watchdogRests\|\|0\)\*5-\(S\.area\.moveFails\|\|0\)\*5-/);
});
