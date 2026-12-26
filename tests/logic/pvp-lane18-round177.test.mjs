/* Lane 18 PvP round 177: role none stops, pair ids distinct.
 *   node --test tests/logic/pvp-lane18-round177.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('role guard', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/86-tien-duyen-dai-chien.mjs'), 'utf8');
  assert.match(s, /ID_RE\.test\(m\)&&ID_RE\.test\(c\)&&m!==c/);
  assert.match(s, /account_not_assigned/);
});
