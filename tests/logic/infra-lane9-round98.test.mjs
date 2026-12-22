/* Làn 9 vòng 98 (tình huống): visual.error chuỗi khổng lồ.
 *   node --test tests/logic/infra-lane9-round98.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('visual error bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-async-observer.mjs'), 'utf8');
  assert.doesNotMatch(src, /visual\.error=String\(error\?\.message\?\?error\);/);
});
