/* Làn 9 vòng 101 (tình huống): plannerStats counter tràn sau chạy dài.
 *   node --test tests/logic/infra-lane9-round101.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('planner calls counter bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /plannerStats\.calls = Math\.min\(plannerStats\.calls \+ 1, 1e9\);/);
});
