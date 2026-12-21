/* Lane 18 PvP round 97: module-layers taxonomy covers PvP modules.
 *   node --test tests/logic/pvp-lane18-round97.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('layers cover pvp', () => {
  const s = fs.readFileSync(path.join(ROOT, 'docs/module-layers.json'), 'utf8');
  for (const f of ['65-marry', '71-kiem', '74-tien', '86-tien', '87-cross']) {
    assert.match(s, new RegExp(f), f);
  }
});
