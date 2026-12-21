/* Lane 18 PvP round 125: marry entry rqEtScene(2391,tier,[1])
 * weakest weaker opponent tier.
 *   node --test tests/logic/pvp-lane18-round125.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('marry entry arg mapped', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/65-marry-arena.mjs'), 'utf8');
  assert.match(s, /rqEtScene\(2391,tier,\[1\]\)/);
});
