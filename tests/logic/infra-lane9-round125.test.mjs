/* Làn 9 vòng 125 (tình huống): map skills/moves/holds tràn.
 *   node --test tests/logic/infra-lane9-round125.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('map moves holds bounded', () => {
  const observer = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-async-observer.mjs'), 'utf8');
  assert.doesNotMatch(observer, /map\.skills\[id\]\+\+/);
  const pacing = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-pacing.mjs'), 'utf8');
  assert.doesNotMatch(pacing, /\+\+orbit\.moves|ma\.holds\+\+/);
});
