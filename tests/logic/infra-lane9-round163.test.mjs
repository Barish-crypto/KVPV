/* Làn 9 vòng 163: Age family sweep.
 *   node --test tests/logic/infra-lane9-round163.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('Age family bounded', () => {
  for (const f of fs.readdirSync(path.join(ROOT, 'esm/modules')).filter((n) => n.startsWith('00-'))) {
    const src = fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
    assert.doesNotMatch(src, /AgeMs: Math\.max\(0,/, f);
  }
});
