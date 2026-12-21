/* Làn 9 vòng 42: rotation map đếm skill bằng counter, không Object.keys mỗi cast.
 *   node --test tests/logic/infra-lane9-round42.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('rotation skill cap uses counter', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-async-observer.mjs'), 'utf8');
  assert.doesNotMatch(src, /Object\.keys\(map\.skills\)/);
  assert.match(src, /skillCount:0/);
});
