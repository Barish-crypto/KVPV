/* Làn 9 vòng 100: tổng kết 100 vòng test 469→574. Rà String(error chưa cap trong 00-*.
 *   node --test tests/logic/infra-lane9-round100.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('all error strings bounded in 00-*', () => {
  for (const f of fs.readdirSync(path.join(ROOT, 'esm/modules')).filter(x => x.startsWith('00-'))) {
    const src = fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
    for (const line of src.split('\n'))
      if (line.includes('String(error')) assert.match(line, /slice\(0, ?\d+\)/, f + ': ' + line.trim());
  }
});
