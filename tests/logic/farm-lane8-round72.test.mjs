/* Lane 8 round 72 (2026-12-21) scenario: boss ETA <=60s while
 * the user has a panel/UI open or another owner holds scene/ui
 * lease. User UI and lease owners outrank an imminent boss.
 *   node --test tests/logic/farm-lane8-round72.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('panel/user_ui/leases yield outranks boss_soon', () => {
  assert.match(farm, /F\.signal==='panel'\|\|F\.signal==='user_ui'\|\|F\.signal==='ui_lease'\|\|F\.signal==='scene_lease'\|\|F\.signal==='red_dot'\)return 'yield';/);
});
