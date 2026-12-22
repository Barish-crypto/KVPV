/* Làn 9 vòng 90: tổng kết 90 vòng test 469→565. Tình huống waiterKey chuỗi khổng lồ.
 *   node --test tests/logic/infra-lane9-round90.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('waiterKey bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /String\(resource \?\? ''\)\.trim\(\)\.slice\(0, 64\)/);
});
