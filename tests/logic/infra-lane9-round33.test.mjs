/* Làn 9 vòng 33: cache phân loại animation name trong tween wrapper.
 *   node --test tests/logic/infra-lane9-round33.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('tween wrapper caches anim classification', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-async-observer.mjs'), 'utf8');
  assert.match(src, /const ANIM_CLASS_CACHE=new Map\(\);/);
  assert.match(src, /ANIM_CLASS_CACHE\.size<256/);
  assert.doesNotMatch(src, /if\(name&&!NON_COMBAT_ANIM\.test\(name\)\)\{/);
});
