/* Lane 18 PvP round 147: 86 starts enabled via start() arm,
 * others enabled:true default.
 *   node --test tests/logic/pvp-lane18-round147.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('enabled defaults', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/86-tien-duyen-dai-chien.mjs'), 'utf8');
  assert.match(s, /start\(\); \/\/ always arm/);
  assert.match(s, /function start\(\)\{S\.enabled=true/);
});
