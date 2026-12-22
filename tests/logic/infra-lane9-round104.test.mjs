/* Làn 9 vòng 104 (tình huống): attrSeq tràn mất tính duy nhất.
 *   node --test tests/logic/infra-lane9-round104.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('attrSeq wraps safely', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.doesNotMatch(src, /\+\+attrSeq/);
  assert.match(src, /attrSeq = attrSeq >= 1e9 \? 1 : attrSeq \+ 1/);
});
