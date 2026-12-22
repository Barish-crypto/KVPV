/* Làn 9 vòng 94 URGENT: foreign wrapper trên visual hook → wrap chồng mỗi tick.
 *   node --test tests/logic/infra-lane9-round94.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('visual hook idempotent anywhere in chain', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-async-observer.mjs'), 'utf8');
  assert.match(src, /for\(let depth=0;depth<8&&chain;depth\+\+\)/);
  assert.match(src, /chain\.__KVPV_VISUAL_TWEEN_HOOK&&depth>0/);
});
