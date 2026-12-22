/* Làn 9 vòng 77 (tình huống): giờ nhảy lùi, far-scope statusCacheAt tương lai đóng băng scope.
 *   node --test tests/logic/infra-lane9-round77.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('far-scope cache survives clock jump', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-far-scope.mjs'), 'utf8');
  assert.match(src, /now>=statusCacheAt&&now-statusCacheAt<50/);
});
