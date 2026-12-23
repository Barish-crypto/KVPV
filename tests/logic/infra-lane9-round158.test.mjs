/* Làn 9 vòng 158: Ms family sweep.
 *   node --test tests/logic/infra-lane9-round158.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('Ms family bounded', () => {
  for (const f of fs.readdirSync(path.join(ROOT, 'esm/modules')).filter((n) => n.startsWith('00-'))) {
    const src = fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
    assert.doesNotMatch(src, /Ms: Math\.max\(0,[^)]*\)(?!, 86400000)/, f);
  }
});
