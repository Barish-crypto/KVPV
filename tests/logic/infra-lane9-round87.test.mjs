/* Làn 9 vòng 87 (tình huống): outcome id chuỗi khổng lồ bẩn map học.
 *   node --test tests/logic/infra-lane9-round87.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('outcome id bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /const okKey = String\(id\)\.slice\(0, 128\);/);
});
