/* Lane 18 PvP round 55: Arena objs — 3 opponents + self at [3];
 * the remaining Arena executor (38; the 04 quest segment was deleted)
 * picks only opponents where power >= opponent.power*1.08 and rank is
 * worse than self, weakest safe opponent first. Margin unchanged
 * without live data.
 *   node --test tests/logic/pvp-lane18-round55.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
const pin04Gone = () => {
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/04-engine.mjs')), false,
    '04-engine.mjs is absent');
  assert.ok(!fs.readFileSync(path.join(ROOT, 'esm/manifest.json'), 'utf8')
    .includes('04-engine'), '04-engine is not in esm/manifest.json');
};

test('Arena margin 1.08 and weakest-safe sort pinned in 38', () => {
  pin04Gone();
  const s = read('38-reborn-executors.mjs');
  assert.match(s, /rows\.slice\(0,3\)/, 'only the 3 opponents are candidates');
  assert.match(s, /r\.rank>rank&&r\.power>0&&power>=r\.power\*1\.08/);
  assert.match(s, /\.sort\(__captureESMFunction\(\(__esmLocal32=\(\(a,b\)=>a\.power-b\.power\)/);
});
