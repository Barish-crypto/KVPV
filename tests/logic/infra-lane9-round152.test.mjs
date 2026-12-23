/* Làn 9 vòng 152 (tình huống): expiresInMs tràn.
 *   node --test tests/logic/infra-lane9-round152.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('expiresInMs bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.doesNotMatch(src, /expiresInMs: Math\.max\(0, current\.until - Date\.now\(\)\)/);
});
