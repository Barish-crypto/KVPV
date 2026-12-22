/* Làn 9 vòng 78 (tình huống): giờ nhảy lùi, TQ memo at tương lai đóng băng scope.
 *   node --test tests/logic/infra-lane9-round78.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('TQ memo survives clock jump', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-thienquan-scope.mjs'), 'utf8');
  assert.match(src, /nowMs-statusMemo\.at>=0&&nowMs-statusMemo\.at<25/);
});
