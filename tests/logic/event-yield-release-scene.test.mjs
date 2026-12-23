/* yieldStage only released scene lease when native stage-auto was on;
 * TQ with auto off kept scene owner, blessingContext stayed blocked.
 *   node --test tests/logic/event-yield-release-scene.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/62-event-priority.mjs', import.meta.url), 'utf8');
test('yield releases scene regardless wasAuto', () => {
  assert.match(src, /if\(event\)\{try\{NS\.core\?\.scene\?\.release\?\.\('stage'\);\}catch\(_\)\{\}\}/);
});
