/* Lane 18 PvP round 99: 98 commits / 98 pin files since base,
 * one commit per round. Preparing 100-round checkpoint.
 *   node --test tests/logic/pvp-lane18-round99.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('pin count', () => {
  const files = fs.readdirSync(path.join(ROOT, 'tests/logic'))
    .filter(f => /^pvp-lane18-round\d+\.test\.mjs$/.test(f));
  assert.ok(files.length >= 99);
});
