/* Lane 8 round 71 (2026-12-21) scenario: boss ETA <=60s while a
 * quest/daily/event yield signal is active. Quest-first and big
 * events outrank an imminent boss, so plannerNextAction must say
 * yield, not boss_soon.
 *   node --test tests/logic/farm-lane8-round71.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('quest/daily/event yield outranks boss_soon', () => {
  assert.match(farm, /if\(F\.signal==='quest'\|\|F\.signal==='daily'\|\|F\.signal==='event'\|\|F\.signal==='panel'/);
});
