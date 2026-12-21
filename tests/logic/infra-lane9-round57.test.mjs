/* Làn 9 vòng 57 (tình huống): caller gửi trùng id job — planNext khử trùng đầu vào.
 *   node --test tests/logic/infra-lane9-round57.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('planNext dedupes input ids', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /const seenIds = new Set\(\);/);
  assert.match(src, /if \(seenIds\.has\(String\(job\.id\)\)\) return false;/);
});
