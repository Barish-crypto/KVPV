/* Làn 9 vòng 54: outcome học okRate theo job.
 *   node --test tests/logic/infra-lane9-round54.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('planner learns okRate', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /const plannerOkRates = plannerLearn.okRates;/);
  assert.match(src, /okRate: plannerOkRates\.get\(String\(job\.id\)\) \?\? null,/);
});
