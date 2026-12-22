/* Làn 9 vòng 96: visual hook cũ chôn trong chain giữ closure chết → splice ra.
 *   node --test tests/logic/infra-lane9-round96.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('stale visual hook spliced from chain', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-async-observer.mjs'), 'utf8');
  assert.match(src, /prev\.__KVPV_ORIGINAL=chain\.__KVPV_ORIGINAL;/);
});
