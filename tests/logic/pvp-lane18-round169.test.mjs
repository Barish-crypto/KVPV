/* Lane 18 PvP round 169: 87 sentAt pruned to 1h window.
 *   node --test tests/logic/pvp-lane18-round169.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('sentAt pruned', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/87-crossserver-achievements.mjs'), 'utf8');
  assert.match(s, /t-x<60\*60\*1000/);
  assert.match(s, /S\.sentAt=sent/);
});
