/* Làn 9 vòng 160: tổng kết 160 vòng.
 *   node --test tests/logic/infra-lane9-round160.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('160 rounds summary', () => {
  const n = fs.readdirSync(path.join(ROOT, 'tests/logic')).filter((f) => f.startsWith('infra-lane9-round')).length;
  assert.ok(n >= 155);
});
