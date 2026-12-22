/* Làn 9 vòng 91 (tình huống): attribution module/reason chuỗi khổng lồ.
 *   node --test tests/logic/infra-lane9-round91.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('attribution strings bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /module:String\(module\|\|'unknown'\)\.slice\(0, 80\)/);
});
