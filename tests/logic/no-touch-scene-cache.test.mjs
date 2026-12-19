import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/02-scene.mjs', import.meta.url), 'utf8');
test('noTouchScene caches static verdicts, never unknown-name', () => {
  assert.match(src, /const noTouchSceneCache=new Map\(\);/);
  assert.match(src, /verdict\.reason!=='scene_cfg_name_unknown'/);
  assert.match(src, /function noTouchSceneUncached\(id\)\{/);
});
