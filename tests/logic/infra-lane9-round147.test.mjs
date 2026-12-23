/* Làn 9 vòng 147 (tình huống): ringWaitMs âm.
 *   node --test tests/logic/infra-lane9-round147.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('ringWaitMs bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-pacing.mjs'), 'utf8');
  assert.doesNotMatch(src, /ringWaitMs:orbit\.ringWaitSince\?Date\.now\(\)-orbit\.ringWaitSince:0,/);
});
