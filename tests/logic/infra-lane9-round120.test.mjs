/* Làn 9 vòng 120: tổng kết 120 vòng test 469→593. Material counters cap.
 *   node --test tests/logic/infra-lane9-round120.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('material counters bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-material-reserve.mjs'), 'utf8');
  assert.doesNotMatch(src, /S\.(skipped|applications)\+\+|S\.stops\+=2;/);
});
