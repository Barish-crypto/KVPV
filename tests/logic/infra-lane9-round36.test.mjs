/* Làn 9 vòng 36: sweepVerify không filter-alloc khi chưa token nào hết TTL.
 *   node --test tests/logic/infra-lane9-round36.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('sweepVerify early-outs when oldest token within TTL', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-async-observer.mjs'), 'utf8');
  assert.match(src, /if\(!verify\.pending\.length\|\|now-verify\.pending\[0\]\.at<=verify\.ttlMs\)return;/);
});
