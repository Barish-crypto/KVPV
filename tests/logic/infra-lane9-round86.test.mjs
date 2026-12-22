/* Làn 9 vòng 86 (tình huống): planner trả mảng id khổng lồ treo vòng validate.
 *   node --test tests/logic/infra-lane9-round86.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('planner output bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /for \(const id of ids\.slice\(0, 512\)\)/);
});
