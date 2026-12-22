/* Làn 9 vòng 102 (tình huống): counters delegate tràn sau chạy dài.
 *   node --test tests/logic/infra-lane9-round102.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('delegate counters bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.doesNotMatch(src, /counters\.\w+\+\+/);
});
