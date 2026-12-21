/* Lane 18 PvP round 163: 86 entryPending/entryAt/entryMap
 * carried in handoff (reload respects 30s entry ACK).
 *   node --test tests/logic/pvp-lane18-round163.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('entry pending handoff', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/86-tien-duyen-dai-chien.mjs'), 'utf8');
  assert.match(s, /entryPending:same\?carry\.entryPending===true:false/);
  assert.match(s, /entryPending:S\.entryPending,entryAt:S\.entryAt/);
});
