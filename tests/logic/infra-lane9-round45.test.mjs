/* Làn 9 vòng 45: normName cache trong spending-policy.
 *   node --test tests/logic/infra-lane9-round45.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('normName caches normalized names', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-spending-policy.mjs'), 'utf8');
  assert.match(src, /const normNameCache=new Map\(\);/);
  assert.match(src, /normNameCache\.size<256/);
});
