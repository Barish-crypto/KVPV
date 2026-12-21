/* Làn 9 vòng 35: onServerDamage không filter-alloc mỗi 1012.
 *   node --test tests/logic/infra-lane9-round35.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('onServerDamage single pass no filter alloc', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-async-observer.mjs'), 'utf8');
  assert.doesNotMatch(src, /const matches=verify\.pending\.filter/);
  assert.match(src, /let first=null,matchCount=0;/);
  assert.match(src, /first\.serverConfirmed=true;/);
});
