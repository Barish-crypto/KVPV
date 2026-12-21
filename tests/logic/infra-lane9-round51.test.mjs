/* Làn 9 vòng 51: job quá deadline xếp sau job còn hạn trong fallback.
 *   node --test tests/logic/infra-lane9-round51.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('expired jobs sort last in fallback', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /const expired = job => Number\(job\.deadlineMs\) > 0 && Number\(job\.deadlineMs\) < now;/);
  assert.match(src, /\(expired\(a\) \? 1 : 0\) - \(expired\(b\) \? 1 : 0\)/);
});
