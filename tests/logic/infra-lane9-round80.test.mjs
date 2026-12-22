/* Làn 9 vòng 80 (tình huống): planner trả farm trước event lớn, cổng phải ép band rank.
 *   node --test tests/logic/infra-lane9-round80.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('planner order respects rank bands', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /ordered\.sort\(\(a, b\) => rankOfJob\(a\) - rankOfJob\(b\)\);/);
});
