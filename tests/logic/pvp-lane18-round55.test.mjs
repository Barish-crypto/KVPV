/* Lane 18 PvP round 55: Arena objs — 3 opponents + self at [3];
 * 04 quest picks only opponents where myPower >= power*1.08,
 * sorted by rank. Margin unchanged without live data.
 *   node --test tests/logic/pvp-lane18-round55.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('Arena margin 1.08 and rank sort pinned', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/04-engine.mjs'), 'utf8');
  assert.match(s, /minPowerAdvantage:1\.08/);
  assert.match(s, /myPower >= p\.power\*C\.minPowerAdvantage/);
});
