/* Làn 9 vòng 190: tổng kết 190 vòng.
 *   node --test tests/logic/infra-lane9-round190.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('190 rounds', () => {
  const files = fs.readdirSync(path.join(ROOT, 'tests/logic')).filter((f) => f.startsWith('infra-lane9-round'));
  assert.ok(files.length >= 185);
});
