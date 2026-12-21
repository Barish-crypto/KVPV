/* Làn 9 vòng 43: territory groups keys hằng, không Object.keys mỗi decide/lootKind.
 *   node --test tests/logic/infra-lane9-round43.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('territory group keys cached', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-territory-loot.mjs'), 'utf8');
  assert.equal((src.match(/Object\.keys\(groups\)/g) ?? []).length, 1);
  assert.match(src, /const groupKeys=Object\.keys\(groups\);/);
});
