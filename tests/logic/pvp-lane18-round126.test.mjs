/* Lane 18 PvP round 126: Tien Duyen entry target 2813 cross-global
 * else 2811, boss 2812.
 *   node --test tests/logic/pvp-lane18-round126.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('tien duyen entry mapped', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/86-tien-duyen-dai-chien.mjs'), 'utf8');
  assert.match(s, /getIsCrossGlobal\?\.\(\)===true\?2813:2811/);
  assert.match(s, /BOSS=2812/);
});
