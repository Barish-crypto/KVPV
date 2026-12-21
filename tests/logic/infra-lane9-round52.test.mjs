/* Làn 9 vòng 52: planner payload kèm expired + slackMs.
 *   node --test tests/logic/infra-lane9-round52.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('planner payload carries expired and slack', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /expired: Number\(job\.deadlineMs\) > 0 && Number\(job\.deadlineMs\) < now,/);
  assert.match(src, /slackMs: Number\(job\.deadlineMs\) > 0 \? Number\(job\.deadlineMs\) - now : null/);
});
