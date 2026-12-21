/* Làn 9 vòng 44: lootKind cache theo tên boss.
 *   node --test tests/logic/infra-lane9-round44.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('lootKind caches by name', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-territory-loot.mjs'), 'utf8');
  assert.match(src, /const lootKindCache=new Map\(\);/);
  assert.match(src, /lootKindCache\.size<128/);
});
