/* Làn 9 vòng 146 (tình huống): lastTickAge âm.
 *   node --test tests/logic/infra-lane9-round146.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('lastTickAge bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-pacing.mjs'), 'utf8');
  assert.doesNotMatch(src, /lastTickAge:orbit\.lastTickAt\?Date\.now\(\)-orbit\.lastTickAt:null,/);
});
