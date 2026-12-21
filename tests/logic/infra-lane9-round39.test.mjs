/* Làn 9 vòng 39: suiteStatus đếm summary một lượt.
 *   node --test tests/logic/infra-lane9-round39.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('suite summary counted in one pass', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-async-observer.mjs'), 'utf8');
  assert.doesNotMatch(src, /availableCount:results\.filter/);
  assert.match(src, /let availableCount=0,errorCount=0;/);
});
