/* Lane 8 round 89 (2026-12-22) scenario: elite/mini-boss mixed
 * into the farm spot, one target takes long. summary.longFight
 * at >15s on target before stallRisk, so it is not read as hang.
 *   node --test tests/logic/farm-lane8-round89.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('summary has longFight', () => {
  assert.match(farm, /longFight:!!\(S\.farm\.hasTarget&&S\.farm\.progressAt&&Date\.now\(\)-S\.farm\.progressAt>15000\),tqEntryPending:/);
});
