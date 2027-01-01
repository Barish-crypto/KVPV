/* Dragon boat map 2641 (75 config mapId) missing from insideEventMap:
 * its own reservation hold would exit the race via yieldStage.
 *   node --test tests/logic/event-dua-thuyen-no-self-exit.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/62-event-priority.mjs', import.meta.url), 'utf8');
test('insideEventMap dua_thuyen map 2641', () => {
  assert.match(src, /dua_thuyen:2641/); // INSIDE_MAPS table, consolidated from the explicit branch
  assert.match(src, /const v=INSIDE_MAPS\[key\];return Array\.isArray\(v\)\?v\.includes\(map\):v===map;/);
});
