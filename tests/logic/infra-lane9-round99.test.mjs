/* Làn 9 vòng 99 (tình huống): tên animation khổng lồ vào cache key.
 *   node --test tests/logic/infra-lane9-round99.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('anim name bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-async-observer.mjs'), 'utf8');
  assert.match(src, /const name=String\(args\[0\]\?\?''\)\.slice\(0,128\);/);
});
