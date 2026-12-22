/* Làn 9 vòng 76 (tình huống): giờ nhảy lùi, suiteCacheAt tương lai đóng băng suiteStatus.
 *   node --test tests/logic/infra-lane9-round76.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('suite cache survives clock jump', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-async-observer.mjs'), 'utf8');
  assert.match(src, /nowMs-suiteCacheAt>=0&&nowMs-suiteCacheAt<1000/);
});
