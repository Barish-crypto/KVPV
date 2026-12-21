/* Lane 18 PvP round 94: all 93+ lane test files use the
 * pvp-lane18-roundN prefix — no name collision with other lanes
 * on merge.
 *   node --test tests/logic/pvp-lane18-round94.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('test prefix unique', () => {
  const files = fs.readdirSync(path.join(ROOT, 'tests/logic'))
    .filter(f => f.includes('lane18'));
  assert.ok(files.length >= 93);
  assert.ok(files.every(f => /^pvp-lane18-round\d+\.test\.mjs$/.test(f)));
});
