/* Làn 9 vòng 140 (tình huống): snapshot time tràn.
 *   node --test tests/logic/infra-lane9-round140.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('snapshot time bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-combat-metrics.mjs'), 'utf8');
  assert.doesNotMatch(src, /timeMs\[s\.state\]=\(timeMs\[s\.state\]\|\|0\)\+Math\.max\(0,now-s\.updatedAt\);/);
});
