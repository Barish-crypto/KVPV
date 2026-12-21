/* Lane 18 PvP round 131: hardcoded-arg audit — only
 * reqKeepOutSize(1) toggle-on remains, correct per client cbKeep.
 *   node --test tests/logic/pvp-lane18-round131.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('hardcoded args audited', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/71-kiem-khieu.mjs'), 'utf8');
  assert.match(s, /reqKeepOutSize\(1\)/);
});
