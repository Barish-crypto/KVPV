/* Làn 9 vòng 92 URGENT: wrapper chain tự trỏ chính nó → unwrap vô hạn.
 *   node --test tests/logic/infra-lane9-round92.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('visual unwrap cycle-guarded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-async-observer.mjs'), 'utf8');
  assert.match(src, /const seen=new Set\(\);/);
  assert.match(src, /!seen\.has\(original\)/);
});
