/* Làn 9 vòng 157 (tình huống): slackMs tràn.
 *   node --test tests/logic/infra-lane9-round157.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('slackMs bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.doesNotMatch(src, /slackMs: Number\(job\.deadlineMs\) > 0 \? Number\(job\.deadlineMs\) - now : null/);
});
