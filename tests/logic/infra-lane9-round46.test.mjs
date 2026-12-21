/* Làn 9 vòng 46: vnHour tính số học, không new Date.
 *   node --test tests/logic/infra-lane9-round46.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('night hour arithmetic', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-far-scope.mjs'), 'utf8');
  assert.doesNotMatch(src, /new Date\(\)\.getUTCHours/);
  assert.match(src, /Math\.floor\(\(Date\.now\(\)\+7\*3600000\)\/3600000\)%24/);
});
