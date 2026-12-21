/* Lane 18 PvP round 127: Kiem Khieu register c2sName(1581),
 * enter rqEtScene(8501,1), reqInfo(0,0).
 *   node --test tests/logic/pvp-lane18-round127.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('kiem khieu args mapped', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/71-kiem-khieu.mjs'), 'utf8');
  assert.match(s, /c2sName\(1581\)/);
  assert.match(s, /rqEtScene\(8501,1\)/);
  assert.match(s, /reqInfo\(0,0\)/);
});
