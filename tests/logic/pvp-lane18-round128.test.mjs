/* Lane 18 PvP round 128: selectTar(2,-1) player / (1,-1) monster
 * shared Vinh Du + Kiem Khieu basic.
 *   node --test tests/logic/pvp-lane18-round128.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('selectTar args mapped', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/15-honor-targets.mjs'), 'utf8');
  assert.match(s, /selectTar\?\.\(2,-1\)/);
  assert.match(s, /selectTar\?\.\(1,-1\)/);
});
