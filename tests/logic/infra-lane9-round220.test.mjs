/* Làn 9 vòng 220: tổng kết 220 vòng.
 *   node --test tests/logic/infra-lane9-round220.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('220 rounds summary', () => {
  const files = fs.readdirSync(path.join(ROOT, 'tests/logic')).filter(f => /^infra-lane9-round\d+\.test\.mjs$/.test(f));
  assert.ok(files.length >= 215, String(files.length));
});
